import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import type { PulseClock } from '@waterfallsim/studio/scene/pulse-clock'
import { loopCut, printRate } from '@waterfallsim/studio/scene/infinity-cut'
import { type infinity, loopIndex, loopRate, loopStart } from '@waterfallsim/studio/scene/infinity-design'

type Design = typeof infinity.defaults
type Meter = Design & { audioTempo: number; audioSwing: number }
type Hit = { at: number; time: number; source: AudioBufferSourceNode; envelope?: GainNode }

// Two different loop speeds can share a downbeat. If the tour frame arrived
// just after it, keep the audio time of the original attack. A slice already
// under way can then enter at its proper offset. Leave off-grid edits alone.
export function infinityEntry(clock: PulseClock, now: number, from: Meter, to: Meter) {
  if (!from.audioInfinity || !to.audioInfinity ||
      from.audioTempo !== to.audioTempo || from.audioSwing !== to.audioSwing) return
  const pulse = clock.points.at(-1)
  if (!pulse || pulse.seconds !== 15 / from.audioTempo || pulse.swing !== from.audioSwing ||
      now > pulse.time + pulse.seconds) return
  // The three rates take 64, 32 and 16 ticks to wrap. Each shorter period divides
  // the longer one, so the slower wrap is always common to both. At 120 BPM the
  // strict half-tick window excludes exactly 62.5 ms either side.
  const span = 32 / Math.min(loopRate(from.audioInfinitySpeed), loopRate(to.audioInfinitySpeed))
  const start = pulse.time + (span * Math.round(pulse.step / span) - pulse.step) * pulse.seconds
  if (Math.abs(start - now) < pulse.seconds / 2) return start
}

const caches = new WeakMap<BaseAudioContext, AudioBuffer[]>()

// A phrase follows the deck's queued points, including the current slice
// when a level is raised. It never owns a timer, transport or audio context.
export function createInfinity(nodes: ReturnType<typeof audioNodes>, bus: AudioNode, clock: PulseClock) {
  const {ctx} = nodes
  function buffer(index: number, step: number) {
    let cache = caches.get(ctx)
    if (!cache) {
      cache = []
      caches.set(ctx,cache)
    }
    const address = index * 32 + step
    let entry = cache[address]
    if (!entry) {
      const pcm = loopCut(index,step)
      entry = ctx.createBuffer(2,pcm.left.length,printRate)
      entry.getChannelData(0).set(pcm.left)
      entry.getChannelData(1).set(pcm.right)
      cache[address] = entry
    }
    return entry
  }
  let last = -1, index = 0, rate = 1, start = 0, attack = 0
  let level: GainNode | undefined
  const queued: Hit[] = []

  // Retune only unsounded attacks inside the deck's existing lookahead.
  // Leave a render quantum alone. Its samples may already be on the way
  // to the listener. Released slices continue through their natural tails.
  function forgetStarted() {
    // At 48 kHz, starts through frame +128 are already committed. Frame +129 can
    // still be replaced on a rotation edit.
    const committed = ctx.currentTime + 128 / ctx.sampleRate
    while (queued[0] && queued[0].time <= committed) queued.shift()
  }
  function stop() {
    if (!level) return
    forgetStarted()
    for (const hit of queued) hit.source.stop()
    queued.length = 0
    nodes.set(level.gain, 0, .004)
    level = undefined
    last = -1
  }
  function shape(hit: Hit, offset: number) {
    if (!level) return
    if (!hit.envelope && attack > offset) {
      hit.envelope = nodes.gain(1)
      hit.envelope.connect(level)
    }
    const gain = hit.envelope?.gain
    if (!gain) return
    // A linear 55 ms attack joined 22 ms late starts at gain 22/55 = .4. It
    // reaches unity 33 ms later at the same instant as a hit heard from the start.
    const when = hit.time + offset
    gain.cancelScheduledValues(when)
    gain.setValueAtTime(attack > offset ? offset / attack : 1, when)
    if (attack > offset) gain.linearRampToValueAtTime(1, hit.time + attack)
  }
  function slice(at: number, time: number, previous?: Hit) {
    if (!level) return
    const clip = buffer(index, (at + start) % 32)
    const offset = Math.max(0, ctx.currentTime - time)
    if (offset >= clip.duration) return
    previous?.source.stop()
    const source = nodes.track(ctx.createBufferSource())
    source.buffer = clip
    const hit = previous ?? { at, time, source }
    hit.source = source
    shape(hit, offset)
    source.connect(hit.envelope ?? level)
    source.start(time + offset, offset)
    if (!previous && time > ctx.currentTime) queued.push(hit)
  }
  function schedule() {
    if (!level) return
    forgetStarted()
    for (const p of clock.points) {
      if (p.step <= last) continue
      last = p.step
      if (rate === .5 && p.step % 2) continue
      slice(p.step * rate, p.swung)
      if (rate === 2) {
        // With 25% swing at 120 BPM the odd attack lands at 156.25 ms. Double
        // speed inserts hits halfway through the long and short intervals, at
        // 78.125 and 203.125 ms. Source pitch stays fixed.
        const end = p.time + p.seconds * (p.step % 2 ? 1 : 1 + p.swing / 100)
        slice(p.step * rate + 1, (p.swung + end) / 2)
      }
    }
  }
  function update(s: Design) {
    const next = loopIndex(s.audioInfinityLoop)
    const speed = loopRate(s.audioInfinitySpeed)
    if (!s.audioInfinity || index !== next || rate !== speed) stop()
    if (!s.audioInfinity) return
    const nextStart = loopStart(s.audioInfinityStart)
    const rotate = nextStart !== start
    const nextAttack = .055 * s.audioInfinitySoften / 100
    const soften = nextAttack !== attack
    start = nextStart
    attack = nextAttack
    if (!level) {
      index = next
      rate = speed
      level = nodes.gain(0)
      level.connect(bus)
      schedule()
    } else if (rotate || soften) {
      forgetStarted()
      for (const hit of queued) {
        // A buffer is immutable after start(). Reuse the pending envelope
        // when rotating and only automate its gain for further softening.
        if (rotate || (attack && !hit.envelope)) slice(hit.at, hit.time, hit)
        else shape(hit, 0)
      }
    }
    nodes.set(level.gain,s.audioInfinity * .009, .005)
  }
  return { update, schedule, stop }
}
