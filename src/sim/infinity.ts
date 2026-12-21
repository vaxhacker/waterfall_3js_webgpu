import type { audioNodes } from './audio-nodes'
import type { PulseClock } from './pulse-clock'
import { loopCut, printRate } from './infinity-cut'
import { type infinity, loopIndex, loopRate } from './infinity-design'

type Design = typeof infinity.defaults
type Meter = Design & { audioTempo: number; audioSwing: number }

// Two different loop speeds can share a downbeat. If the tour frame arrived
// just after it, keep the audio time of the original attack. A slice already
// under way can then enter at its proper offset. Leave off-grid edits alone.
export function infinityEntry(clock: PulseClock, now: number, from: Meter, to: Meter) {
  if (!from.audioInfinity || !to.audioInfinity ||
      from.audioTempo !== to.audioTempo || from.audioSwing !== to.audioSwing) return
  const pulse = clock.points.at(-1)
  if (!pulse || pulse.seconds !== 15 / from.audioTempo || pulse.swing !== from.audioSwing ||
      now > pulse.time + pulse.seconds) return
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
  let last = -1, index = 0, rate = 1
  let level: GainNode | undefined
  function stop() {
    if (!level) return
    // Every queued source is a bounded one-shot. Let it retire through
    // its old fader while the next take comes up at the same playhead.
    nodes.set(level.gain, 0, .004)
    level = undefined
    last = -1
  }
  function slice(at: number, start: number) {
    if (!level) return
    const clip = buffer(index, at % 32)
    const offset = Math.max(0, ctx.currentTime - start)
    if (offset >= clip.duration) return
    const source = nodes.track(ctx.createBufferSource())
    source.buffer = clip
    source.connect(level)
    source.start(start + offset, offset)
  }
  function schedule() {
    if (!level) return
    for (const p of clock.points) {
      if (p.step <= last) continue
      last = p.step
      if (rate === .5 && p.step % 2) continue
      slice(p.step * rate, p.swung)
      if (rate === 2) {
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
    if (!level) {
      index = next
      rate = speed
      level = nodes.gain(0)
      level.connect(bus)
      schedule()
    }
    nodes.set(level.gain,s.audioInfinity * .009, .005)
  }
  return { update, schedule, stop }
}
