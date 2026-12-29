import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import { stereoAnalysers } from '@waterfallsim/sdk/audio/nodes'
import { swungSpan } from '@waterfallsim/studio/scene/pulse-clock'
import { returnLimit } from '@waterfallsim/studio/scene/tekher-design'
import { type MemoryCell, tekherStep, tekherTone, writeBurst } from '@waterfallsim/studio/scene/tekher-pattern'
import type { VoiceBuilder } from '@waterfallsim/studio/scene/voice'

/** Each deck owns this graph. Only the shared sixteenth callback schedules
 * sound. No private clock, sample download, worklet or free-running source. */
export const createTekher: VoiceBuilder = (nodes, destination) => {
  const { ctx, gain, filter, set } = nodes
  const mix = gain(1)
  const limit = ctx.createWaveShaper()
  // Bounded even on overlapping bursts. The slope never exceeds unity.
  limit.curve = Float32Array.from({ length: 4097 }, (_, i) => 0.75 * Math.tanh((i / 2048 - 1) / 0.75))
  const level = gain(0)
  mix.connect(filter('highpass', 22)).connect(limit).connect(level).connect(destination)
  const { meters, samples, start, disconnect } = stereoAnalysers(ctx, level)
  const cross = ctx.createChannelSplitter(2)
  const swap = ctx.createChannelMerger(2)
  cross.connect(swap, 0, 1)
  cross.connect(swap, 1, 0)
  const low = filter('lowpass', Math.min(ctx.sampleRate * 0.38, 4600))
  const high = filter('highpass', 122)
  low.Q.value = high.Q.value = -3.02
  const send = gain(0)
  high.connect(low).connect(cross)
  swap.connect(send).connect(mix)
  const active = new Map<AudioBufferSourceNode, number>()
  const history: (MemoryCell & { time: number; point: readonly [number, number] })[] = []
  let delay: DelayNode | undefined
  let running = false
  let closed = false
  let clear = false

  function silence() {
    if (!running) return
    running = false
    clear = true
    set(level.gain, 0, 0.003)
    set(send.gain, 0, 0.003)
    // A quick resume can restore the same future strike. Fade only
    // sounding buffers, and cancel queued ones before their first frame.
    const now = ctx.currentTime
    for (const [source, at] of active) source.stop(at >= now ? now : now + nodes.lead + 0.024)
    history.length = 0
  }
  function update(s: AudioDesign) {
    if (closed) return
    if (s.audioTekher <= 0) return silence()
    running = true
    set(level.gain, Math.min(1, s.audioTekher / 100), 0.007)
    // Guard again after any routing or modulation. Delay and two
    // non-resonant filters sit inside the limited feedback loop.
    const depth = Math.max(0, Math.min(returnLimit, s.audioTekherFeedback)) / 100
    if (!depth) clear = true
    set(send.gain, clear ? 0 : depth, 0.008)
    if (delay && !clear) set(delay.delayTime, 22.5 / s.audioTempo, 0.06)
  }

  function pulse(s: AudioDesign, step: number, when: number, duration: number, clock = when) {
    if (closed || !running || !s.audioTekher) return
    // Replace a cut delay on demand to prevent old echoes on fast restarts.
    if (clear && delay) {
      limit.disconnect(delay)
      delay.disconnect()
      delay = undefined
    }
    if (!delay && s.audioTekherFeedback > 0) {
      delay = ctx.createDelay(1)
      // 22.5/BPM seconds is one and a half straight sixteenths. At 120 BPM the
      // delay setting is 187.5 ms. Swapping channels each trip sends an off-centre
      // strike back on the opposite side.
      delay.delayTime.value = 22.5 / s.audioTempo
      limit.connect(delay).connect(high)
      clear = false
      update(s)
    }
    if (history.length && history.at(-1)!.at >= step) history.length = 0
    const prior = history.at(-Math.round(s.audioTekherLength))
    const event = tekherStep(s, step, prior)
    history.push({ time: when, point: [step, event.count], at: step, event, seed: s.audioTekherSeed })
    if (history.length > 40) history.shift()
    if (event.count <= 0) return
    const tone = tekherTone(s, event)
    const rate = ctx.sampleRate
    const swung = swungSpan(step, duration, s.audioSwing)
    // Four hits in 125 ms at 48 kHz start 1,500 frames apart. With a 100 ms last
    // tail the buffer takes 3 × 1500 + 4800 = 9300 frames.
    const gap = Math.round(rate * swung / event.count)
    // Skip entire strikes, preserving the pitch, decay and noise of each
    // remaining hit by starting partway through the original buffer.
    let first = 0
    while (first < event.count && when + first * gap / rate < clock) first++
    if (first === event.count) return
    // At exactly 31.25 ms in that four-hit roll, frame 1500 is still due. Even an
    // instant later the next playable attack is at frame 3000. The offset advances
    // both the start time and the read position.
    const offset = first * gap / rate
    const length = (event.count - 1) * gap + Math.round(rate * tone.length)
    const buffer = ctx.createBuffer(1, length, rate)
    writeBurst(buffer.getChannelData(0), rate, tone, event.count, gap)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const pan = nodes.pan(tone.pan)
    source.connect(pan).connect(mix)
    active.set(source, when + offset)
    source.onended = () => {
      active.delete(source)
      source.disconnect()
      pan.disconnect()
    }
    source.start(when + offset, offset)
  }

  function read() {
    if (closed || !running) return
    const time = ctx.currentTime
    const points = [], memory: MemoryCell[] = []
    let note = -1, peak = 0
    for (const event of history) {
      if (event.time > time) break
      points.push(event.point)
      memory.push(event)
      if (event.point[1] > 0) note = event.point[0]
    }
    for (const meter of meters) {
      meter.getFloatTimeDomainData(samples)
      for (let i = start; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i] ?? 0))
    }
    return { time, points, note, memory, level: peak }
  }

  function close() {
    if (closed) return
    silence()
    closed = true
    for (const source of active.keys()) {
      source.onended = null
      source.disconnect()
    }
    active.clear()
    disconnect()
    level.disconnect()
    limit.disconnect()
    send.disconnect()
    delay?.disconnect()
    mix.disconnect()
  }

  return { pulse, recover: pulse, update, read, silence, close, get lastStep() { return history.at(-1) } }
}
