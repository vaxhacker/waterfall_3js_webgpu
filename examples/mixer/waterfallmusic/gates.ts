import { decodePart } from '@waterfallmusic/sdk/receiver'
import type { MidiEvent } from '@waterfallmusic/sdk/sequence'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/mixer'
import {
  type LoopClock,
  recallAfter,
  renderAhead,
  songTime,
  soundingLap,
  soundingLaps,
} from '@waterfallmusic/sdk/loop-clock'

export type InputId = Bus
export const musicInputs = mixerBuses

interface Edge {
  seconds: number
  level: number
}

/** One envelope per MIDI part. An overlapping release must leave the
 * loudest remaining note in control, even for unison notes on two tracks. */
export function gateEnvelope(
  channel: number,
  messages: readonly MidiEvent[],
  returning?: { tick: number; turn: number },
): Edge[] {
  return envelope(decodePart(channel, messages), returning)
}

function envelope(part: ReturnType<typeof decodePart>, returning?: { tick: number; turn: number }): Edge[] {
  const { notes, volume, expressionChanges } = part
  let expression = part.expression
  const events = [
    ...notes.flatMap(({ start, duration, velocity }) => {
      let end = start + duration
      // On the way back, only notes still down at the turn can carry
      // through a cut. A shorter note opens its own sixteenth just once.
      if (returning && end < returning.turn - 1e-9) {
        const { tick } = returning
        end = Math.min(end, (Math.floor((start + 1e-9) / tick) + 1) * tick)
      }
      return [
        { seconds: start, velocity },
        { seconds: end, velocity: -velocity },
      ]
    }),
    ...(expressionChanges ?? []),
  ].sort((a, b) => a.seconds - b.seconds)
  const edges: Edge[] = [{ seconds: 0, level: 0 }]
  const counts = new Map<number, number>()
  let high = 0
  for (const event of events) {
    const { seconds } = event
    if ('expression' in event) expression = event.expression
    else {
      const v = Math.abs(event.velocity)
      const count = (counts.get(v) ?? 0) + Math.sign(event.velocity)
      if (count) counts.set(v, count)
      else counts.delete(v)
      if (v < high) continue
      high = Math.max(0, ...counts.keys())
    }
    const level = (high * volume * expression) / 127 ** 3
    const last = edges[edges.length - 1]!
    if (last.seconds === seconds) last.level = level
    else if (last.level !== level) edges.push({ seconds, level })
  }
  return edges
}

/** Independent source taps keep a gate upstream of the destination's
 * inserts. Two senders can share a destination without gating one another. */
export class InstrumentInputs {
  private paths = new WeakMap<
    GainNode,
    { source: GainNode; destination?: GainNode; pan?: StereoPannerNode }
  >()
  /** Every source stays silent until a MIDI channel connects it. */
  readonly patch = (strips: Record<Bus, GainNode>) => {
    const sources = { ...strips, genericStrips: true }
    for (const id of Object.keys(strips) as Bus[]) {
      const source = strips[id].context.createGain()
      this.paths.set(strips[id], { source })
      sources[id] = source
    }
    return sources
  }
  /** Send the source of a strip to a strip, placed by a MIDI pan from 0 to 127
   * where 64 is the center. Without a destination it is disconnected. */
  connect(strip: GainNode, destination?: GainNode, pan = 64) {
    const path = this.paths.get(strip)
    if (!path) throw Error('Missing instrument input')
    if (path.destination !== destination) {
      if (!path.destination) {
        // A source that joins stays shut until its gate opens it. After an edit that is one
        // handover later (16 ms), and an instrument can sound without a note, as the breath
        // of the Choir does. Shut it first: the device plays on between two calls.
        const { gain } = path.source
        const now = strip.context.currentTime
        gain.cancelScheduledValues(now)
        gain.setValueAtTime(0, now)
      }
      path.source.disconnect()
      path.pan?.disconnect()
      delete path.pan
      delete path.destination
      if (destination) {
        path.destination = destination
        path.pan = strip.context.createStereoPanner()
        // A mono instrument fills both ears before its pan, like every other one.
        path.pan.channelCountMode = 'explicit'
        path.source.connect(path.pan).connect(destination)
      }
    }
    if (path.pan) path.pan.pan.value = (pan - 64) / (pan < 64 ? 64 : 63)
    return path.source.gain
  }
}

interface GateLap {
  edges: Edge[]
  returning: Edge[] | undefined
}
interface GateSchedule {
  current: GateLap[]
  next: GateLap[] | undefined
}

/** Sample-accurate strip gates, shared by online and offline playback.
 * Schedule short notes on the Web Audio clock. Frame updates only refill
 * lookahead and never decide whether an individual note will sound. */
export class MidiGates {
  private routed = new Set<InputId>()
  // One envelope per lap until every delayed note has come round. The last repeats.
  private strips = new Map<AudioParam, GateSchedule>()
  private timing: { tempo: number; length: number; bars: number; seconds: number } | undefined
  private heard = 0
  private until = 0
  private committed = 0
  private dirty = true
  private loopVersion = 0
  private invalidate = () => {
    this.dirty = true
  }
  constructor(
    readonly project: MusicProject,
    readonly mixer: { input(bus: Bus): GainNode | undefined },
    readonly context: BaseAudioContext,
    readonly origin: number,
    readonly start = origin,
    readonly stop = Infinity,
    readonly loop?: LoopClock,
  ) {
    project.sequence.addEventListener('change', this.invalidate)
    project.sequence.addEventListener('generator-recall', this.invalidate)
    project.addEventListener('gate-change', this.invalidate)
    this.schedule()
  }
  private release(at = this.context.currentTime) {
    for (const gain of this.strips.keys()) {
      gain.cancelScheduledValues(at)
      gain.setValueAtTime(1, at)
    }
    this.strips.clear()
  }
  /** An edit leaves all edges before the audio handover in place. */
  schedule(now = this.context.currentTime, force = false, heardAt = now) {
    // Another edit can arrive before the booked handover sounds.
    this.committed = Math.max(now, this.committed)
    now = this.committed
    const at = Math.max(this.start, heardAt)
    const { sequence } = this.project
    if (force || this.dirty || this.loopVersion !== (this.loop?.version ?? 0)) {
      this.release(now)
      this.dirty = false
      this.loopVersion = this.loop?.version ?? 0
      this.until = 0
      const routes = this.project.gateRouting()
      for (const bus of this.routed) {
        if (routes.has(bus)) continue
        this.project.instruments.connect(this.mixer.input(bus)!)
      }
      this.routed = new Set(routes.keys())
      if (!routes.size) return
      // Keep both the lap size and the page boundary with the outgoing envelopes.
      // Auto can resize the song, and a booked handover can lie beyond a recall.
      const { tempo, length, bars, seconds } = sequence
      this.timing = { tempo, length, bars, seconds }
      this.heard = recallAfter(this, sequence, at, soundingLap(this, sequence, at).id)
      const read = () => sequence.laps(() => sequence.midiSchedule())
      const laps = sequence.currentLap(songTime(this, sequence, at), read)
      const upcoming = sequence.nextLap(read)
      const range = this.loop?.bounce
      const tick = 15 / sequence.tempo
      const back = range && { tick, turn: (range.start + range.length) * tick }
      const cache = new Map<number, GateSchedule>()
      for (const [id, ch] of routes) {
        const strip = this.mixer.input(id)
        const bus = this.project.destination(ch)
        const destination = bus && this.mixer.input(bus)
        if (!strip || (bus && !destination)) throw Error('No input on ' + id)
        const { pan } = sequence.channel(ch)
        const gain = this.project.instruments.connect(strip, destination, pan)
        const plans = new Map<(typeof laps)[number], GateLap>()
        const plan = (schedule: (typeof laps)[number]) => {
          const saved = plans.get(schedule)
          if (saved) return saved
          const part = decodePart(ch, schedule.channel(ch))
          const lap = { edges: envelope(part), returning: back && envelope(part, back) }
          plans.set(schedule, lap)
          return lap
        }
        const edges = cache.get(ch) ?? { current: laps.map(plan), next: upcoming?.map(plan) }
        cache.set(ch, edges)
        this.strips.set(gain, edges)
        gain.setValueAtTime(0, now)
      }
    }
    if (this.until <= now + 0.4) this.fill(now, 0.8)
  }
  /** Extend the outgoing envelopes without reading the pending notes or routes.
   * The handover cancels only the portion that has yet to sound. */
  beforeRender() {
    if (this.loopVersion !== (this.loop?.version ?? 0)) return
    const now = Math.max(this.context.currentTime, this.committed)
    this.fill(now, renderAhead)
  }
  private fill(now: number, duration: number) {
    const sequence = this.timing
    if (!sequence || !this.strips.size) return
    const from = Math.max(this.origin, this.start, this.until, now)
    const end = Math.min(this.stop, now + duration)
    if (from >= end) return
    const ahead = [...soundingLaps(this, sequence, from, end)].filter(
      ({ base, from: opens, to }) => base + opens < end && base + to > from,
    )
    for (const [gain, envelope] of this.strips) {
      for (const { id, lap, base, from: opens, to, returning } of ahead) {
        const laps = id > this.heard && envelope.next ? envelope.next : envelope.current
        const plan = laps[Math.min(lap, laps.length - 1)]!
        const edges = returning && plan.returning ? plan.returning : plan.edges
        // Restore the velocity that is held here, after a seek, an edit, a late
        // refill or a jump into the middle of a note.
        const begin = Math.max(from, base + opens)
        let first = 0
        let high = edges.length
        while (first < high) {
          const mid = (first + high) >> 1
          const { seconds } = edges[mid]!
          if (base + seconds <= begin && seconds < to) first = mid + 1
          else high = mid
        }
        let current = edges[first - 1]?.level ?? 0
        // Match the clock tolerance at a reversal without swallowing any
        // actual edge just after the opening.
        if (returning)
          for (let i = first; i < edges.length; i++) {
            const { seconds, level } = edges[i]!
            if (base + seconds > begin + 1e-9 || seconds >= to) break
            current = level
          }
        gain.setValueAtTime(current, begin)
        for (let i = first; i < edges.length; i++) {
          const { seconds, level } = edges[i]!
          const at = base + seconds
          if (at >= end || seconds >= to) break
          gain.setValueAtTime(level, at)
        }
      }
      if (end === this.stop) gain.setValueAtTime(0, end)
    }
    this.until = end
  }
  close() {
    this.project.sequence.removeEventListener('change', this.invalidate)
    this.project.sequence.removeEventListener('generator-recall', this.invalidate)
    this.project.removeEventListener('gate-change', this.invalidate)
    this.release()
    for (const bus of this.routed) {
      const strip = this.mixer.input(bus)
      if (strip) this.project.instruments.connect(strip)
    }
    this.routed.clear()
  }
}
