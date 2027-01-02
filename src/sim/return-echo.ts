import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { echoTime, type EchoDesign } from '@waterfallsim/studio/scene/return-design'

type Frame = EchoDesign & { audioTempo: number }

/** Both read heads write continuously. Move the silent one first, then
 * crossfade at fixed speeds. A tempo change never bends a sustained note. */
function delayHeads(source: AudioNode, sink: AudioNode, seconds: number) {
  const ctx = source.context
  function readHead(amount: number) {
    const delay = ctx.createDelay(4.1)
    const mix = ctx.createGain()
    mix.gain.value = amount
    delay.delayTime.value = seconds
    source.connect(delay).connect(mix).connect(sink)
    return { delay: delay.delayTime, mix: mix.gain }
  }
  const heads = [readHead(1), readHead(0)] as const
  let active: 0 | 1 = 0
  let last = seconds
  let until = 0
  let queued = 0
  return (time: number) => {
    if (time === last) return
    const now = ctx.currentTime
    // While a fade runs, coalesce additional edits into its successor.
    if (now >= queued) {
      queued = Math.max(until + 1 / ctx.sampleRate, now)
      until = queued + 0.012
      active = active === 0 ? 1 : 0
    }
    last = time
    const next = heads[active]
    next.delay.setValueAtTime(time, queued)
    for (const head of heads) {
      head.mix.cancelScheduledValues(queued)
      head.mix.setValueAtTime(head === next ? 0 : 1, queued)
      head.mix.linearRampToValueAtTime(head === next ? 1 : 0, until)
    }
  }
}

// One stereo, wet-only instrument on A. The feedback matrix has row
// sum <= 0.88. Filtering and a soft guard are inside the loop, before
// crossfeed. A hard-panned source keeps its own side on the first echo.
export function createReturnEcho(
  nodes: ReturnType<typeof audioNodes>, source: AudioNode, sink: AudioNode, initial: Frame,
  signal?: AbortSignal,
) {
  const { ctx, gain, filter, set } = nodes
  const split = ctx.createChannelSplitter(2), join = ctx.createChannelMerger(2)
  const across = ctx.createChannelSplitter(2)
  const low = filter('highpass', 0), high = filter('lowpass', 5100)
  low.Q.value = high.Q.value = -3.02
  const guard = ctx.createWaveShaper()
  guard.curve = new Float32Array([-0.83, -0.5, 0, 0.5, 0.83])
  // In a pull graph the feedback edge supplies the previous render
  // quantum. Give the first injection the same head start and take that
  // block off the read time, so all repeats land on the beat.
  const frames = 'renderQuantumSize' in ctx && typeof ctx.renderQuantumSize === 'number'
    ? ctx.renderQuantumSize : 128
  const block = frames / ctx.sampleRate
  const seedDelay = ctx.createDelay(0.1)
  seedDelay.delayTime.value = block
  source.connect(seedDelay).connect(split)
  const time = (s: Frame) => Math.max(0, echoTime(s) - block)
  const move = delayHeads(join, low, time(initial))
  low.connect(high).connect(sink)
  high.connect(guard).connect(across)
  function channel(ear: number) {
    const seed = gain(1), same = gain(0), other = gain(0)
    split.connect(seed, ear).connect(join, 0, ear)
    across.connect(same, ear).connect(join, 0, ear)
    across.connect(other, ear).connect(join, 0, 1 - ear)
    return { seed, same, other }
  }
  const channels = [channel(0), channel(1)] as const
  // The input and output gates sit outside the feedback loop. Break
  // both delay paths only when the branch retires, after any fade.
  signal?.addEventListener('abort', () => {
    join.disconnect()
    high.disconnect()
  }, { once: true })
  let first = true
  function adjust(param: AudioParam, value: number) {
    if (first) nodes.initialize(param, value)
    else set(param, value, 0.012)
  }
  return (s: Frame) => {
    const bounce = s.audioReturnEchoCross / 100
    const feedback = s.audioReturnEchoFeedback / 100
    move(time(s))
    adjust(low.frequency, Math.min(ctx.sampleRate * 0.47, s.audioReturnEchoLowCut))
    adjust(high.frequency, Math.min(ctx.sampleRate * 0.47, s.audioReturnEchoHighCut))
    adjust(channels[1].seed.gain, 1 - 0.75 * bounce)
    for (const { same, other } of channels) {
      // Add the two feedback rows and the sum scales by f. Subtract them and the
      // difference scales by f(1−2b), with f = feedback and b = bounce. For a
      // small left pulse at 75% bounce, (L−R)/(L+R) went 1, −.5, .25, −.125 over
      // four echoes. At 50% both ears match after the first.
      adjust(same.gain, feedback * (1 - bounce))
      adjust(other.gain, feedback * bounce)
    }
    first = false
  }
}
