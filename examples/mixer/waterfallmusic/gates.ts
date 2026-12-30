import { decodePart } from '@waterfallmusic/sdk/receiver'
import type { MidiEvent } from '@waterfallmusic/sdk/sequence'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/mixer'
import { devices, ids } from '@waterfallsim/studio/scene/constellation/bank'

export type InputId = Bus | `rack:${string}`
export const rackInstruments = ids
  .filter(id => devices[id]!.kind === 'instrument')
  .map(id => ({
    id: `rack:${id}` as const,
    model: id,
    name: devices[id]!.title,
  }))
export const musicInputs = [...mixerBuses, ...rackInstruments]
export function isInstrument(id: InputId): id is `rack:${string}` {
  return id.startsWith('rack:')
}
export const nativeBus = (id: InputId): Bus => (isInstrument(id) ? 'Synth' : id)

interface Edge {
  seconds: number
  level: number
}
interface GateSchedule {
  current: Edge[]
  next: Edge[] | undefined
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
  private racks = new WeakMap<GainNode, Map<InputId, GainNode>>()
  readonly patch = (strips: Record<Bus, GainNode>) => {
    const rackInputs = new Map<string, GainNode>()
    const sources = { ...strips, rackInputs, genericStrips: !this.legacy }
    const rack = new Map<InputId, GainNode>()
    this.racks.set(strips.Synth, rack)
    const tap = (key: GainNode, destination: GainNode) => {
      const source = destination.context.createGain()
      if (this.legacy) source.connect(destination)
      this.paths.set(key, { source, destination })
      return source
    }
    for (const id of Object.keys(strips) as Bus[]) sources[id] = tap(strips[id], strips[id])
    // Each add-on gets its own envelope before the mix. Gates must never
    // attenuate the sum of other rack instruments or a wet return.
    for (const { id, model } of rackInstruments) {
      const source = strips.Synth.context.createGain()
      if (this.legacy) source.connect(strips.Synth)
      this.paths.set(source, { source, destination: strips.Synth })
      rack.set(id, source)
      rackInputs.set(model, source)
    }
    return sources
  }
  /** Clip playback shares its native source gate. Signals routed to the same
   * audio destination by another channel bypass that gate. */
  source(strip: GainNode) {
    const path = this.paths.get(strip)
    if (!path) throw Error('Missing clip input')
    return path.source
  }
  connect(strip: GainNode, destination: GainNode | undefined, pan?: number, id?: InputId) {
    const key = id && isInstrument(id) ? this.racks.get(strip)?.get(id) : strip
    const path = key && this.paths.get(key)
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
    if (path.pan && pan !== undefined) path.pan.pan.value = (pan - 64) / (pan < 64 ? 64 : 63)
    return path.source.gain
  }
}

/** Sample-accurate strip gates, shared by online and offline playback.
 * Schedule short notes on the Web Audio clock. Frame updates only refill
 * lookahead and never decide whether an individual note will sound. */
export class MidiGates {
  private routed = new Set<InputId>()
  private strips = new Map<AudioParam, GateSchedule>()
  private until = 0
  private dirty = true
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
    if (this.dirty) {
      this.release()
      this.dirty = false
      this.until = 0
      const routes = this.project.gateRouting()
      for (const bus of this.routed) {
        if (routes.has(bus)) continue
        const strip = this.mixer.input(nativeBus(bus))!
        this.project.instruments.connect(strip, strip, undefined, bus)
      }
      this.routed = new Set(routes.keys())
      if (!routes.size) return
      const messages = sequence.messages()
      const upcoming = sequence.nextLap(() => sequence.messages())
      const cache = new Map<number, GateSchedule>()
      for (const [id, ch] of routes) {
        const strip = this.mixer.input(nativeBus(id))
        const bus = this.project.destination(ch, nativeBus(id))
        const destination = bus && this.mixer.input(bus)
        if (!strip || (bus && !destination)) throw Error('No input on ' + id)
        const gain = this.project.instruments.connect(strip, destination, sequence.channel(ch).pan, id)
        const edges = cache.get(ch) ?? {
          current: gateEnvelope(ch, messages),
          next: upcoming && gateEnvelope(ch, upcoming),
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
    const span = sequence.seconds
    const first = Math.floor((from - this.origin) / span)
    const lap = Math.floor((Math.max(this.start, now) - this.origin) / span)
    for (const [gain, envelope] of this.strips) {
      for (let i = first; this.origin + i * span < end; i++) {
        const start = this.origin + i * span
        const edges = i > lap && envelope.next ? envelope.next : envelope.current
        let current = 0
        for (const { seconds, level } of edges) {
          const at = start + seconds
          if (at >= end || seconds >= span) break
          if (at <= from) current = level
          else gain.setValueAtTime(level, at)
        }
        // Restore the current velocity on seek, an edit or a late refill.
        if (i === first) gain.setValueAtTime(current, from)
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
      const strip = this.mixer.input(nativeBus(bus))
      if (strip) this.project.instruments.connect(strip, strip, undefined, bus)
    }
    this.routed.clear()
  }
}
