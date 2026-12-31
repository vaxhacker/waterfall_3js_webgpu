import { soundVersion } from '@waterfallmusic/sdk/devices/types'
import { decodePart } from '@waterfallmusic/sdk/receiver'
import type { MidiEvent } from '@waterfallmusic/sdk/sequence'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/mixer'
import { type LoopClock, songTime, soundingLap, soundingLaps } from '@waterfallmusic/sdk/loop-clock'

export type InputId = Bus
export const musicInputs = mixerBuses

interface Edge {
  seconds: number
  level: number
}

/** One envelope per MIDI part. An overlapping release must leave the
 * loudest remaining note in control, even for unison notes on two tracks. */
export function gateEnvelope(channel: number, messages: readonly MidiEvent[]): Edge[] {
  const part = decodePart(channel, messages)
  const { notes, volume, expressionChanges } = part
  let expression = part.expression
  const events = [
    ...notes.flatMap(({ start, duration, velocity }) => [
      { seconds: start, velocity },
      { seconds: start + duration, velocity: -velocity },
    ]),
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
  // Only pre-v3 songs implicitly connected every native WaterfallSim source.
  // Keep their graph on load. New projects connect sources via MIDI gates.
  legacy = false
  private paths = new WeakMap<
    GainNode,
    { source: GainNode; destination: GainNode | undefined; pan?: StereoPannerNode }
  >()
  readonly patch = (strips: Record<Bus, GainNode>) => {
    const sources = { ...strips, genericStrips: !this.legacy }
    const tap = (key: GainNode, destination: GainNode) => {
      const source = destination.context.createGain()
      if (this.legacy) source.connect(destination)
      this.paths.set(key, { source, destination })
      return source
    }
    for (const id of Object.keys(strips) as Bus[]) sources[id] = tap(strips[id], strips[id])
    return sources
  }
  /** Clip playback shares its native source gate. Signals routed to the same
   * audio destination by another channel bypass that gate. */
  source(strip: GainNode) {
    const path = this.paths.get(strip)
    if (!path) throw Error('Missing clip input')
    return path.source
  }
  /** In a new song a mono instrument fills both ears before its pan, like every
   * other instrument. In 1.28 it was 3 dB quieter, or 6 dB on one side, and a
   * song with sound version 0 keeps that. */
  connect(
    strip: GainNode,
    destination: GainNode | undefined,
    pan?: number,
    version: number = soundVersion.value,
  ) {
    const path = this.paths.get(strip)
    if (!path) throw Error('Missing instrument input')
    if (path.destination !== destination || !!path.pan !== (!!destination && pan !== undefined)) {
      path.source.disconnect()
      path.pan?.disconnect()
      delete path.pan
      path.destination = destination
      if (destination && pan !== undefined) {
        path.pan = strip.context.createStereoPanner()
        path.source.connect(path.pan).connect(destination)
      } else if (destination && this.legacy) path.source.connect(destination)
    }
    if (path.pan && pan !== undefined) {
      path.pan.channelCountMode = version ? 'explicit' : 'clamped-max'
      path.pan.pan.value = (pan - 64) / (pan < 64 ? 64 : 63)
    }
    return path.source.gain
  }
}

interface GateSchedule {
  current: Edge[][]
  next: Edge[][] | undefined
}

/** Sample-accurate strip gates, shared by online and offline playback.
 * Schedule short notes on the Web Audio clock. Frame updates only refill
 * lookahead and never decide whether an individual note will sound. */
export class MidiGates {
  private routed = new Set<InputId>()
  // One envelope per lap until every delayed note has come round. The last repeats.
  private strips = new Map<AudioParam, GateSchedule>()
  private until = 0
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
  private release() {
    for (const gain of this.strips.keys()) {
      gain.cancelScheduledValues(this.context.currentTime)
      gain.setValueAtTime(1, this.context.currentTime)
    }
    this.strips.clear()
  }
  schedule() {
    const now = this.context.currentTime
    const { sequence } = this.project
    if (this.dirty || this.loopVersion !== (this.loop?.version ?? 0)) {
      this.release()
      this.dirty = false
      this.loopVersion = this.loop?.version ?? 0
      this.until = 0
      const routes = this.project.gateRouting()
      for (const bus of this.routed) {
        if (routes.has(bus)) continue
        const strip = this.mixer.input(bus)!
        this.project.instruments.connect(strip, strip)
      }
      this.routed = new Set(routes.keys())
      if (!routes.size) return
      const read = () => sequence.laps(() => sequence.messages())
      const laps = sequence.currentLap(songTime(this, sequence, Math.max(this.start, now)), read)
      const upcoming = sequence.nextLap(read)
      const cache = new Map<number, GateSchedule>()
      for (const [id, ch] of routes) {
        const strip = this.mixer.input(id)
        const bus = this.project.destination(ch, id)
        const destination = bus && this.mixer.input(bus)
        if (!strip || (bus && !destination)) throw Error('No input on ' + id)
        const { pan } = sequence.channel(ch)
        const gain = this.project.instruments.connect(strip, destination, pan, this.project.soundVersion)
        const edges = cache.get(ch) ?? {
          current: laps.map(messages => gateEnvelope(ch, messages)),
          next: upcoming?.map(messages => gateEnvelope(ch, messages)),
        }
        cache.set(ch, edges)
        this.strips.set(gain, edges)
        gain.setValueAtTime(0, now)
      }
    }
    if (!this.strips.size || this.until > now + 0.4) return
    const from = Math.max(this.origin, this.start, this.until, now)
    const end = Math.min(this.stop, now + 0.8)
    if (from >= end) return
    const heard = soundingLap(this, sequence, Math.max(this.start, now)).id
    const ahead = [...soundingLaps(this, sequence, from, end)].filter(
      ({ base, from: opens, to }) => base + opens < end && base + to > from,
    )
    for (const [gain, envelope] of this.strips) {
      for (const { id, lap, base, from: opens, to } of ahead) {
        const laps = id > heard && envelope.next ? envelope.next : envelope.current
        const edges = laps[Math.min(lap, laps.length - 1)]!
        // Restore the velocity that is held here, after a seek, an edit, a late
        // refill or a jump into the middle of a note.
        const begin = Math.max(from, base + opens)
        let current = 0
        for (const { seconds, level } of edges) {
          const at = base + seconds
          if (at > begin || seconds >= to) break
          current = level
        }
        gain.setValueAtTime(current, begin)
        for (const { seconds, level } of edges) {
          const at = base + seconds
          if (at >= end || seconds >= to) break
          if (at > begin) gain.setValueAtTime(level, at)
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
      if (strip) this.project.instruments.connect(strip, strip)
    }
    this.routed.clear()
  }
}
