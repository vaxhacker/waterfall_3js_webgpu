import { validateRouting, type TrackRouting, type TapStage, type TapNote } from '@waterfallmusic/sdk/routing'
export type { MidiFeed, MidiTake, TrackRouting, TapStage, TapNote } from '@waterfallmusic/sdk/routing'
import type { Score, Hit } from '@waterfallmusic/sdk/devices/types'
import { isBasic, processChain } from '@waterfallmusic/sdk/midi-effects'
import {
  checkedGenerator,
  generators,
  generate,
  type GeneratorState,
} from '@waterfallmusic/sdk/generators/bank'
import {
  applyMidiEffects,
  editMidiChain,
  emptyMidiChain,
  midiProcessor,
  readMidiChain,
  type MidiChain,
  type MidiChainEdit,
  defaultMidiEffects,
  editMidiEffects,
  type MidiEffects,
} from '@waterfallmusic/sdk/midi-effects'
/** Public editor and wire format. All track, channel and step numbers start at 1. */
export const midiDials = {
  volume: ['Volume', 7, 100],
  pan: ['Pan', 10, 64],
  expression: ['Expression', 11, 127],
  program: ['Program', null, 0],
} as const
export type MidiDial = keyof typeof midiDials
export type MidiChannel = Record<MidiDial, number> & { mute: boolean; solo: boolean }
export interface Step {
  note: number
  velocity: number
  gate: number
}
export interface MidiTrack {
  channel: number
  transpose: number
  velocityScale: number
  mute: boolean
  solo: boolean
}
export interface MidiEvent {
  seconds: number
  bytes: [number, number] | [number, number, number]
  /** Match the release to the right voice even when two tracks hit the same key. */
  voice?: number
  /** Repeat timed controller events on every lap, unlike channel setup. */
  automation?: boolean
}
/** MIDI 1 channel expression follows the latest attacking note. When it
 * ends, resume the previous held note and release to neutral at rest.
 * The pitch wheel assumes the common two-semitone receiver range. */
function expression(notes: readonly Hit[], channel: number, tick: number, events: MidiEvent[]) {
  const seven = (v: number) => Math.max(0, Math.min(127, Math.round(v)))
  for (const axis of ['bend', 'pressure', 'timbre'] as const) {
    const touched = notes.filter(h => h[axis] !== undefined || h.curves?.[axis]?.length)
    if (!touched.length) continue
    const times = new Set<number>()
    // Bound dense chords and do not emit duplicate controller values.
    const budget = Math.max(1, Math.floor(512 / touched.length))
    for (const h of touched) {
      times.add(h.at + h.length)
      const count = Math.min(
        h.curves?.[axis]?.length || 1,
        budget,
        Math.max(1, Math.ceil(h.length * tick * 100)),
      )
      for (let i = 0; i < count; i++) times.add(h.at + (h.length * i) / count)
    }
    let previous: number | undefined
    for (const at of [...times].sort((a, b) => a - b)) {
      const hit = touched.findLast(h => h.at <= at && at < h.at + h.length)
      const curve = hit?.curves?.[axis]
      const v =
        hit && curve?.length
          ? curve[Math.min(curve.length - 1, Math.floor((curve.length * (at - hit.at)) / hit.length))]!
          : (hit?.[axis] ?? (axis === 'timbre' ? 64 : 0))
      if (!Number.isFinite(v)) continue
      const value = axis === 'bend' ? Math.max(0, Math.min(16383, Math.round(8192 + 4096 * v))) : seven(v)
      if (value === previous) continue
      previous = value
      const bytes: MidiEvent['bytes'] =
        axis === 'bend'
          ? [0xe0 | channel, value & 127, value >> 7]
          : axis === 'pressure'
            ? [0xd0 | channel, value]
            : [0xb0 | channel, 74, value]
      events.push({ seconds: at * tick, automation: true, bytes })
    }
  }
}

export function channelName(value: string) {
  if (typeof value !== 'string' || value.length > 32 || /[\r\n\t]/.test(value))
    throw RangeError('Use a channel name up to 32 characters.')
  return value.trim()
}
export function numbered(n: number, name: string) {
  return 'CH ' + String(n).padStart(2, '0') + (name ? ' · ' + name : '')
}

export const channelNumbers = Array.from({ length: 16 }, (_, i) => i + 1)
export const midiFields = Object.keys(midiDials) as MidiDial[]
const voiceCount = 24
const takeBase = Math.max(1024, channelNumbers.length * voiceCount * 2)
const feedBase = takeBase + 512 * channelNumbers.length
const sendBase = feedBase + 512 * channelNumbers.length
const generatedBase = sendBase + 512 * channelNumbers.length

// Keep generated notes stable across edits to earlier steps. Each lane has
// room for 24 steps at 480 ticks per step, above the grid, takes and routes.
function voiceAddress(used: Set<number>, lane: number, at: number, pitch: number) {
  let id = generatedBase + (lane * 16384 + Math.round(at * 480)) * 128 + pitch
  while (used.has(id)) id += 2 ** 32
  used.add(id)
  return id
}
const origin = Symbol('lane voice')
type OwnedHit = Hit & { [origin]?: number }
type Voiced = TapNote & { voice: number }
interface EventPlan {
  revision: number
  soloPath: Set<number> | undefined
  tracks: Map<number, { pre: Voiced[]; post: Voiced[] }>
  inputs: Map<number, Voiced[]>
  outputs: Map<number, { notes: Voiced[]; score: Score | undefined }>
  dropped: Map<number, number>
}

function integer(n: number, lo: number, hi: number) {
  if (!Number.isInteger(n) || n < lo || n > hi)
    throw RangeError('Expected an integer from ' + lo + ' to ' + hi)
  return n
}
const address = (n: number) => integer(n, 1, channelNumbers.length) - 1
function merge<T extends object>(current: T, patch: Partial<T>) {
  for (const key of Object.keys(patch))
    if (!Object.hasOwn(current, key)) throw RangeError('Unknown field ' + key)
  return { ...current, ...patch }
}
export class StepSequence extends EventTarget {
  private names = channelNumbers.map(() => '')
  channelName(n: number) {
    return this.names[address(n)]!
  }
  channelLabel(n: number) {
    return numbered(n, this.channelName(n))
  }
  channelLabels() {
    return channelNumbers.map(n => this.channelLabel(n))
  }
  renameChannel(n: number, value: string) {
    const label = channelName(value)
    if (this.channelName(n) === label) return
    this.names[n - 1] = label
    // A label is saved, but never invalidates voices or scheduled MIDI.
    this.previewEdits++
    this.dispatchEvent(new Event('channel-name'))
  }
  private parts: MidiChannel[] = channelNumbers.map(() => ({
    volume: 100,
    pan: 64,
    expression: 127,
    program: 0,
    mute: false,
    solo: false,
  }))
  private sources = channelNumbers.map((): GeneratorState => ({ active: null, patches: {} }))
  generator(track: number) {
    return structuredClone(this.sources[address(track)]!)
  }
  setGenerator(track: number, state: GeneratorState) {
    const i = address(track),
      before = this.sources[i]!,
      next = checkedGenerator(state)
    this.sources[i] = next
    // A preview or face selection cannot invalidate a different playing voice.
    if (
      before.active === next.active &&
      !!before.layer === !!next.layer &&
      JSON.stringify(generate(before, this.length)) === JSON.stringify(generate(next, this.length))
    ) {
      this.previewEdits++
      // A queued recall (or its cancellation) changes the upcoming lap even
      // while this lap is identical. Refill pending messages immediately.
      if (next.active && generators[next.active]!.advance) {
        this.recallEdits++
        this.dispatchEvent(new Event('generator-recall'))
      }
      this.dispatchEvent(new Event('generator-patch'))
    } else this.changed()
  }
  advanceGenerators(seconds: number) {
    const tick = this.generatorPosition(seconds)
    for (const [i, state] of this.sources.entries()) {
      if (!state.active) continue
      const p = state.patches[state.active]
      if (!p) continue
      const delta = generators[state.active]!.advance?.(p, tick)
      if (delta)
        this.setGenerator(i + 1, {
          ...state,
          patches: { ...state.patches, [state.active]: { ...p, ...delta } },
        })
    }
  }
  /** Read the score of the lap after this one. A recall queued now lands on that
   * downbeat, before a transport callback can run. Undefined when nothing is due. */
  nextLap<T>(read: () => T): T | undefined {
    const current = this.sources
    const next = current.map(state => {
      const p = state.active ? state.patches[state.active] : undefined
      const delta = p && generators[state.active!]!.advance?.(p, 0)
      return delta ? { ...state, patches: { ...state.patches, [state.active!]: { ...p, ...delta } } } : state
    })
    if (next.every((state, i) => state === current[i])) return
    // A queued recall changes the score without advancing the live revision.
    // Never reuse this lap's notes for lookahead, or vice versa.
    const plan = this.eventPlan
    const feeds = this.feedSlots
    const sends = this.sendSlots
    this.feedSlots = feeds.map(slots => new Map(slots))
    this.sendSlots = sends.map(slots => new Map(slots))
    this.sources = next
    this.eventPlan = undefined
    try {
      return read()
    } finally {
      this.sources = current
      this.eventPlan = plan
      this.feedSlots = feeds
      this.sendSlots = sends
    }
  }
  generatorPosition(seconds: number) {
    return (this.patternTime(seconds) * this.tempo) / 15
  }
  protected generatorOnset(t: number) {
    return t
  }
  private chains = channelNumbers.map(() => emptyMidiChain())
  private racks = channelNumbers.map(() => defaultMidiEffects())
  // Extra sends are parallel to the primary send. All sends participate in
  // cycle detection, including the ones on a muted track.
  private layers = channelNumbers.map((): number[] => [])
  private outputs = channelNumbers.map(channel => ({
    channel,
    transpose: 0,
    velocityScale: 100,
    mute: false,
    solo: false,
  }))
  private cells = channelNumbers.map(() =>
    Array.from({ length: voiceCount }, () => ({ note: 60, velocity: 0, gate: 85 })),
  )
  // Reserve a bounded slot per parent voice and per listener. Array indices
  // would make a held note change owners when a preceding feeder drops out.
  private feedSlots = channelNumbers.map(() => new Map<number, number>())
  private sendSlots = channelNumbers.map(() => new Map<number, number>())
  private instrumentChannels = new Set<number>()
  // Keep the MIDI destination parked while an instrument converts this strip to audio.
  setInstrumentChannels(next: Set<number>) {
    const affectsRoute = this.routes.some(
      (r, i) => r.to && next.has(i + 1) !== this.instrumentChannels.has(i + 1),
    )
    this.instrumentChannels = new Set(next)
    if (affectsRoute) this.changed()
  }
  private routes: TrackRouting[] = channelNumbers.map(() => ({}))
  private previousRoutes: { routes: TrackRouting[]; channels: number[]; layers: number[][] } | undefined
  private rememberRoutes() {
    this.previousRoutes = {
      routes: this.routes,
      channels: this.outputs.map(t => t.channel),
      layers: this.layers.slice(),
    }
  }
  get armedInputs() {
    return channelNumbers.filter(n => this.routes[n - 1]!.feed?.armed)
  }
  routing(track: number): TrackRouting {
    return structuredClone(this.routes[address(track)]!)
  }
  replaceRouting(routes: readonly TrackRouting[]) {
    const next = validateRouting(
      routes,
      this.outputs.map(t => t.channel),
      this.layers,
    )
    this.previousRoutes = undefined
    this.routes = next
    this.changed()
  }
  setRouting(track: number, route: TrackRouting) {
    const candidate = this.routes.slice()
    candidate[address(track)] = route
    this.commitRouting(candidate)
  }
  private commitRouting(candidate: TrackRouting[]) {
    const next = validateRouting(
      candidate,
      this.outputs.map(t => t.channel),
      this.layers,
    )
    this.rememberRoutes()
    this.routes = next
    this.changed()
  }
  get canUndoRouting() {
    return !!this.previousRoutes
  }
  undoRouting() {
    if (!this.previousRoutes) return
    const { routes, channels, layers } = this.previousRoutes
    this.routes = routes
    this.layers = layers
    this.outputs.forEach((track, i) => {
      track.channel = channels[i]!
    })
    this.previousRoutes = undefined
    this.changed()
  }
  activateTake(track: number, active: boolean) {
    const route = this.routing(track)
    if (!route.take) throw Error('Print a take first')
    route.take.active = active
    this.setRouting(track, route)
  }
  clearTake(track: number) {
    const route = this.routing(track)
    if (!route.take) return
    delete route.take
    this.setRouting(track, route)
  }
  /** Capture the selected input independently of monitoring. The printed pass
   * owns its timing, so swing and the lane rack must not be applied twice. */
  printTrack(track: number, stage: 'pre' | 'post' | 'input' = 'post') {
    this.setRouting(track, this.capture(track, stage))
  }
  /** Read all armed inputs from one plan. Never replace a take or keep half a pass. */
  printArmedInputs() {
    const armed = this.armedInputs
    if (!armed.length) throw Error('Arm a MIDI input first')
    const candidate = this.routes.slice()
    for (const track of armed) {
      if (candidate[track - 1]!.take)
        throw Error('Track ' + track + ' has a take. Disarm it or clear the take.')
      try {
        candidate[track - 1] = this.capture(track, 'input')
      } catch (error) {
        throw Error('Track ' + track + ' · ' + (error instanceof Error ? error.message : 'Cannot print'))
      }
    }
    this.commitRouting(candidate)
  }
  private capture(track: number, stage: 'pre' | 'post' | 'input'): TrackRouting {
    const route = this.routing(track)
    if (stage !== 'pre' && stage !== 'post' && stage !== 'input') throw RangeError('Unknown print stage')
    if (stage === 'input' && !route.feed?.armed) throw Error('Arm a MIDI input first')
    const events =
      stage === 'input' ? this.tap(route.feed!.source, route.feed!.stage) : this.tap(track, stage)
    if (!events.length) throw Error('No notes at this tap')
    if (events.length > 512) throw RangeError('More than 512 notes. Shorten the pattern before printing.')
    const tick = 15 / this.tempo
    const notes = events.map(({ start, end, note, velocity }) => {
      const at = start / tick
      return { at, length: Math.min(this.length, end / tick) - at, note, velocity }
    })
    return { ...route, take: { length: this.length, notes, active: false } }
  }
  private held = new Map<number, Partial<Record<MidiDial, number>>>()
  private bpm = 120
  private span = 16
  private revision = 0
  private previewEdits = 0
  private recallEdits = 0
  get scheduleVersion() {
    return this.performanceVersion + this.recallEdits
  }
  private holds = 0
  /** Includes transient controller holds. The saved document revision excludes them. */
  get performanceVersion() {
    return this.revision + this.holds
  }
  get version() {
    return this.revision + this.previewEdits
  }
  get tempo() {
    return this.bpm
  }
  get length() {
    return this.span
  }
  get seconds() {
    return (this.span * 15) / this.bpm
  }
  /** Position in the repeating score. A recording can span several patterns.
   * Snap exact downbeats lost to rounding, even at noninteger beat lengths. */
  patternTime(seconds: number) {
    if (!Number.isFinite(seconds)) throw RangeError('Invalid pattern time')
    if (seconds <= 0) return 0
    const span = this.seconds
    const phase = seconds % span
    // Subtracting a clock origin can lose more precision than the
    // short elapsed interval itself. A nanosecond is below one PCM frame.
    const tolerance = Math.max(1e-9, Number.EPSILON * seconds * 2)
    return phase <= tolerance || span - phase <= tolerance ? 0 : phase
  }
  protected changed() {
    this.revision++
    this.dispatchEvent(new Event('change'))
  }
  /** Publish the validated score once, without bringing across transient holds. */
  replaceFrom(source: StepSequence) {
    if (!(source instanceof StepSequence)) throw TypeError('Expected a step sequence')
    this.parts = structuredClone(source.parts)
    this.outputs = structuredClone(source.outputs)
    for (const slots of [...this.feedSlots, ...this.sendSlots]) slots.clear()
    this.routes = structuredClone(source.routes)
    this.previousRoutes = undefined
    this.layers = structuredClone(source.layers)
    this.racks = structuredClone(source.racks)
    this.sources = structuredClone(source.sources)
    this.chains = structuredClone(source.chains)
    this.cells = structuredClone(source.cells)
    this.names = source.names.slice()
    this.bpm = source.bpm
    this.span = source.span
    this.held.clear()
    this.changed()
  }
  clock(tempo: number, length = this.span) {
    integer(tempo, 30, 300)
    this.span = integer(length, 1, voiceCount)
    this.bpm = tempo
    this.changed()
  }
  channel(n: number, live = true) {
    return { ...this.parts[address(n)]!, ...(live && this.held.get(n)) }
  }
  /** Hold is transient and never changes the saved fader position. */
  hold(changes: readonly { channel: number; field: MidiDial; value: number }[]) {
    if (!changes.length && !this.held.size) return
    const next = new Map<number, Partial<Record<MidiDial, number>>>()
    for (const { channel, field, value } of changes) {
      address(channel)
      if (!midiFields.includes(field)) throw RangeError('Unknown MIDI field')
      next.set(channel, { ...next.get(channel), [field]: integer(value, 0, 127) })
    }
    this.held = next
    this.holds++
    this.dispatchEvent(new Event('change'))
  }
  chain(n: number): MidiChain {
    return structuredClone(this.chains[address(n)]!)
  }
  setChain(n: number, chain: MidiChain) {
    this.chains[address(n)] = readMidiChain(chain)
    this.changed()
  }
  editChain(n: number, edit: MidiChainEdit) {
    const i = address(n)
    this.chains[i] = editMidiChain(this.chains[i]!, edit)
    this.changed()
  }
  effects(n: number): MidiEffects {
    return { ...this.racks[address(n)]! }
  }
  setEffects(n: number, patch: Partial<MidiEffects>) {
    const index = address(n)
    this.racks[index] = editMidiEffects(this.racks[index]!, patch)
    this.changed()
  }
  track(n: number) {
    return { ...this.outputs[address(n)]! }
  }
  layerChannels(track: number) {
    return this.layers[address(track)]!.slice()
  }
  setLayers(track: number, channels: readonly number[]) {
    const i = address(track)
    if (!Array.isArray(channels) || channels.length >= channelNumbers.length)
      throw RangeError('Invalid MIDI layers')
    const seen = new Set([this.outputs[i]!.channel])
    for (const channel of channels) {
      address(channel)
      if (seen.has(channel)) throw RangeError('Duplicate MIDI destination')
      seen.add(channel)
    }
    const next = this.layers.slice()
    next[i] = [...channels]
    validateRouting(
      this.routes,
      this.outputs.map(t => t.channel),
      next,
    )
    this.rememberRoutes()
    this.layers = next
    this.changed()
  }
  steps(n: number) {
    return this.cells[address(n)]!.map(s => ({ ...s }))
  }
  setChannel(n: number, patch: Partial<MidiChannel>) {
    const next = merge(this.channel(n, false), patch)
    for (const k of midiFields) integer(next[k], 0, 127)
    if (typeof next.mute !== 'boolean' || typeof next.solo !== 'boolean')
      throw TypeError('Mute and solo are switches')
    this.parts[n - 1] = next
    this.changed()
  }
  setTrack(n: number, patch: Partial<MidiTrack>) {
    const next = merge(this.track(n), patch)
    address(next.channel)
    if (typeof next.mute !== 'boolean' || typeof next.solo !== 'boolean')
      throw TypeError('Expected track switches')
    integer(next.transpose, -48, 48)
    integer(next.velocityScale, 0, 200)
    if (next.channel !== this.outputs[n - 1]!.channel) {
      const channels = this.outputs.map((t, i) => (i === n - 1 ? next.channel : t.channel))
      validateRouting(this.routes, channels, this.layers)
      this.rememberRoutes()
    }
    // Moving the primary to an existing layer must never double a note.
    this.layers[n - 1] = this.layers[n - 1]!.filter(ch => ch !== next.channel)
    this.outputs[n - 1] = next
    this.changed()
  }
  setStep(track: number, step: number, patch: Partial<Step>) {
    const row = this.cells[address(track)]!
    const i = integer(step, 1, voiceCount) - 1
    const next = merge(row[i]!, patch)
    integer(next.note, 0, 127)
    integer(next.velocity, 0, 127)
    integer(next.gate, 1, 100)
    row[i] = next
    this.changed()
  }
  describe() {
    return {
      version: this.version,
      tempo: this.tempo,
      length: this.length,
      seconds: this.seconds,
      parameters: midiDials,
      channels: channelNumbers.map(n => this.channel(n)),
      channelNames: this.names.slice(),
      chains: channelNumbers.map(n => this.chain(n)),
      tracks: channelNumbers.map(n => ({
        ...this.track(n),
        layers: this.layerChannels(n),
        generator: this.generator(n),
        routing: this.routing(n),
        effects: this.effects(n),
        steps: this.steps(n),
      })),
    }
  }
  enabled(n: number, input = false, destination?: number) {
    const index = address(n)
    const output = this.outputs[index]!
    const layers = this.layers[index]!
    if (destination !== undefined && output.channel !== destination && !layers.includes(destination))
      return false
    if (output.mute || (!output.solo && this.outputs.some(t => t.solo))) return false
    if (input) return true
    const solo = this.parts.some(p => p.solo)
    const audible = (ch: number) => {
      const part = this.parts[ch - 1]!
      return !part.mute && (!solo || part.solo)
    }
    return destination === undefined ? audible(output.channel) || layers.some(audible) : audible(destination)
  }
  protected onset(_track: number, step: number) {
    return step
  }
  /** A routed input replaces local playback only when the whole pattern is
   * idle in Auto. A rest inside a playing phrase must stay a rest. */
  monitoring(track: number) {
    const i = address(track)
    const { feed, take } = this.routes[i]!
    if (!feed || feed.monitor === 'off') return false
    return (
      feed.monitor === 'in' ||
      (feed.armed &&
        !take?.active &&
        !this.sources[i]!.active &&
        !this.cells[i]!.slice(0, this.length).some(step => step.velocity > 0))
    )
  }

  private prepared(i: number, plan: EventPlan): Voiced[] {
    if (!this.enabled(i + 1, true)) return []
    const track = this.outputs[i]!
    const { feed, take } = this.routes[i]!
    const tick = 15 / this.tempo
    if (take?.active && !this.monitoring(i + 1)) {
      const playing: Voiced[] = []
      take.notes.forEach((hit, j) => {
        const start = hit.at * tick
        const end = Math.min(this.seconds, (hit.at + hit.length) * tick)
        if (end > start)
          playing.push({ start, end, note: hit.note, velocity: hit.velocity, voice: takeBase + i * 512 + j })
      })
      return playing
    }
    const notes: Voiced[] = []
    const add = (voice: number, key: number, level: number, start: number, end: number) => {
      const note = key + track.transpose
      const velocity = Math.min(127, Math.round((level * track.velocityScale) / 100))
      if (velocity && note >= 0 && note <= 127 && end > start)
        notes.push({ voice, note, velocity, start, end })
    }
    if (feed && this.monitoring(i + 1)) {
      const incoming = this.readTap(feed.source, feed.stage, plan)
      for (const hit of this.copies(incoming, this.feedSlots[i]!, feedBase, i, plan))
        add(hit.voice, hit.note, hit.velocity, hit.start, hit.end)
      return notes
    }
    const source = this.sources[i]!
    if (source.active) {
      const used = new Set<number>()
      generate(source, this.length).forEach(hit => {
        add(
          voiceAddress(used, i, hit.at, hit.note),
          hit.note,
          hit.velocity,
          this.generatorOnset(hit.at) * tick,
          this.generatorOnset(hit.at + hit.length) * tick,
        )
      })
      if (!source.layer) return notes
    }
    for (let j = 0; j < this.length * 2; j++) {
      const step = this.cells[i]![j % this.length]!
      const start = this.onset(i + 1, j)
      if (start >= this.length) break
      if (!step.velocity) continue
      const end = Math.min(this.length, this.onset(i + 1, j + 1))
      add(
        i * voiceCount * 2 + j,
        step.note,
        step.velocity,
        start * tick,
        (start + ((end - start) * step.gate) / 100) * tick,
      )
    }
    return notes
  }

  private lane(track: number, plan: EventPlan) {
    const saved = plan.tracks.get(track)
    if (saved) return saved
    const i = address(track)
    const pre = this.prepared(i, plan)
    const post =
      this.routes[i]!.take?.active && !this.monitoring(track)
        ? pre
        : pre.flatMap(source => {
            const hit = applyMidiEffects(this.racks[i]!, source, this.seconds)
            return hit ? [{ ...hit, voice: source.voice }] : []
          })
    const lane = { pre, post }
    plan.tracks.set(track, lane)
    return lane
  }
  /** Stable ownership across parallel paths, even if a preceding note disappears. */
  private copies(incoming: Voiced[], slots: Map<number, number>, base: number, i: number, plan: EventPlan) {
    if (incoming.length > 512) plan.dropped.set(i + 1, incoming.length - 512)
    const active = incoming.slice(0, 512)
    const parents = new Set(active.map(hit => hit.voice))
    for (const key of slots.keys()) if (!parents.has(key)) slots.delete(key)
    const used = new Set(slots.values())
    let free = 0
    return active.map(hit => {
      let slot = slots.get(hit.voice)
      if (slot === undefined) {
        while (used.has(free)) free++
        slot = free++
        slots.set(hit.voice, slot)
      }
      return { ...hit, voice: base + i * 512 + slot }
    })
  }
  private sendTo(channel: number) {
    if (this.parts[channel - 1]!.mute || this.instrumentChannels.has(channel)) return undefined
    return this.routes[channel - 1]!.to
  }
  // Solo a bus to keep all its upstream inputs. Solo a sender to pass only
  // the selected voices through each downstream bus, including its devices.
  private soloPath() {
    if (!this.parts.some(p => p.solo)) return undefined
    const path = new Set<number>()
    for (const n of channelNumbers) {
      if (!this.parts[n - 1]!.solo) continue
      let ch: number | undefined = n
      while (ch && !path.has(ch) && !this.parts[ch - 1]!.mute) {
        path.add(ch)
        ch = this.sendTo(ch)
      }
    }
    return path
  }
  private merged(n: number, plan: EventPlan) {
    const saved = plan.inputs.get(n)
    if (saved) return saved
    const through = !this.parts[n - 1]!.solo && plan.soloPath?.has(n) ? plan.soloPath : undefined
    // The same Post FX connection can be selected from either end. Keep
    // the monitored lane's transpose and effects, even during sender solo.
    const feed = this.routes[n - 1]!.feed
    const monitored =
      feed?.onStrip && feed.stage === 'channel' && this.monitoring(n) ? feed.source : undefined
    const input = this.outputs.flatMap((t, i) => {
      if (through && !(i + 1 === n && monitored && through.has(monitored) && this.sendTo(monitored) === n))
        return []
      const route = this.routes[i]!
      // A mixer input belongs to the receiving strip even when its local PX
      // pattern is assigned elsewhere. Preserve old PX-level subscriptions.
      const primary = route.feed?.onStrip && this.monitoring(i + 1) ? i + 1 : t.channel
      return primary === n || this.layers[i]!.includes(n) ? this.lane(i + 1, plan).post : []
    })
    for (const source of channelNumbers) {
      if (source === monitored || this.sendTo(source) !== n || (through && !through.has(source))) continue
      const notes = this.processed(source, plan).notes
      input.push(...this.copies(notes, this.sendSlots[source - 1]!, sendBase, source - 1, plan))
    }
    plan.inputs.set(n, input)
    return input
  }
  private scoreInput(n: number, input: Voiced[]): Score {
    const tick = 15 / this.tempo
    const notes = input.map(({ start, end, note, velocity, voice }) => ({
      at: start / tick,
      length: (end - start) / tick,
      note,
      velocity,
      [origin]: voice,
    }))
    return { notes, length: this.length, tempo: this.tempo, channel: n, controls: [] }
  }
  private processed(n: number, plan: EventPlan) {
    const saved = plan.outputs.get(n)
    if (saved) return saved
    const index = address(n)
    const chain = this.chains[index]!
    const input = this.merged(n, plan)
    const notes: Voiced[] = []
    let score: Score | undefined
    if (chain.order.some(id => !isBasic(id) && !chain.bypassed.includes(id))) {
      score = processChain(chain, this.scoreInput(n, input))
      const tick = 15 / this.tempo
      const assigned = new Set<number>()
      score.notes.forEach((hit: OwnedHit) => {
        // A passthrough keeps its source owner, even when another contributor
        // disappears. A generated note or extra child gets its own paired ID.
        const parent = hit[origin]
        const voice =
          parent !== undefined && !assigned.has(parent)
            ? parent
            : voiceAddress(assigned, channelNumbers.length + index, hit.at, hit.note)
        assigned.add(voice)
        const start = hit.at * tick,
          end = Math.min(this.seconds, (hit.at + hit.length) * tick)
        if (end > start) notes.push({ start, end, note: hit.note, velocity: hit.velocity, voice })
      })
    } else {
      // Keep the legacy per-hit path in seconds to retain exact retrigger ties.
      const process = midiProcessor(chain, this.seconds)
      for (const hit of input) {
        const out = process(hit)
        if (out) notes.push({ ...out, voice: hit.voice })
      }
    }
    const result = { notes, score }
    plan.outputs.set(n, result)
    return result
  }
  private eventPlan: EventPlan | undefined
  private plan() {
    if (this.eventPlan?.revision !== this.performanceVersion) {
      this.eventPlan = {
        revision: this.performanceVersion,
        soloPath: this.soloPath(),
        tracks: new Map(),
        inputs: new Map(),
        outputs: new Map(),
        dropped: new Map(),
      }
    }
    return this.eventPlan
  }
  channelAudible(n: number) {
    const part = this.parts[address(n)]!
    return !part.mute && (this.plan().soloPath?.has(n) ?? true)
  }
  private readTap(source: number, stage: TapStage, plan: EventPlan): Voiced[] {
    if (stage === 'channel-pre') return this.merged(source, plan)
    // A listener can pull Post FX before the source's solo output switch.
    if (stage === 'channel')
      return this.parts[address(source)]!.mute ? [] : this.processed(source, plan).notes
    if (stage !== 'pre' && stage !== 'post') throw RangeError('Unknown MIDI tap')
    return this.lane(source, plan)[stage]
  }
  tap(source: number, stage: TapStage): TapNote[] {
    if (stage === 'channel' && !this.channelAudible(source)) return []
    return this.readTap(source, stage, this.plan())
      .map(({ start, end, note, velocity }) => ({ start, end, note, velocity }))
      .sort((a, b) => a.start - b.start)
  }
  droppedNotes(track: number) {
    const plan = this.plan()
    this.lane(track, plan)
    return plan.dropped.get(track) ?? 0
  }
  score(n: number, before?: string): Score {
    const i = address(n),
      plan = this.plan()
    const score = before === undefined ? this.processed(n, plan).score : undefined
    return structuredClone(
      score ?? processChain(this.chains[i]!, this.scoreInput(n, this.merged(n, plan)), before),
    )
  }
  /** Encode only at the wire boundary. Shared sources, local receivers and
   * taps all observe the same realization until the performance changes. */
  messages(stage: 'input' | 'output' = 'output') {
    const events: MidiEvent[] = []
    const tick = 15 / this.tempo
    const plan = this.plan()
    for (const n of channelNumbers) {
      if (stage === 'output' && !this.channelAudible(n)) continue
      const channel = n - 1
      const part = this.channel(n)
      const status = 0xb0 | channel
      events.push({ seconds: 0, bytes: [0xc0 | channel, part.program] })
      for (const key of midiFields) {
        const cc = midiDials[key][1]
        if (cc !== null) events.push({ seconds: 0, bytes: [status, cc, part[key]] })
      }
      const output = stage === 'output' ? this.processed(n, plan) : undefined
      for (const { start, end, note, velocity, voice: sourceVoice } of output?.notes ??
        this.merged(n, plan)) {
        // A layer must release independently of its primary destination.
        const voice = sourceVoice * channelNumbers.length + channel
        events.push(
          { seconds: start, voice, bytes: [0x90 | channel, note, velocity] },
          { seconds: end, voice, bytes: [0x80 | channel, note, 0] },
        )
      }
      if (output?.score) {
        expression(output.score.notes, channel, tick, events)
        for (const c of output.score.controls)
          events.push({ seconds: c.at * tick, automation: true, bytes: [status, c.cc, c.value] })
      }
    }
    const rank = (e: MidiEvent) => (e.voice === undefined ? 0 : e.bytes[0] >> 4 === 8 ? 1 : 2)
    return events.sort((a, b) => a.seconds - b.seconds || rank(a) - rank(b))
  }
}
