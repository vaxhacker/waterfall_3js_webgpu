import {
  latestTurn,
  mostCurve,
  rollInput,
  RoutingCycle,
  validateRouting,
  type TrackRouting,
  type TapStage,
  type TapNote,
  type MidiTake,
} from '@waterfallmusic/sdk/routing'
export type { MidiFeed, MidiTake, TrackRouting, TapStage, TapNote } from '@waterfallmusic/sdk/routing'
import { channelNumbers, songEnd, stripControllers, type Control } from '@waterfallmusic/sdk/devices/types'
import { assignMaq, defaultMaq, readMaq, type Maq16, maqMidi, maqRack } from '@waterfallmusic/sdk/maq16'
import type { Score, Hit } from '@waterfallmusic/sdk/devices/types'
import {
  chainDevice,
  defaultsFor,
  editPatch,
  needsStrikes,
  readStrikes,
  type LapScore,
} from '@waterfallmusic/sdk/devices/bank'
import {
  aroundBars,
  chainCycles,
  chainInputs,
  chainWraps,
  basicModel,
  onBarLine,
  onSong,
  processChain,
} from '@waterfallmusic/sdk/midi-effects'
import {
  checkedGenerator,
  generate,
  generators,
  generateForTrack,
  generatorInput,
  phraseLength,
  playingIds,
  type GeneratorStage,
  type GeneratorState,
} from '@waterfallmusic/sdk/generators/bank'
import type { Hit as GeneratorHit } from '@waterfallmusic/sdk/generators/types'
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
import { checkedKey, type SongKey } from '@waterfallmusic/sdk/scales'
import {
  countBeats,
  impliedSignature,
  type BeatUnit,
  type TimeSignature,
} from '@waterfallmusic/sdk/time-signature'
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
  /** Optional step fields. Keep the original three-field cells in simple songs. */
  bar?: number
  shift?: number
  time?: number
  delayMs?: number
  /** Signed PX19Lite duration offset, in the same units as the Time control. */
  durationOffset?: number
  /** Omitted until a key-up velocity is assigned. */
  releaseVelocity?: number
}
export interface NotePattern {
  /** Middle C is neutral. Stored MIDI notes double as offsets around 60. */
  baseNote: number
  /** Zero follows the step gate. A nonzero base duration is absolute. */
  durationMs: number
  steps: Step[]
}
export const liteClocks = [12, 16, 24, 32] as const
export const liteInputs = ['Off', 'Pattern', 'Transpose'] as const
export interface LiteSettings {
  clock: (typeof liteClocks)[number]
  length: number
  input: (typeof liteInputs)[number]
  mono: boolean
  base: number
  time: number
}
const liteDefaults: LiteSettings = {
  clock: 16,
  length: 16,
  input: 'Off',
  mono: false,
  base: 60,
  time: 10,
}
export interface PatternBank {
  /** Older scores use the original 24-cell editor when this is absent. */
  lite?: LiteSettings
  playing: number
  delayMs: number
  baseNote: number
  durationMs: number
  other: (NotePattern & { slot: number })[]
}
export interface MidiTrack {
  channel: number
  transpose: number
  velocityScale: number
  mute: boolean
  solo: boolean
}
/** Optional local pad metadata never changes the note bytes or grants access to a port. */
export type LocalVoice = Pick<GeneratorHit, 'padOverride' | 'kitOverride'>
export interface SequenceScore extends Score {
  notes: readonly (Hit & LocalVoice)[]
}
type Gesture = Pick<Hit, 'bend' | 'pressure' | 'timbre' | 'curves' | 'channelSlide' | 'releaseVelocity'>
/** Copy only performance fields across the channel boundary, never a processor's
 * lane, private voice ID or pattern state. */
function gestureOf(hit: Hit): Gesture | undefined {
  const { bend, pressure, timbre, curves, channelSlide, releaseVelocity } = hit
  if (
    bend === undefined &&
    pressure === undefined &&
    timbre === undefined &&
    !curves &&
    releaseVelocity === undefined
  )
    return
  return {
    ...(bend !== undefined && { bend }),
    ...(pressure !== undefined && { pressure }),
    ...(timbre !== undefined && { timbre }),
    ...(curves && { curves }),
    ...(channelSlide && { channelSlide }),
    ...(releaseVelocity !== undefined && { releaseVelocity }),
  }
}
// The roll keeps note gestures. Controller ownership stays on the source channel.
function rollGesture(gesture?: Gesture) {
  if (!gesture) return
  const { channelSlide: _, ...own } = gesture
  return own
}
export interface MidiEvent extends LocalVoice {
  /** Local receivers can read the whole gesture without decoding the channel wheel. */
  gesture?: Gesture
  seconds: number
  bytes: [number, number] | [number, number, number]
  /** Match the release to the right voice even when two tracks hit the same key. */
  voice?: number
  /** Repeat timed controller events on every lap, unlike channel setup. */
  automation?: boolean
  /** For a note from before the first of the chosen bars, which goes on at their
   * start: the seconds that it has sounded by then. */
  age?: number
}
type MidiStage = 'input' | 'output'
/** A single realization of a lap. The wire, channel slices and attack times
 * share the same ordering, including simultaneous retriggers and unisons. */
interface MidiSchedule {
  readonly events: readonly MidiEvent[]
  readonly attacks: readonly number[]
  channel(n: number): readonly MidiEvent[]
}

function indexMessages(events: MidiEvent[]): MidiSchedule {
  const parts = channelNumbers.map((): MidiEvent[] => [])
  const attacks: number[] = []
  for (const event of events) {
    const { bytes, gesture } = event
    parts[bytes[0] & 15]!.push(event)
    if (bytes[0] >> 4 === 9) attacks.push(event.seconds)
    if (gesture?.curves) {
      for (const curve of Object.values(gesture.curves)) Object.freeze(curve)
      Object.freeze(gesture.curves)
    }
    if (gesture) Object.freeze(gesture)
    Object.freeze(bytes)
    Object.freeze(event)
  }
  for (const part of parts) Object.freeze(part)
  return scheduleFor(events, attacks, parts)
}

function scheduleFor(
  events: MidiEvent[],
  attacks: readonly number[],
  parts: readonly (readonly MidiEvent[])[],
) {
  return Object.freeze({
    events: Object.freeze(events),
    attacks: Object.freeze(attacks),
    channel: (n: number) => parts[address(n)]!,
  })
}

// CC7 and CC10 are zero-time setup packets. Keep the exact interleaving
// with timed automation, unisons and releases, including on a delayed lap.
// An outgoing player can still hold the entire old schedule during handover.
function remix(previous: MidiSchedule, sequence: StepSequence): MidiSchedule {
  let events: MidiEvent[] | undefined
  const parts = channelNumbers.map(n => previous.channel(n))
  const edited = new Map<number, MidiEvent[]>()
  for (let i = 0; i < previous.events.length; i++) {
    const event = previous.events[i]!
    if (event.seconds > 0) break
    const [status, cc, value] = event.bytes
    if (event.automation || status >> 4 !== 11 || (cc !== 7 && cc !== 10)) continue
    const index = status & 15
    const next = sequence.channel(index + 1)[cc === 7 ? 'volume' : 'pan']
    if (value === next) continue
    const bytes: MidiEvent['bytes'] = [status, cc, next]
    Object.freeze(bytes)
    const part = edited.get(index) ?? parts[index]!.slice()
    const packet = Object.freeze({ ...event, bytes })
    events ??= previous.events.slice()
    events[i] = packet
    part[part.indexOf(event)] = packet
    edited.set(index, part)
  }
  if (!events) return previous
  for (const [index, part] of edited) parts[index] = Object.freeze(part)
  return scheduleFor(events, previous.attacks, parts)
}

/** MIDI 1 channel expression follows the latest attacking note. When it
 * ends, resume the previous held note and release to neutral at rest.
 * The pitch wheel assumes the common two-semitone receiver range. */
export function expression(
  { notes, bars = 1 }: Pick<Score, 'notes' | 'bars'>,
  channel: number,
  tick: number,
  events: MidiEvent[],
) {
  const seven = (v: number) => Math.max(0, Math.min(127, Math.round(v)))
  for (const axis of ['bend', 'pressure', 'timbre'] as const) {
    const touched = notes.filter(
      h => !(axis === 'timbre' && h.channelSlide) && (h[axis] !== undefined || h.curves?.[axis]?.length),
    )
    if (!touched.length) continue
    const times = new Set<number>()
    // Bound dense chords and do not emit duplicate controller values.
    const budget = Math.max(1, Math.floor((512 * bars) / touched.length))
    for (const h of touched) {
      times.add(h.at)
      times.add(h.at + h.length)
      // Curves include both ends of the gate. Keep the interior knots on
      // their own clock, subdividing long ramps within the same wire budget.
      const seconds = h.length * tick
      const limit = Math.min(budget, Math.ceil(seconds * 400)) - 1
      const spans = Math.min(limit, (h.curves?.[axis]?.length ?? 1) - 1)
      if (spans < 1) continue
      const steps = spans * Math.max(1, Math.floor(Math.min(limit, seconds * 60) / spans))
      for (let i = 1; i < steps; i++) times.add(h.at + (h.length * i) / steps)
      // Key-up belongs to the next voice or to neutral. Sample the tail
      // just before release, still inside the final interval.
      times.add(h.at + h.length - Math.min(1 / 120, h.length / (2 * steps)))
    }
    // In attack order the last held note wins. Advance once per note and
    // uncover the previous voice on release, including simultaneous attacks.
    // SDK callers can also supply a list in a different priority order.
    const ordered = touched.every((h, i) => !i || touched[i - 1]!.at <= h.at)
    const active: typeof touched = []
    let cursor = 0
    const sounding = (at: number) => {
      if (!ordered) return touched.findLast(h => h.at <= at && at < h.at + h.length)
      while (cursor < touched.length && touched[cursor]!.at <= at) active.push(touched[cursor++]!)
      while (active.length) {
        const h = active.at(-1)!
        if (at < h.at + h.length) return h
        active.pop()
      }
    }
    let previous: number | undefined
    for (const at of [...times].sort((a, b) => a - b)) {
      const hit = sounding(at)
      const curve = hit?.curves?.[axis]
      let v = hit?.[axis] ?? (axis === 'timbre' ? 64 : 0)
      if (hit && curve?.length) {
        const pos = Math.min(curve.length - 1, ((at - hit.at) * (curve.length - 1)) / hit.length)
        const index = Math.floor(pos)
        const start = curve[index]!
        v = start + (curve[Math.ceil(pos)]! - start) * (pos - index)
      }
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

export { channelNumbers }
export const midiFields = Object.keys(midiDials) as MidiDial[]
const voiceCount = 24
export const patternSlots = [0, ...channelNumbers]
const silent: NotePattern = {
  baseNote: 60,
  durationMs: 0,
  steps: Array.from({ length: voiceCount }, () => ({ note: 60, velocity: 0, gate: 85 })),
}

/** The notes of a piano roll. Times are straight sixteenths, without swing. */
export interface WrittenNotes {
  /** Where they start over. */
  readonly length: number
  readonly notes: readonly Readonly<MidiTake['notes'][number]>[]
}
/** One copy serves every reader, so nobody may change it. */
const frozen = (length: number, notes: WrittenNotes['notes']): WrittenNotes =>
  Object.freeze({
    length,
    notes: Object.freeze(
      notes.map(hit => {
        if (!hit.curves) return Object.freeze({ ...hit })
        const curves = structuredClone(hit.curves)
        for (const line of Object.values(curves)) Object.freeze(line)
        return Object.freeze({ ...hit, curves: Object.freeze(curves) })
      }),
    ),
  })

// An older song can contain a printed copy of the upstream part. Only those
// takes replace it. Inserting or editing a positioned roll never prints input.
const replaces = (take?: MidiTake) => !!take?.active && !take.position
const sounding = (take?: MidiTake) =>
  !!take?.active && (!take.position || (!take.position.bypass && take.notes.length > 0))

/** A song has at most 16 bars. In shorter ones the end of a long roll would
 * never play, so the edit is refused as a whole and no note is cut. */
function checkRolls(routes: readonly TrackRouting[], bar: number) {
  if (routes.some(({ take }) => take?.active && take.length > 16 * bar))
    throw RangeError('Choose a bar long enough to play every drawn note in 16 bars.')
}

// Keep one disjoint ID range per route type. Up to 16 bars can play in
// a PX cycle. Receivers reserve the same 512 notes per bar as the devices.
const takeBase = 16 * 1024
const routeSize = 16 * 512
const feedBase = takeBase + 512 * channelNumbers.length
const sendBase = feedBase + routeSize * channelNumbers.length
const generatedBase = sendBase + routeSize * channelNumbers.length

// A list index changes when a neighbouring step is edited. Give generated
// voices their own track/time/pitch address, including separate unisons.
// Reserve 2^18 ticks per source or device lane. A 16-bar cycle at
// 24 steps and 480 ticks per step uses 184320 ticks.
function voiceAddress(used: Set<number>, lane: number, at: number, pitch: number) {
  let id = generatedBase + (lane * 262144 + Math.round(at * 480)) * 128 + pitch
  while (used.has(id)) id += 2 ** 32
  used.add(id)
  return id
}
const origin = Symbol('lane voice')
const printed = Symbol('roll source')
type OwnedHit = Hit & LocalVoice & { [origin]?: number; [printed]?: string }
type Voiced = TapNote & LocalVoice & { voice: number; gesture?: Gesture; [printed]?: string }
/** End a note where the file ends. What bends it keeps its pace, so the rest of that goes too. */
function cutHit<T extends Hit>(hit: T, end: number): T {
  if (hit.at + hit.length <= end) return hit
  const length = end - hit.at
  return { ...hit, length, ...cutCurves(hit, length / hit.length) }
}

/** How far a cut may move a point of a curve: a cent of a bend, half a step of a controller. */
const cutMiss = { bend: 0.01, pressure: 0.5, timbre: 0.5 }

/** A line up to `end`, which counts in its own points. The points of a line are evenly
 * spaced, so most ends move them, and a peak between two new ones is lost. Take the
 * fewest that pass every old one within `close`, or the best that `most` allows. */
function cutLine(line: readonly number[], end: number, close: number, most: number) {
  const value = (i: number, spans: number) => {
    const x = i >= spans ? end : (i * end) / spans
    const j = Math.floor(x)
    return line[j]! + (line[Math.ceil(x)]! - line[j]!) * (x - j)
  }
  let best = Math.ceil(end)
  let least = Infinity
  for (let spans = best; least > close && (least === Infinity || spans < most); spans++) {
    let miss = 0
    for (let j = 1; j < end && miss < least; j++) {
      const x = (j * spans) / end
      const i = Math.floor(x)
      const from = value(i, spans)
      miss = Math.max(miss, Math.abs(from + (value(i + 1, spans) - from) * (x - i) - line[j]!))
    }
    if (miss < least) {
      least = miss
      best = spans
    }
  }
  return Array.from({ length: best + 1 }, (_, i) => value(i, best))
}

/** What is left of the curves after a share of the note, at the pace they had. Keeping their
 * shape can take more points than before, up to `room` of them for all three. */
export function cutCurves(hit: Gesture, share: number, room = Infinity): Gesture {
  if (!hit.curves || share >= 1) return {}
  const curves: NonNullable<Hit['curves']> = {}
  for (const axis of ['bend', 'pressure', 'timbre'] as const) {
    const line = hit.curves[axis]
    if (!line?.length) continue
    const end = (line.length - 1) * Math.max(0, share)
    const cut = cutLine(line, end, cutMiss[axis], Math.min(mostCurve, line.length + room))
    room -= cut.length - line.length
    curves[axis] = cut
  }
  return { curves }
}

function cutVoice<T extends TapNote & { gesture?: Gesture }>(hit: T, end: number): T {
  if (hit.end <= end) return hit
  if (!hit.gesture?.curves) return { ...hit, end }
  const share = (end - hit.start) / (hit.end - hit.start)
  return { ...hit, end, gesture: { ...hit.gesture, ...cutCurves(hit.gesture, share) } }
}
type DrivenRow = { input: GeneratorHit[]; notes: GeneratorHit[] }
interface Lane {
  pre: Voiced[]
  post: Voiced[]
  controls?: readonly Control[]
}
function localVoice({ padOverride, kitOverride }: LocalVoice): LocalVoice | undefined {
  if (padOverride === undefined && kitOverride === undefined) return
  const out: LocalVoice = {}
  if (padOverride !== undefined) out.padOverride = integer(padOverride, 0, 15)
  if (kitOverride !== undefined) out.kitOverride = integer(kitOverride, 1, Number.MAX_SAFE_INTEGER)
  return out
}
/** A change to check before it is made: another pattern on a track, or other routes. */
interface CycleEdit {
  source?: { lane: number; state: GeneratorState }
  track?: number
  pattern?: NotePattern
  routes?: readonly TrackRouting[]
}
interface EventPlan {
  revision: number
  lap: number
  schedules: Map<number, Partial<Record<MidiStage, { version: number; schedule: MidiSchedule }>>>
  soloPath: Set<number> | undefined
  soloTracks?: Set<number>
  tracks: Map<number, Lane>
  /** Boundaries crossed by a held Trillionaire gate, before effects. */
  tiedBars: Map<number, Set<number>>
  layers: Map<number, Lane & { inputs?: Record<string, readonly Hit[]> }>
  patterns: Map<string, readonly Hit[]>
  channelInputs: Map<number, Voiced[]>
  inputs: Map<number, Voiced[]>
  controllers: Map<number, readonly Control[]>
  outputs: Map<number, { notes: Voiced[]; score: Score | undefined }>
  dropped: Map<number, number>
  /** What each track plays as written, for the piano roll. */
  written: Map<number, WrittenNotes>
}

/** The input of a wrapping transform can itself change on a later lap.
 * Store one run of equal notes, from its first lap up to (but excluding)
 * its replacement. A delayed attack moves both boundaries by its age. */
class InputLaps {
  private runs = new Map<string, { from: number; to: number; notes: readonly Hit[] }[]>()
  constructor(private changes: Set<number>) {}
  read(channel: number, lap: number, writing: boolean): NonNullable<LapScore[typeof readStrikes]> {
    return (id, notes) => {
      const key = `${channel}/${id}`
      const runs = this.runs.get(key) ?? []
      const last = runs.at(-1)
      if (writing && (!last || JSON.stringify(last.notes) !== JSON.stringify(notes))) {
        if (last) last.to = lap
        runs.push({ from: lap, to: Infinity, notes })
        this.runs.set(key, runs)
      }
      return runs
        .filter(run => run.from <= lap)
        .map(({ from, to, notes }) => ({
          notes,
          includes: (age: number) => {
            if (writing && age > 0) {
              if (from + age > lap) this.changes.add(from + age)
              if (to !== Infinity && to + age > lap) this.changes.add(to + age)
            }
            return from + age <= lap && lap < to + age
          },
        }))
    }
  }
}

/** Devices work in sixteenths, so a full note can end a rounding error after the
 * attack that repeats it, and a receiver would then silence that attack. Release
 * on the first attack of the same instant. Attacks keep their exact times. */
function releases(notes: readonly Voiced[]) {
  const instant = 1e-9
  const attacks = new Map<number, number[]>()
  for (const { note, start } of notes) {
    const row = attacks.get(note)
    if (row) row.push(start)
    else attacks.set(note, [start])
  }
  for (const row of attacks.values()) row.sort((a, b) => a - b)
  return ({ note, start, end }: Voiced) => {
    const row = attacks.get(note)!
    let low = 0
    let high = row.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (row[middle]! > end - instant) high = middle
      else low = middle + 1
    }
    const next = row[low]
    return next !== undefined && next > start && next < end ? next : end
  }
}

function integer(n: number, lo: number, hi: number) {
  if (!Number.isInteger(n) || n < lo || n > hi)
    throw RangeError('Expected an integer from ' + lo + ' to ' + hi)
  return n
}
/** Keys still down at a bar line can start the next bar's chord or transpose. */
const carriesInput = (id: string) => !!generators[id]!.keys || id === 'zillion'
/** On Track keys or Track steps a generator takes its notes from the roll or the MIDI input. */
const readsRoll = ({ active, patches }: GeneratorState) =>
  !!active && !!patches[active]?.stepSource && (carriesInput(active) || active === 'spinrack')
const address = (n: number) => integer(n, 1, channelNumbers.length) - 1
function merge<T extends object>(current: T, patch: Partial<T>) {
  for (const key of Object.keys(patch))
    if (!Object.hasOwn(current, key)) throw RangeError('Unknown field ' + key)
  return { ...current, ...patch }
}
function editCell(cell: Step, patch: Partial<Step>, lite = false): Step {
  const next = merge<Required<Step>>(
    { releaseVelocity: -1, bar: 1, shift: 0, time: 1, delayMs: 0, durationOffset: 0, ...cell },
    patch,
  )
  const result: Step = {
    note: integer(next.note, lite ? -4 : 0, lite ? 124 : 127),
    velocity: integer(next.velocity, 0, 127),
    gate: integer(next.gate, 1, 100),
  }
  if (integer(next.releaseVelocity, -1, 127) >= 0) result.releaseVelocity = next.releaseVelocity
  if (integer(next.bar, 1, lite ? 64 : 16) !== 1) result.bar = next.bar
  if (integer(next.shift, 0, lite ? 64 : 16)) result.shift = next.shift
  if (integer(next.time, 1, 31) !== 1) result.time = next.time
  if (integer(next.durationOffset, lite ? -99 : 0, lite ? 99 : 0)) result.durationOffset = next.durationOffset
  if (integer(next.delayMs, 0, lite ? 255 : 499)) result.delayMs = next.delayMs
  return result
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a
}

export const sourceKey = (lane: number, id: string) => '@' + lane + ':' + id
export const processesMidi = (id: string) => !!basicModel(id) || !!chainDevice(id)?.process

// New sources at the same processor position follow all explicitly ranked ones.
const sourceOrder = (a: GeneratorStage, b: GeneratorStage) =>
  a.after - b.after || (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER)

function turnSources(state: GeneratorState, tick?: number) {
  let next = state
  for (const id of playingIds(state)) {
    const patch = state.patches[id]!
    const spec = generators[id]!
    const delta = tick === undefined ? spec.turn?.(patch) : spec.advance?.(patch, tick)
    if (delta) next = { ...next, patches: { ...next.patches, [id]: { ...patch, ...delta } } }
  }
  return next
}

export class StepSequence extends EventTarget {
  protected modulation = defaultMaq()
  get maq16() {
    return structuredClone(this.modulation)
  }
  /** Release live assignments in the same edit as the removed device.
   * Saved memories remain available for an explicit recall. */
  protected releaseMaq(matches: (target: string) => boolean) {
    const { rows } = this.modulation
    if (!rows.some(row => row.target && matches(row.target))) return false
    this.modulation = {
      ...this.modulation,
      rows: rows.map(row => (row.target && matches(row.target) ? assignMaq(row, '') : row)),
    }
    return true
  }
  setMaq16(pattern: Maq16) {
    const next = readMaq(pattern)
    if (JSON.stringify(next) === JSON.stringify(this.modulation)) return
    this.modulation = next
    this.changed()
  }
  /** Use the same straight sixteenths for playback, display and export. */
  maqTick(seconds: number) {
    const span = this.length * (this.selection?.cycle ?? this.bars)
    const tick = this.unswung((seconds * this.tempo) / 15)
    return (tick + 1e-9) % span
  }
  rackModulation(rack: Parameters<typeof maqRack>[0], tick: number) {
    if (!this.modulation.enabled) return {}
    return maqRack(rack, this.modulation, this.maqTick(this.exportTime(0, this.stepTime(tick))))
  }
  private midiModulation(n: number) {
    if (
      !this.modulation.enabled ||
      !this.modulation.rows.some(r => !r.muted && r.target.startsWith('midi/' + n + '/'))
    )
      return
    return (id: string, seconds: number) => maqMidi(this.modulation, n, id, this.maqTick(seconds))
  }
  // Mixer focus is UI state. Switching channels must not invalidate the MIDI
  // queue, restart a voice, rewrite a saved route or dirty a song.
  // A host can allocate a strip on the first edit from a sequencer or an SDK client.
  // Merely reading a slot (including a meter or preview) never creates a track.
  protected useTrack(_n: number) {}
  /** Whether the host shows this channel as a track. On its own, a sequence has all of them. */
  hasTrack(_n: number) {
    return true
  }
  private focus = 1
  get selectedChannel() {
    return this.focus
  }
  selectChannel(channel: number) {
    address(channel)
    if (channel === this.focus) return
    this.focus = channel
    this.dispatchEvent(new Event('channel-select'))
  }
  // SDK hosts can explicitly reroute a source. Never write to a different
  // channel just because its array index matches.
  get editorSource() {
    return this.sourceOn(this.selectedChannel)
  }
  /** The pattern source an editor pinned to this channel opens. */
  sourceOn(n: number) {
    address(n)
    return this.rollTrack(n)
  }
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
    if (label) this.useTrack(n)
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
  private readonly generatorHolds = new Map<number, Set<Record<string, number>>>()
  private playingGenerator(track: number, state: GeneratorState): GeneratorState {
    const pressed = this.generatorHolds.get(track)
    if (!pressed?.size) return state
    const id = playingIds(state).find(id => generators[id]!.holds?.length)
    if (!id) return state
    const patch = Object.assign({}, state.patches[id], ...pressed)
    return { ...state, patches: { ...state.patches, [id]: patch } }
  }
  generator(track: number, live = false) {
    const state = this.sources[address(track)]!
    return structuredClone(live ? this.playingGenerator(track, state) : state)
  }
  /** Whether this track has PX automation. */
  protected automated(_track: number) {
    return false
  }
  /** Whether PX has anything to play: cells in any slot, or automation. */
  usesPx(track: number) {
    const slots = this.lite(track) ? patternSlots.slice(0, 16) : patternSlots
    return this.automated(track) || slots.some(slot => this.occupied(track, slot))
  }
  /** The sources of a track in the order they play. One generator can share the
   * track with its steps without a stored order. A blank lane by itself is never
   * a source: PX shows once it was added or has steps. */
  sourceStages(track: number, state = this.sources[address(track)]!): GeneratorStage[] {
    const { stages, active, layer, patches, px } = state
    if (stages) return this.ranked(track, structuredClone(stages))
    const replaced = !!active && !layer && !patches[active]?.stepSource
    const list: GeneratorStage[] = []
    if (px || layer || this.usesPx(track)) list.push({ id: 'px', after: 0, rank: 0, bypass: replaced })
    if (active) list.push({ id: active, after: 0, layer: !!layer || replaced })
    return this.ranked(track, list)
  }
  // Unranked sources used to sort last. Leave a slot for them just before
  // the first appended roll across the whole strip, without rewriting any
  // other lane when a roll is installed or removed.
  private ranked(track: number, stages: GeneratorStage[]) {
    if (!stages.some(stage => stage.rank === undefined)) return stages
    const rank = this.firstRollRank(this.primary(track))
    if (rank === undefined) return stages
    return stages.map(stage => (stage.rank === undefined ? { ...stage, rank: Math.max(0, rank - 1) } : stage))
  }
  firstRollRank(channel: number) {
    let first: number | undefined
    for (const lane of channelNumbers) {
      if (this.primary(lane) !== channel) continue
      const rank = this.rollStage(lane)?.rank
      if (rank !== undefined && (first === undefined || rank < first)) first = rank
    }
    return first
  }
  /** Whether notes from elsewhere reach the channel of this track. */
  private reached(track: number) {
    const channel = this.primary(track)
    return (
      !!this.routes[track - 1]!.feed ||
      channelNumbers.some(
        // An instrument turns its strip into audio and only parks the MIDI destination.
        n =>
          n !== track &&
          (this.playsInto(n, channel) ||
            (this.routes[n - 1]!.to === channel && !this.instrumentChannels.has(n))),
      )
    )
  }
  /** A generator without a stored order meets notes from elsewhere just as it
   * would in one. Else its first move or power switch would change the music. */
  private playingSource(i: number): GeneratorState {
    const state = this.sources[i]!
    // An implicit generator ahead of a roll keeps its original voices. Only
    // move it into the processing chain if it needs to hear an earlier source.
    if (!state.active || (!this.reached(i + 1) && !this.rollBefore(i + 1, state.active))) return state
    return { active: null, patches: state.patches, stages: this.sourceStages(i + 1, state) }
  }
  /** The generators whose phrases are in the piano roll already. */
  printedSources(track: number): readonly string[] {
    const i = address(track)
    const { take } = this.routes[i]!
    if (!take || !replaces(take)) return []
    const { active, patches } = this.sources[i]!
    const own = active && !patches[active]?.stepSource ? [active] : []
    return [...new Set([...(take.captured ?? []), ...own])]
  }
  /** What a source row shows, without cloning generator patches or step cells. */
  sourceSummary(track: number, through = voiceCount) {
    const i = address(track)
    const state = this.sources[i]!
    const { active, layer, patches } = state
    const { take, feed } = this.routes[i]!
    const monitored = (feed || this.overlays(track)) && !replaces(take) && active
    const pattern = this.row(track, this.playingSlot(track))
    const limit = this.lite(track)?.length ?? through
    const written = pattern !== silent && pattern.steps.some((step, i) => i < limit && step.velocity)
    return {
      active,
      layer,
      written,
      steps: this.pxEnabled(track),
      /** A monitored generator has its own position even before its first switch or move. */
      placed: state.stages || monitored ? playingIds(state) : undefined,
      mixed: !!active && this.overlays(track) && !!this.playingSource(i).active,
      /** Like runGenerator, count a captured Note Water Motel pulse as part of the roll. */
      drawn: take?.active
        ? (take.captured?.filter(id => !patches[id]?.stepSource || id === 'notemotel') ?? [])
        : [],
    }
  }
  /** Presses belong to this track, not to the program, history or saved pattern. */
  holdGenerator(track: number, id: string, edit: Record<string, number>) {
    const state = this.sources[address(track)]!
    if (!playingIds(state).includes(id)) return () => {}
    const holds = generators[id]!.holds
    const values = Object.entries(edit)
    if (!values.length || values.some(([key, value]) => !holds?.includes(key) || value !== 1))
      throw RangeError('Invalid generator hold')
    const pressed = this.generatorHolds.get(track) ?? new Set<Record<string, number>>()
    const press = Object.fromEntries(values)
    pressed.add(press)
    this.generatorHolds.set(track, pressed)
    // Wrapped echoes cache the strikes before the effect, including generator mutes.
    if (this.delayed?.inputs) this.delayed = undefined
    this.holds++
    this.dispatchEvent(new Event('change'))
    return () => {
      if (this.generatorHolds.get(track) !== pressed || !pressed.delete(press)) return
      if (!pressed.size) this.generatorHolds.delete(track)
      if (this.delayed?.inputs) this.delayed = undefined
      this.holds++
      this.dispatchEvent(new Event('change'))
    }
  }
  /** Maximum gate length from this bar, ending when the PX pattern repeats. */
  generatorSpan(bar: number) {
    const cycle = this.selection?.cycle ?? this.bars
    const bars = this.patternBars
    return Math.min(cycle - (bar % cycle), bars - (bar % bars)) * this.length
  }
  /** Divide a recorded or routed line at the same boundaries as PX. A key
   * held into the next bar is a chord member, never another rotor strike. */
  private drivenBars(
    state: GeneratorState,
    input: GeneratorHit[],
    ordered = false,
    history?: readonly Hit[],
  ) {
    const rows = Array.from({ length: this.bars }, (): GeneratorHit[] => [])
    const size = this.length
    const latch = state.active === 'zillion' ? state.patches.zillion?.stepSource : 0
    const holds = state.active && carriesInput(state.active) && !latch
    for (const hit of input) {
      const first = Math.max(0, Math.floor(hit.at / size + 1e-9))
      for (let bar = first; bar < rows.length; bar++) {
        const offset = hit.at - bar * size
        const at = bar === first && offset > -1e-7 ? Math.max(0, offset) : offset
        if (at + hit.length <= 0) break
        rows[bar]!.push({ ...hit, at })
        if (!holds) break
      }
    }
    // Transpose remembers the last strike. Track scale remembers its first
    // eight pitches. Both reset at the start of a new song pass.
    if (latch) {
      // A short note that ended before a selected range can still set the
      // root or a scale degree. Recover the input at this stage, after all
      // preceding processors, without reading future notes into the latch.
      const start = this.sourceBar(0) * size
      const prior =
        history?.filter(hit => hit.at < start).sort((a, b) => a.at - b.at || a.note - b.note) ?? []
      let memory: GeneratorHit[] = (latch === 1 ? prior.slice(-1) : prior.slice(0, 8)).map(hit => ({
        ...hit,
        at: this.unswung(hit.at) - start,
      }))
      for (const [bar, row] of rows.entries()) {
        if (this.sourceBar(bar) === 0) memory = []
        row.sort((a, b) => a.at - b.at || a.note - b.note)
        row.unshift(...memory)
        const remembered = latch === 1 ? row.slice(-1) : row.slice(0, 8)
        memory = remembered.map(hit => ({ ...hit, at: hit.at - size }))
      }
    }
    return rows.map((row, bar) => ({
      input: row.sort((a, b) => a.at - b.at),
      notes: row.length
        ? generate(
            state,
            size,
            row,
            this.sourceBar(bar),
            ordered ? songEnd(this.clockOfSong, bar * size) - bar * size : (rows.length - bar) * size,
          )
        : [],
    }))
  }
  /** A generator with an explicit Track mode can read MIDI From or the
   * piano roll. Read upstream of transpose, swing and the generator itself. */
  generatorRoute(track: number, state: GeneratorState, plan?: EventPlan): DrivenRow[] | undefined {
    const i = address(track)
    const { take, feed } = this.routes[i]!
    const id = state.active
    if (id && state.patches[id]?.stepSource && this.playingSource(i).stages?.some(stage => stage.id === id)) {
      const score = this.score(this.primary(track), sourceKey(track, id))
      const input = carriesInput(id) && score.held ? [...score.held, ...score.notes] : score.notes
      if (!input.length && this.emptyPulse(track, id)) return
      const history =
        id === 'zillion' ? this.sustained?.[this.primary(track) - 1]?.inputs[sourceKey(track, id)] : undefined
      return this.stageInput(state, history ? score.notes : input, history)
    }
    if ((id !== 'zillion' && !replaces(take) && !feed) || !readsRoll(state)) return
    // Reading only attacks inside the cut loses the chord held at its start.
    // Choose rows made on the uncut clock, including repeated turns.
    const full = this.sustained?.[i]?.driven
    const rows = full?.[Math.min(this.lap, full.length - 1)]
    if (rows) return Array.from({ length: this.bars }, (_, bar) => rows[this.sourceBar(bar)]!)
    const tick = 15 / this.tempo
    const input = this.prepared(i, plan ?? this.plan(), true, true).map(({ note, velocity, start, end }) => {
      const at = this.unswung(start / tick)
      return { note, velocity, at, length: this.unswung(end / tick) - at }
    })
    return this.drivenBars(state, input)
  }
  // A conditional step can leave the first bar empty. Compare every input
  // bar on edits and share a single realization for free-running sources.
  private generatorBars(track: number, stored: GeneratorState) {
    const state = this.playingGenerator(track, stored)
    const fromTrack = state.active && state.patches[state.active]?.stepSource
    const length = fromTrack || state.active === 'zillion' || phraseLength(state) ? this.bars : 1
    const incoming = this.generatorRoute(track, state)
    if (incoming) return incoming.map(row => row.notes)
    if (
      fromTrack &&
      state.active &&
      !generators[state.active]!.keys &&
      this.selection &&
      this.notePattern(track)
        .steps.slice(0, this.length)
        .some(s => s.velocity)
    ) {
      // Test the PX condition where the step was played, then give it
      // to the generator in the bar where it lands inside the selection.
      const tick = 15 / this.tempo
      const input = this.grid(track, true)
        .filter(hit => hit.late <= this.lap)
        .map(({ start, end, note, step }) => {
          const at = this.unswung(start / tick)
          return { at, note, velocity: step.velocity, length: this.unswung(end / tick) - at }
        })
      return this.drivenBars(state, input).map(row => row.notes)
    }
    return Array.from({ length }, (_, bar) =>
      generateForTrack(
        this,
        track,
        state,
        this.sourceBar(bar),
        this.lap * (this.selection?.cycle ?? this.bars),
      ),
    )
  }
  setGenerator(track: number, state: GeneratorState) {
    const i = address(track),
      before = this.sources[i]!,
      next = checkedGenerator(state)
    if (before.stages || next.stages)
      this.passes = this.cycle(this.span, { source: { lane: track, state: next } })
    this.useTrack(track)
    if (
      before.active !== next.active ||
      (before.stages && playingIds(before).some(id => !playingIds(next).includes(id)))
    )
      this.generatorHolds.delete(track)
    const take = this.routes[i]!.take
    const steps = (state: GeneratorState) => this.sourceStages(track, state).some(s => s.id === 'px')
    // Notes that were drawn before PX came are not its steps. They keep
    // their place in the chain, ahead of the devices that PX comes after.
    if (take && replaces(take) && steps(next) && !steps(before)) {
      const drawn = this.printedSources(track)
      const first = this.sourceStages(track, before)
        .sort(sourceOrder)
        .find(s => drawn.includes(s.id))
      for (const hit of take.notes) hit.source ??= first?.id ?? rollInput
    }
    // A single implicit generator already printed into the roll. Turning
    // it into a movable row must not add a second copy of the part.
    if (take && replaces(take) && (take.captured || (before.active && next.stages))) {
      const captured = new Set(take.captured)
      if (before.active && !before.patches[before.active]?.stepSource) captured.add(before.active)
      const remain = [...captured].filter(id => next.active === id || next.stages?.some(s => s.id === id))
      // Removing a source leaves its editable notes in the main roll.
      for (const hit of take.notes)
        if (hit.source && hit.source !== rollInput && !remain.includes(hit.source)) delete hit.source
      if (remain.length) take.captured = remain
      else delete take.captured
    }
    this.sources[i] = next
    // A preview or face selection cannot invalidate a different playing voice.
    if (
      !before.stages &&
      !next.stages &&
      before.active === next.active &&
      !!before.layer === !!next.layer &&
      JSON.stringify(this.generatorBars(track, before)) === JSON.stringify(this.generatorBars(track, next))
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
  /** Turn to the pages that are queued for this moment. `seconds` counts on over
   * the laps. With `running`, the bars that this cycle has already played keep
   * their page, so that an echo of them does not change its notes. */
  advanceGenerators(seconds: number, running = false) {
    const tick = this.generatorPosition(seconds)
    let advancing = false
    for (const [i, state] of this.sources.entries()) {
      const next = turnSources(state, tick)
      if (next === state) continue
      if (!advancing) {
        this.dispatchEvent(new Event('generator-advance'))
        if (running) this.keepPlayedBars(seconds)
        advancing = true
      }
      this.setGenerator(i + 1, next)
    }
    // An edit in the same turn can already belong to the musician.
    if (advancing) this.dispatchEvent(new Event('generator-advanced'))
  }
  // The sources of bars that were played before a recall, counted from the
  // start of the performance. They matter as long as their cycle can still ring.
  private played: { first: number; bars: GeneratorState[][] } | undefined
  private keepPlayedBars(seconds: number) {
    const first = this.lapNumber(seconds) * this.bars
    const count = this.barNumber(seconds) - 1
    if (!count) return
    const sources = this.sources.slice()
    this.played = {
      first,
      bars: Array.from({ length: count }, (_, bar) => this.playedAt(first + bar) ?? sources),
    }
  }
  private playedAt(bar: number) {
    return this.played?.bars[bar - this.played.first]
  }
  /** The cycle that a recall has divided, if any. */
  private get dividedLap() {
    return this.played && Math.floor(this.played.first / this.bars)
  }
  /** Forget the pages of played bars, once the song has started over or jumped
   * away. Players that have planned further with them look again. */
  forgetPlayedBars(replan = false) {
    if (!this.played) return
    this.played = undefined
    this.eventPlan = undefined
    if (this.delayed?.inputs) this.delayed = undefined
    this.recallEdits++
    if (!replan) return
    this.dispatchEvent(new Event('generator-recall'))
  }
  /** Whether some bars of this lap, or of the one before, played another page.
   * Without a lap, whether any are still kept. */
  hasPlayedBars(lap = 0) {
    const divided = this.dividedLap
    return divided !== undefined && lap <= divided + 1
  }
  /** A generator wraps every bar, including inside a longer PX cycle. Keep
   * the elapsed clock absolute so a seek into a later lap retains its phase. */
  nextBar(seconds: number) {
    const span = (this.length * 15) / this.tempo
    return (Math.round((seconds - this.barTime(seconds)) / span) + 1) * span
  }
  // One list of sources per bar of a bounce, counted from its start.
  private pages: GeneratorState[][] | undefined
  /** Lay out the pages that Play would turn to, for a score that is about to
   * be rendered without a running transport. It opens on the page in view,
   * which stays until the first bar line after `start`. */
  turnAhead(seconds: number, start = 0) {
    const barAt = (time: number) => (time * this.tempo) / (this.length * 15)
    const bars = Math.ceil(barAt(start + seconds) - 1e-9)
    const pages = Array.from({ length: 1 + Math.floor(barAt(start) + 1e-9) }, () => this.sources)
    while (pages.length < bars) {
      const current = pages.at(-1)!
      const next = current.map(state => turnSources(state))
      if (next.every((state, i) => state === current[i])) break
      pages.push(next)
    }
    this.pages = pages.at(-1) === this.sources ? undefined : pages
    this.changed()
  }
  /** What the generators play once their queued pages have turned. */
  private queuedSources() {
    const next = this.sources.map(state => turnSources(state, 0))
    return next.every((state, i) => state === this.sources[i]) ? undefined : next
  }
  get recallQueued() {
    return !this.pages && !!this.queuedSources()
  }
  private beforeRecall: { bars: number; sources: GeneratorState[] } | undefined
  /** Read this cycle with any queued change starting in the next bar. Run
   * the whole score through the devices so held notes keep their releases. */
  currentLap<T>(seconds: number, read: () => T): T {
    if (this.bars === 1) return read()
    const bar = this.barNumber(seconds)
    if (bar === this.bars) return read()
    const projected = this.nextLap(() => ({ value: read() }), bar)
    return projected ? projected.value : read()
  }
  /** Preview the recalled patch, leaving the first preserveBars bars alone.
   * A following cycle gets the recalled patch from its opening downbeat. It also
   * drops the older page of bars that were played before the last recall. */
  nextLap<T>(read: () => T, preserveBars = 0): T | undefined {
    if (this.pages) return
    const played = this.played
    const current = this.sources
    const next = this.queuedSources() ?? (played && !preserveBars ? current : undefined)
    if (!next) return
    // Previewing a recall must use the queued patch throughout the graph
    // without replacing the current plan or moving its held voice slots.
    const currentPlan = this.eventPlan
    const delayed = this.delayed
    const previous = this.beforeRecall
    const feeds = this.feedSlots
    const sends = this.sendSlots
    this.feedSlots = feeds.map(slots => new Map(slots))
    this.sendSlots = sends.map(slots => new Map(slots))
    this.sources = next
    this.beforeRecall = preserveBars ? { bars: preserveBars, sources: current } : undefined
    if (!preserveBars) this.played = undefined
    this.eventPlan = undefined
    if (delayed?.inputs) this.delayed = undefined
    try {
      return read()
    } finally {
      this.sources = current
      this.played = played
      this.beforeRecall = previous
      this.eventPlan = currentPlan
      this.delayed = delayed
      this.feedSlots = feeds
      this.sendSlots = sends
    }
  }
  // A frame reader may ask for the same delayed grid each animation tick.
  // Only score edits affect which laps gain new notes.
  private delayed: { revision: number; laps: Set<number>; inputs?: InputLaps } | undefined
  private planning = false
  private delayedLaps() {
    if (this.delayed?.revision !== this.noteVersion) {
      const laps = new Set<number>()
      // Nobody hears a muted channel, not even through Audio From or MIDI From.
      const wrapping = channelNumbers.filter(n => !this.parts[n - 1]!.mute && chainWraps(this.chains[n - 1]!))
      if (wrapping.length) laps.add(1)
      for (const n of channelNumbers) {
        if (!this.enabled(n, true)) continue
        const { take } = this.routes[n - 1]!
        if (take && sounding(take)) {
          // The lap in which the first of them comes, and the first that has them all.
          const turns = this.turns(take)
          for (const { late = 0 } of take.notes)
            for (const lap of [Math.floor(late / turns), Math.ceil(late / turns)]) if (lap) laps.add(lap)
          if (replaces(take)) continue
        }
        const lite = this.lite(n)
        if (lite && this.pxEnabled(n) && !this.selection) {
          const steps = this.row(n, this.playingSlot(n)).steps.slice(0, lite.length)
          const delay = Math.max(...steps.map(step => step.delayMs ?? 0))
          const turns = Math.ceil(delay / (this.seconds * 1000))
          for (let lap = 1; lap <= turns; lap++) laps.add(lap)
        }
        for (const hit of this.grid(n)) if (hit.late) laps.add(hit.late)
        const state = this.playingSource(n - 1)
        if (state.active && state.patches[state.active]?.stepSource) {
          if (this.selection) {
            for (const hit of this.grid(n, true)) if (hit.late) laps.add(hit.late)
            continue
          }
          const cycle = this.bars
          for (let bar = 0; bar < cycle; bar++)
            generatorInput(this, n, bar, Infinity, offset => laps.add(Math.ceil(offset / cycle)))
        }
      }
      this.delayed = { revision: this.noteVersion, laps }
      const transforms = wrapping.filter(n => {
        const { order, bypassed, patches } = this.chains[n - 1]!
        return order.some(id => !bypassed.includes(id) && needsStrikes(id, patches?.[id]))
      })
      if (transforms.length) {
        this.delayed.inputs = new InputLaps(laps)
        this.planStrikes(transforms, laps)
      }
    }
    return this.delayed.laps
  }
  /** Read just the changing inputs, in time order. Each transform tells us
   * when its output changes next. That may in turn feed another transform.
   * Gaps between those dates share one score, even for a very long delay. */
  private planStrikes(channels: number[], laps: Set<number>) {
    const previous = this.lap
    const plan = this.eventPlan
    const feeds = this.feedSlots
    const sends = this.sendSlots
    this.feedSlots = feeds.map(slots => new Map(slots))
    this.sendSlots = sends.map(slots => new Map(slots))
    this.planning = true
    try {
      for (let i = 1; i <= this.lastPage; i++) laps.add(i)
      const split = this.dividedLap
      if (split !== undefined) {
        laps.add(split)
        laps.add(split + 1)
      }
      this.eventPlan = undefined
      for (this.lap = 0; this.lap !== Infinity; ) {
        for (const n of channels) this.processed(n, this.plan())
        let next = Infinity
        for (const at of laps) if (at > this.lap && at < next) next = at
        this.lap = next
      }
    } finally {
      this.lap = previous
      this.eventPlan = plan
      this.feedSlots = feeds
      this.sendSlots = sends
      this.planning = false
    }
  }
  // Set while laps() reads one lap. Otherwise every delayed note is in place.
  private lap = Infinity
  /** Read the score lap by lap, starting at `from`. A note delayed past the end
   * of the cycle first sounds in a later lap, so the laps before it lack it.
   * The last entry repeats from then on. Most songs have just that one. */
  laps<T>(read: () => T, from = 0, to = Infinity): T[] {
    return Array.from(this.eachLap(read, from, to), ({ lap }) => lap)
  }
  /** The same laps one at a time, for a reader that pauses between them.
   * `left` counts the ones after it. */
  *eachLap<T>(read: () => T, from = 0, to = Infinity): Generator<{ lap: T; left: number }> {
    integer(from, 0, Number.MAX_SAFE_INTEGER)
    if (to !== Infinity) integer(to, 0, Number.MAX_SAFE_INTEGER)
    const late = this.delayedLaps()
    const paged = this.lastPage
    // A cycle that a recall has divided differs from all that follow.
    const divided = this.dividedLap
    const split = divided === undefined || divided < from ? -1 : divided
    const steady = Math.max(paged, split + 1, ...late)
    const last = Math.max(from, Math.min(to, steady))
    let current: { lap: T } | undefined
    for (let lap = from; lap <= last; lap++) {
      if (!current || lap <= paged || late.has(lap) || lap === split || lap === split + 1) {
        const previous = this.lap
        this.lap = lap >= steady ? Infinity : lap
        try {
          current = { lap: read() }
        } finally {
          this.lap = previous
        }
      }
      yield { ...current, left: last - lap }
    }
  }
  /** The lap that sounds at this moment, for a view that reads it with laps().
   * Laps with the same number hold the same notes, so a long performance ends
   * on the number of the first lap that repeats. */
  heardLap(seconds: number) {
    const steady = Math.max(this.lastPage, (this.dividedLap ?? -1) + 1, ...this.delayedLaps())
    return Math.min(this.lapNumber(seconds), steady)
  }
  /** The lap with the last page of a bounce. It repeats from then on. */
  private get lastPage() {
    return this.pages ? Math.ceil(this.pages.length / this.bars) - 1 : 0
  }
  private pageAt(bar: number) {
    if (!this.pages) return Number.isFinite(this.lap) ? this.playedAt(this.lap * this.bars + bar) : undefined
    const lap = Math.min(this.lap, this.lastPage)
    return this.pages[Math.min(lap * this.bars + bar, this.pages.length - 1)]
  }
  /** Laps completed before this moment. */
  lapNumber(seconds: number) {
    return Math.max(0, Math.round((seconds - this.patternTime(seconds)) / this.seconds))
  }
  generatorPosition(seconds: number) {
    return (this.barTime(seconds) * this.tempo) / 15
  }
  protected generatorOnset(t: number) {
    return t
  }
  /** Undoes generatorOnset. */
  protected straight(t: number) {
    return t
  }
  /** A sixteenth of the cycle with swing, and back. Swing starts over in every bar. */
  private swung(at: number) {
    const bar = Math.floor(at / this.length) * this.length
    return bar + this.generatorOnset(at - bar)
  }
  unswung(at: number) {
    const bar = Math.floor(at / this.length + 1e-9) * this.length
    return bar + this.straight(Math.max(0, at - bar))
  }
  /** When a sixteenth of the song sounds, with swing. Counts from 0. */
  stepTime(step: number) {
    const bar = Math.floor(step / this.length)
    return ((bar * this.length + this.generatorOnset(step - bar * this.length)) * 15) / this.tempo
  }
  /** The sixteenth of the song that sounds at this moment. Undoes stepTime. */
  stepAt(seconds: number) {
    const span = (this.length * 15) / this.tempo
    const bar = Math.max(0, Math.round((seconds - this.barTime(seconds)) / span))
    // Undoing the swing can end just short of the step it started from.
    return bar * this.length + Math.min(this.length - 1, Math.floor(this.generatorPosition(seconds) + 1e-6))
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
  // Slot zero is a normal, initially empty pattern. The desk starts on one.
  private banks = channelNumbers.map(() => ({
    lite: undefined as LiteSettings | undefined,
    playing: 1,
    delayMs: 0,
    slots: new Map<number, NotePattern>(),
  }))
  private passes = 1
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
  private readonly rollOwners = channelNumbers.map(() => 0)
  /** Reusing the same slot must not complete a drag started on a removed device. */
  rollOwner(track: number) {
    return this.rollOwners[address(track)]!
  }
  routing(track: number): TrackRouting {
    return structuredClone(this.routes[address(track)]!)
  }
  /** Device presence is independent of its contents and power switch. */
  hasRoll(track: number) {
    return !!this.routes[address(track)]!.take
  }
  overlays(track: number) {
    const { take } = this.routes[address(track)]!
    return !!take && !replaces(take)
  }
  /** A roll has a source position but no generator patch. */
  rollStage(track: number): GeneratorStage | undefined {
    const { take } = this.routes[address(track)]!
    if (!take || replaces(take)) return
    const position =
      take.position?.rank === undefined
        ? { ...this.nextSourcePosition(this.primary(track)), ...take.position }
        : take.position
    // Some SDK songs parked a take with notes by setting active to false.
    // Leave it silent and show its power switch off until explicitly enabled.
    return { id: 'roll', ...position, ...(!take.active && take.notes.length > 0 && { bypass: true }) }
  }
  /** Read stored positions directly. A legacy blank roll has no rank of its
   * own and must never pull other unranked sources in front of a ranked one.
   * A lane routed onto a shorter strip can still have later source slots. */
  nextSourcePosition(channel: number) {
    let after = this.chains[address(channel)]!.order.filter(processesMidi).length
    let rank = 0
    for (const lane of channelNumbers) {
      if (this.primary(lane) !== channel) continue
      const position = this.routes[lane - 1]!.take?.position
      if (position) {
        after = Math.max(after, position.after)
        rank = Math.max(rank, position.rank ?? 0)
      }
      for (const stage of this.sources[lane - 1]!.stages ?? []) {
        after = Math.max(after, stage.after)
        rank = Math.max(rank, stage.rank ?? 0)
      }
    }
    return { after, rank: Math.min(1024, rank + 2) }
  }
  installRoll(track: number, initial?: WrittenNotes) {
    const route = this.routes[address(track)]!
    if (route.take) throw RangeError('This track already has a Piano Roll.')
    const position = this.nextSourcePosition(this.primary(track))
    this.setRouting(track, {
      ...route,
      take: {
        length: initial?.length ?? this.length,
        notes: initial ? [...initial.notes] : [],
        active: !!initial,
        position,
      },
    })
  }
  setRollStage(track: number, stage: GeneratorStage) {
    const route = this.routes[address(track)]!
    if (!route.take || replaces(route.take) || stage.id !== 'roll')
      throw RangeError('No movable Piano Roll on this track.')
    const { after, rank, bypass } = stage
    const position = { after, ...(rank !== undefined && { rank }), ...(bypass && { bypass }) }
    const { active, length, notes } = route.take
    this.setRouting(track, {
      ...route,
      take: {
        length,
        active: active || (notes.length > 0 && !bypass),
        notes: route.take.position ? notes : notes.map(({ source: _, ...hit }) => hit),
        position,
      },
    })
  }
  /** A mixer needs the connections and source, without copying a piano roll. */
  routeSummary(track: number) {
    const { feed, to, take } = this.routes[address(track)]!
    return { feed: feed && { ...feed }, to, pianoRoll: sounding(take) }
  }
  replaceRouting(routes: readonly TrackRouting[]) {
    this.connect(routes)
    this.changed()
  }
  setRouting(track: number, route: TrackRouting) {
    const candidate = this.routes.slice()
    candidate[address(track)] = route
    this.connect(candidate)
    this.changed()
    this.useTrack(track)
    if (route.to) this.useTrack(route.to)
    if (route.feed) this.useTrack(route.feed.source)
  }
  /** The channels a route would run round, or nothing when it makes no loop.
   * The same check as setRouting, so a menu and the edit never disagree. */
  routeLoop(track: number, route: TrackRouting): readonly number[] | undefined {
    const candidate = this.routes.map(({ take: _, ...rest }) => rest)
    candidate[address(track)] = route
    try {
      validateRouting(
        candidate,
        this.outputs.map(t => t.channel),
        this.layers,
      )
      return
    } catch (error) {
      if (!(error instanceof RoutingCycle)) throw error
      // A track and its channel share a number. Name each stop once.
      const stops = error.path.map(node => Number(node.split(' ')[1]))
      return stops.filter((n, i) => n !== stops[i - 1])
    }
  }
  private connect(candidate: readonly TrackRouting[]) {
    const next = validateRouting(
      candidate,
      this.outputs.map(t => t.channel),
      this.layers,
    )
    checkRolls(next, this.span)
    // Steps that lose the drawn notes over them count again, and may not fit.
    this.passes = this.cycle(this.span, { routes: next })
    for (const [i, route] of next.entries())
      if (route.take && !this.routes[i]!.take) this.rollOwners[i] = this.rollOwners[i]! + 1
    this.routes = next
  }
  /** An installed roll owns exactly its written notes, even when empty or bypassed.
   * Without a roll, SDK clients can still read the unprocessed lane as a score. */
  written(track: number): WrittenNotes {
    const own = this.routes[address(track)]!.take
    const plan = this.plan()
    const saved = plan.written.get(track)
    if (saved) return saved
    if (own) {
      // A frozen copy, so that nobody can change the song through it.
      const notes =
        !own.active && !own.position && own.notes.length
          ? own.notes.map(({ source: _, ...hit }) => hit)
          : own.notes
      const copy = frozen(own.active || notes.length ? own.length : this.length, notes)
      plan.written.set(track, copy)
      return copy
    }
    // A legacy SDK recording uses the full source even with a short playback
    // window. Preview Auto with its own plan and held voice slots.
    if (!this.selection && this.fixedBars !== undefined && this.fixedBars < this.automaticBars) {
      const { fixedBars, delayed, feedSlots, sendSlots } = this
      this.feedSlots = feedSlots.map(slots => new Map(slots))
      this.sendSlots = sendSlots.map(slots => new Map(slots))
      this.fixedBars = this.eventPlan = this.delayed = undefined
      try {
        const full = this.written(track)
        plan.written.set(track, full)
        return full
      } finally {
        this.fixedBars = fixedBars
        this.eventPlan = plan
        this.delayed = delayed
        this.feedSlots = feedSlots
        this.sendSlots = sendSlots
      }
    }
    // Swing leaves dust such as 3.9999999999. A millionth of a step is not audible.
    const tidy = (n: number) => Math.round(n * 1e6) / 1e6
    const tick = 15 / this.tempo
    const settled = this.writtenLane(track, plan)
    const first = this.firstLaps(track, settled)
    const notes = settled
      .map((hit, i) => {
        const { start, end, note, velocity } = hit
        const at = tidy(this.unswung(start / tick))
        return {
          at,
          length: tidy(this.unswung(end / tick) - at),
          note,
          velocity,
          ...rollGesture(hit.gesture),
          ...(hit[printed] && { source: hit[printed] }),
          lap: first[i]!,
        }
      })
      .filter(hit => hit.length > 0)
      // Some devices ask which of two notes came first, so a chord keeps its order.
      .sort((x, y) => x.at - y.at)
    // The turns of a roll of that many bars in which each repeat of a note first plays.
    const turnsOf = (i: number, bars: number) => {
      const turns = this.bars / bars
      const each = notes.length / turns
      return Array.from({ length: turns }, (_, turn) => notes[i + turn * each]!.lap * turns + turn)
    }
    // Whether the first bars come again and again, with no note held across. A roll
    // has one first turn for each note, and the note plays in every turn from there on.
    const repeats = (bars: number) => {
      const span = bars * this.length
      const each = (notes.length * bars) / this.bars
      const steady = (_: unknown, i: number) => {
        const first = turnsOf(i, bars)
        return Math.max(...first) - Math.min(...first) < first.length
      }
      const near = (a: number, b: number) => Math.abs(a - b) < 1e-5
      return (
        Number.isInteger(each) &&
        notes.every((hit, i) => {
          const from = Math.floor(i / each) * span
          const first = notes[i % each]!
          return (
            near(hit.at - from, first.at) &&
            near(hit.length, first.length) &&
            hit.note === first.note &&
            hit.source === first.source &&
            hit.velocity === first.velocity &&
            hit.releaseVelocity === first.releaseVelocity &&
            hit.pressure === first.pressure &&
            hit.timbre === first.timbre &&
            hit.bend === first.bend &&
            (hit.curves === first.curves || JSON.stringify(hit.curves) === JSON.stringify(first.curves)) &&
            hit.at + hit.length < from + span + 1e-5
          )
        }) &&
        notes.slice(0, each).every(steady)
      )
    }
    // Other tracks can make the song longer than what this one plays.
    let bars = 1
    while (bars < this.bars && (this.bars % bars || !repeats(bars))) bars++
    const length = bars * this.length
    const result = frozen(
      length,
      notes
        .filter(hit => hit.at < length)
        .map(({ lap, ...hit }, i) => {
          // Of its repeats in the song, the one that plays first.
          const late = lap && Math.min(...turnsOf(i, bars))
          return { ...hit, length: Math.min(hit.length, length - hit.at), ...(late ? { late } : {}) }
        }),
    )
    plan.written.set(track, result)
    return result
  }
  /** The lap of the song in which each of these notes of a track first plays. A step
   * that is delayed past the end of the song is not heard in lap 0. It can land on an
   * equal note that is, so the second of two equal notes waits for a lap with both. */
  private firstLaps(track: number, notes: Voiced[]) {
    const name = ({ start, end, note, velocity, [printed]: source }: Voiced) =>
      [start, end, note, velocity, source].join()
    // Tell equal notes apart by a number: how many of them came before in the same lap.
    const numbered = (hits: Voiced[]) => {
      const seen = new Map<string, number>()
      return hits.map(hit => {
        const key = name(hit)
        const count = seen.get(key) ?? 0
        seen.set(key, count + 1)
        return key + ',' + count
      })
    }
    const names = numbered(notes)
    const first = new Map<string, number>()
    const { lap, played, eventPlan, feedSlots, sendSlots } = this
    if (lap !== Infinity) return names.map(() => 0)
    // A device in the input needs to know what it hears in each lap.
    this.delayedLaps()
    // Only look. The pages and the held voices of the song that plays stay as they are.
    this.played = undefined
    this.feedSlots = feedSlots.map(slots => new Map(slots))
    this.sendSlots = sendSlots.map(slots => new Map(slots))
    try {
      for (this.lap = 0; this.lap < latestTurn; this.lap++) {
        for (const key of numbered(this.writtenLane(track, this.plan())))
          if (!first.has(key)) first.set(key, this.lap)
        if (names.every(key => first.has(key))) break
      }
    } finally {
      this.lap = lap
      this.played = played
      this.eventPlan = eventPlan
      this.feedSlots = feedSlots
      this.sendSlots = sendSlots
    }
    return names.map(key => first.get(key) ?? 0)
  }
  /** How often a roll starts in one lap of the song. */
  private turns({ length }: MidiTake) {
    return Math.ceil(((this.selection?.cycle ?? this.bars) * this.length) / length)
  }
  /** The ordered phrases in a legacy track recording. A follower that transforms
   * another source contributes no extra notes, unless it supplies its own pulse. */
  phraseSources(track: number) {
    const source = this.playingSource(address(track))
    // A generator without a stored order counts as printed by itself. Only the pulse
    // that Note Water Motel plays on an empty track has to be written down.
    const stages =
      source.stages ??
      this.sourceStages(track).filter(s => this.overlays(track) || this.emptyPulse(track, s.id))
    return stages
      .filter(
        s =>
          !s.bypass && s.id !== 'px' && (!source.patches[s.id]?.stepSource || this.emptyPulse(track, s.id)),
      )
      .map(s => s.id)
  }
  /** Edit the installed device or remove it. Direct SDK recordings made
   * without a device retain their original track replacement semantics. */
  setNotes(track: number, written: WrittenNotes | undefined) {
    const i = address(track)
    if (!written && !this.routes[i]!.take) return
    const { take, ...route } = this.routes[i]!
    if (take && !replaces(take)) {
      const { id: _, ...position } = this.rollStage(track)!
      this.setRouting(
        track,
        written
          ? {
              ...route,
              take: {
                position,
                length: written.length,
                notes: written.notes.map(({ source: _, ...hit }) => hit),
                active: true,
              },
            }
          : route,
      )
      return
    }
    // Preserve existing recordings, including which upstream parts they replaced.
    const captured = take?.active ? take.captured : this.phraseSources(track)
    // A note drawn among those that enter at the front of the chain joins them.
    const front = take?.active && !!take.notes.length && take.notes.every(hit => hit.source === rollInput)
    const routes = this.routes.with(
      i,
      written
        ? {
            ...route,
            take: {
              length: written.length,
              notes: written.notes.map(hit => ({ ...(front && { source: rollInput }), ...hit })),
              active: true,
              ...(captured?.length && { captured }),
            },
          }
        : route,
    )
    if (!written) this.parkSteps(track, routes)
    this.connect(routes)
    if (written && !take?.active && this.followsPattern(track)) {
      const source = this.playingSource(i)
      this.sources[i] = {
        active: null,
        patches: source.patches,
        stages: [
          { id: 'px', after: 0, rank: 0 },
          { id: source.active!, after: 0, ...(source.layer && { layer: true }) },
        ],
      }
    }
    this.useTrack(track)
    this.changed()
  }
  private held = new Map<number, Partial<Record<MidiDial, number>>>()
  private bpm = 120
  private span = 16
  private unit: BeatUnit = 4
  private fixedBars: number | undefined
  private songKey: SongKey | undefined
  private revision = 0
  private previewEdits = 0
  private recallEdits = 0
  get scheduleVersion() {
    return this.performanceVersion + this.recallEdits
  }
  // Volume and pan change the performance and its wire packets, but not
  // note timing, velocity, routing or the inputs to MIDI transforms.
  private mixEdits = 0
  get noteVersion() {
    return this.scheduleVersion - this.mixEdits
  }
  private holds = 0
  /** Includes transient controller holds. The saved document revision excludes them. */
  get performanceVersion() {
    return this.revision + this.holds
  }
  get version() {
    return this.revision + this.previewEdits
  }
  // A file row depends on these immutable values. The bank itself can
  // change in place, so compare its active slot, delay and pattern objects.
  // Keep the data private: the writer only gets an identity for reuse.
  protected rowParts(i: number): unknown[] {
    const bank = this.banks[i]!
    return [
      this.parts[i],
      this.outputs[i],
      this.layers[i],
      this.racks[i],
      this.sources[i],
      this.chains[i],
      this.routes[i],
      bank,
      bank.playing,
      bank.lite,
      bank.delayMs,
      ...bank.slots.values(),
    ]
  }
  private readonly rowKeys = new Map<number, { parts: unknown[]; key: object }>()
  rowKey(n: number) {
    const parts = this.rowParts(address(n))
    const old = this.rowKeys.get(n)
    if (old && old.parts.length === parts.length && parts.every((part, i) => old.parts[i] === part))
      return old.key
    const key = {}
    this.rowKeys.set(n, { parts, key })
    return key
  }
  get tempo() {
    return this.bpm
  }
  get length() {
    return this.span
  }
  // For a loop file the chosen bars themselves repeat. Keep their original
  // numbers for PX conditions, takes and phrases. Delays and releases count
  // from the start of the selection and cross its own end.
  private selection?: { first: number; bars: number; cycle: number }
  // For each channel, the notes from before the selection that are still held where
  // it starts, out of its devices. `past` has all its notes from before, in seconds from
  // there, for the receivers. `inputs` is what comes to each device in the whole song, see
  // Score.part, and `song` what the channel plays in it, after `laps` with notes of their own.
  // `track` has the notes of the track with this number, as its effects get them in the song.
  private sustained?: {
    laps: number
    driven: (DrivenRow[] | undefined)[]
    tied: boolean
    inputs: Record<string, readonly Hit[]>
    controls: Record<string, readonly Control[]>
    output: Hit[]
    past: Voiced[]
    track: Hit[]
    split: Record<string, readonly Hit[]> | undefined
    patterns: ReadonlyMap<string, readonly Hit[]>
    song: Score | undefined
  }[]
  private sourceBar(bar: number) {
    const cut = this.selection
    return cut ? (cut.first + bar) % cut.cycle : bar
  }
  /** The mixer runs on the export clock. A cut has its own loop length
   * but its automation still starts on the selected bar of the song. */
  exportTime(start: number, elapsed: number) {
    if (!this.selection) return (start + elapsed) % this.seconds
    const span = this.seconds
    const position = elapsed % span
    // A multiple calculated in ticks can be a few ulps short of the seam
    // when converted to seconds. Never round an actual sample into the next bar.
    const tolerance = 4 * Number.EPSILON * Math.max(span, elapsed)
    return this.songTime(span - position <= tolerance ? 0 : position)
  }
  /** The second of the song at this second of the score. The score begins with the song,
   * but chosen bars begin later, and can run on from the end of the song to its start.
   * What rings after them, or comes before them, is on one line with them. */
  songTime(seconds: number) {
    const cut = this.selection
    if (!cut) return seconds
    const bar = (this.length * 15) / this.tempo
    // A nanosecond before the end is still in the last bar.
    const within = Math.max(0, Math.min(seconds, this.seconds - 1e-9))
    const place = (cut.first % cut.cycle) + Math.floor(within / bar + 1e-9)
    const rounds = Math.floor(place / cut.cycle)
    return ((cut.first % cut.cycle) - rounds * cut.cycle) * bar + seconds
  }
  /** The clock that the devices work on, see onSong. */
  private get clockOfSong() {
    const { bars, tempo, selection } = this
    return { bars, tempo, length: bars * this.length, ...(selection && { part: selection }) }
  }
  /** Chosen bars can end before a note does. A device can still shorten it, so the plan
   * keeps all of it, and this cuts it for everyone who plays or shows it. */
  private heard<T extends TapNote>(notes: T[]): T[] {
    if (!this.selection) return notes
    const { seconds } = this
    return notes.map(hit => cutVoice(hit, seconds))
  }
  private heardScore(score: Score): Score {
    if (!this.selection || !score.part) return score
    // Only the devices of the chain need the notes of the other bars.
    const { song: _, ...part } = score.part
    return { ...score, part, notes: score.notes.map(hit => cutHit(hit, score.length)) }
  }
  /** On the export copy only. Return the start in seconds on the new
   * clock. An SDK cut partway through a bar keeps the original score. */
  loopBars(start: number, seconds: number) {
    const bar = (this.length * 15) / this.tempo
    const first = Math.round(start / bar)
    const bars = Math.round(seconds / bar)
    const cycle = this.bars
    if (!bars || Math.abs(first * bar - start) > 1e-9 || Math.abs(bars * bar - seconds) > 1e-9) return
    // Whole cycles with no page changes can share a single render.
    const whole = !this.pages && !(bars % cycle)
    if (whole && !(first % cycle)) return start
    this.sustained = this.heldInto(first % cycle, bars)
    this.selection = { first, bars: whole ? cycle : bars, cycle }
    if (this.pages) this.pages = this.pages.slice(Math.min(first, this.pages.length - 1))
    this.changed()
    return 0
  }
  /** Read the whole song, before the choice, for the notes that are down when a bar begins. */
  private heldInto(bar: number, bars: number) {
    const laps = this.laps(() =>
      channelNumbers.map(n => {
        const { first: _, ...score } = this.score(n)
        return { score: JSON.stringify(score), driven: this.generatorRoute(n, this.sources[n - 1]!) }
      }),
    )
    const plan = this.plan()
    const tick = 15 / this.tempo
    const from = bar * this.length
    const most = bars * this.length
    const still = (notes: readonly Hit[] = []) =>
      notes
        .filter(hit => hit.at < from - 1e-9 && hit.at + hit.length > from + 1e-9)
        .map(hit => cutHit({ ...hit, at: hit.at - from }, most))
    return channelNumbers.map(n => {
      const input = this.merged(n, plan)
      const { notes, score } = this.processed(n, plan)
      const release = releases(notes)
      const past = notes.flatMap((hit, i) => {
        const start = hit.start - from * tick
        const end = Math.min(most * tick, release(hit) - from * tick)
        // A number below zero belongs to no voice of the chosen bars.
        return start < -1e-9 ? [{ ...cutVoice(hit, end + from * tick), voice: -1 - i, start, end }] : []
      })
      const whole = this.scoreInput(n, input, plan)
      // A device can make new notes from these. They are voices of their own.
      const own = whole.notes.map(({ [origin]: _, ...hit }: OwnedHit) => hit)
      const controls: Record<string, readonly Control[]> = {}
      const { chain, stages } = this.pipeline(n, plan)
      const split = this.splitLane(n, plan)
      return {
        split: split.inputs,
        patterns: plan.patterns,
        inputs: chainInputs(chain, { ...whole, notes: own }, controls, stages, this.midiModulation(n)),
        controls,
        driven: laps.map(lap => lap[n - 1]!.driven),
        tied: !!plan.tiedBars.get(n)?.has(bar),
        laps: laps.findLastIndex(lap => lap[n - 1]!.score !== laps.at(-1)![n - 1]!.score) + 1,
        output: still(score?.notes),
        past,
        track: this.lane(n, plan).pre.map(({ start, end, note, velocity, ...hit }) => ({
          at: start / tick,
          length: (end - start) / tick,
          note,
          velocity,
          ...hit.gesture,
          ...(hit[printed] && { [printed]: hit[printed] }),
          ...localVoice(hit),
        })),
        song: score,
      }
    })
  }
  /** The notes that a channel has in the whole song, when only some bars are chosen. */
  songScore(n: number) {
    return this.sustained?.[address(n)]?.song
  }
  /** The bars before the patterns, their devices and their generators repeat. */
  private get patternBars() {
    // Fit the whole generator phrase when it can share the bounded PX cycle.
    let steps = 0
    for (let i = 0; i < this.sources.length; i++) {
      const state = this.sources[i]!
      const take = this.routes[i]!.take
      if (replaces(take) && !state.stages) continue
      steps = phraseLength(state, take?.active ? take.captured : undefined)
      if (steps) break
    }
    if (!steps) return this.passes
    const bars = (this.passes * steps) / gcd(this.passes * this.span, steps)
    if (bars <= 16) return bars
    // Odd metres can take 64 bars to realign. Keep complete PX cycles,
    // playing the whole phrase once when it fits the sixteen-bar limit.
    const needed = Math.ceil(steps / (this.passes * this.span))
    return this.passes * Math.min(needed, Math.floor(16 / this.passes))
  }
  /** The playback length a player chose. Without one, follow the patterns and rolls. */
  get chosenBars() {
    return this.fixedBars
  }
  setBars(bars?: number) {
    if (bars !== undefined) integer(bars, 1, 16)
    if (this.fixedBars === bars) return
    this.fixedBars = bars
    this.changed()
  }
  get bars() {
    if (this.selection) return this.selection.bars
    return this.fixedBars ?? this.automaticBars
  }
  private get automaticBars() {
    const pattern = this.patternBars
    // The toolbar and meters ask for this on each tick. Accumulate the
    // common repeat and the longest active roll without building arrays.
    let met = pattern
    let longest = pattern
    for (const { take } of this.routes) {
      if (!take || !sounding(take)) continue
      longest = Math.max(longest, Math.ceil(take.length / this.span))
      // Each new common repeat is a multiple of the previous one. Once
      // over 16, only the longest roll can affect the bounded result.
      if (met <= 16) met = (met * take.length) / gcd(met * this.span, take.length)
    }
    if (met <= 16) return met
    // They meet too late. Keep the patterns whole where 16 bars have room.
    longest = Math.min(16, longest)
    const whole = Math.ceil(longest / pattern) * pattern
    return whole <= 16 ? whole : longest
  }
  /** The selected beat count. BPM always measures quarters. */
  get signature(): TimeSignature {
    return countBeats(this.span, this.unit)
  }
  /** The key that the piano roll draws in. It never changes a note by itself. */
  get key(): SongKey | undefined {
    return this.songKey
  }
  setKey(key: SongKey | undefined) {
    this.songKey = key === undefined ? undefined : checkedKey(key)
    // Nothing that plays depends on it, so nothing starts again.
    this.previewEdits++
    this.dispatchEvent(new Event('pattern-edit'))
  }
  get seconds() {
    return (this.span * this.bars * 15) / this.bpm
  }
  /** The pattern editor and generators repeat each bar. Audio and MIDI
   * repeat after every active step condition has come back into phase. */
  barTime(seconds: number) {
    return this.phase(seconds, (this.span * 15) / this.bpm)
  }
  barNumber(seconds: number) {
    return 1 + Math.round(((this.patternTime(seconds) - this.barTime(seconds)) * this.bpm) / (this.span * 15))
  }
  /** Position in the repeating score. A recording can span several patterns.
   * Snap exact downbeats lost to rounding, even at noninteger beat lengths. */
  patternTime(seconds: number) {
    return this.phase(seconds, this.seconds)
  }
  private phase(seconds: number, span: number) {
    if (!Number.isFinite(seconds)) throw RangeError('Invalid pattern time')
    if (seconds <= 0) return 0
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
  /** Free a numbered slot and all its incoming and outgoing links. */
  clearChannel(n: number) {
    address(n)
    this.emptyChannel(n)
  }
  /** Never renumber the neighbours or replay a saved route. */
  protected emptyChannel(n: number) {
    const i = address(n)
    this.releaseMaq(target => target.startsWith('midi/' + n + '/'))
    const empty = new StepSequence()
    this.names[i] = ''
    this.parts[i] = empty.parts[i]!
    this.outputs[i] = empty.outputs[i]!
    this.banks[i] = empty.banks[i]!
    this.racks[i] = empty.racks[i]!
    this.sources[i] = empty.sources[i]!
    this.generatorHolds.delete(n)
    this.chains[i] = empty.chains[i]!
    this.held.delete(n)
    this.instrumentChannels.delete(n)
    this.beforeRecall = undefined
    this.played = undefined
    this.delayed = undefined
    for (const slots of [...this.feedSlots, ...this.sendSlots]) slots.clear()
    this.routes = this.routes.map((route, index) => {
      if (index === i) return {}
      const next = { ...route }
      if (next.to === n) delete next.to
      if (next.feed?.source === n) delete next.feed
      return next
    })
    const moved: number[] = []
    this.layers = this.layers.map((list, index) => {
      if (index === i) return []
      const out = this.outputs[index]!
      if (out.channel === n) {
        this.outputs[index] = { ...out, channel: index + 1 }
        moved.push(index)
      }
      return list.filter(ch => ch !== n && ch !== this.outputs[index]!.channel)
    })
    this.openLoops(moved)
    this.passes = this.cycle(this.span)
    this.changed()
  }
  /** A track that lost its channel plays on its own one again. Where that
   * leads back to the track, it stops listening: its input is the only way in. */
  private openLoops(moved: readonly number[]) {
    for (;;)
      try {
        validateRouting(
          this.routes,
          this.outputs.map(t => t.channel),
          this.layers,
        )
        return
      } catch (error) {
        const at =
          error instanceof RoutingCycle
            ? moved.find(i => this.routes[i]!.feed && error.path.includes('Track ' + (i + 1)))
            : undefined
        if (at === undefined) throw error
        const { feed: _, ...route } = this.routes[at]!
        this.routes = this.routes.with(at, route)
      }
  }

  /** Publish the validated score once. Only an audio snapshot includes
   * momentary controls. Document and script edits use the stored values. */
  replaceFrom(source: StepSequence, edited: Iterable<number> = [], live = false) {
    if (!(source instanceof StepSequence)) throw TypeError('Expected a step sequence')
    for (const n of edited) this.useTrack(n)
    this.beforeClock(source.bpm, source.span)
    this.parts = structuredClone(source.parts)
    this.modulation = source.maq16
    this.outputs = structuredClone(source.outputs)
    for (const slots of [...this.feedSlots, ...this.sendSlots]) slots.clear()
    this.routes = structuredClone(source.routes)
    this.layers = structuredClone(source.layers)
    this.racks = structuredClone(source.racks)
    this.sources = structuredClone(source.sources)
    this.generatorHolds.clear()
    if (live)
      for (const [track, presses] of source.generatorHolds)
        this.generatorHolds.set(track, structuredClone(presses))
    this.chains = structuredClone(source.chains)
    this.banks = structuredClone(source.banks)
    this.passes = source.passes
    this.names = source.names.slice()
    this.bpm = source.bpm
    this.span = source.span
    this.unit = source.unit
    this.fixedBars = source.fixedBars
    this.songKey = source.songKey
    if (live) this.held = structuredClone(source.held)
    else this.held.clear()
    this.pages = undefined
    delete this.selection
    delete this.sustained
    this.played = undefined
    this.changed()
  }
  // The running rack still needs the old tempo and meter to queue its last notes.
  private beforeClock(tempo: number, length: number) {
    if (tempo !== this.bpm || length !== this.span) this.dispatchEvent(new Event('before-clock'))
  }
  /** A tempo edit keeps the meter. For a new bar length the caller may name its beat. */
  clock(
    tempo: number,
    length = this.span,
    unit = length === this.span ? this.unit : impliedSignature(length).unit,
  ) {
    integer(tempo, 30, 300)
    integer(length, 1, voiceCount)
    countBeats(length, unit)
    checkRolls(this.routes, length)
    const passes = this.cycle(length)
    this.beforeClock(tempo, length)
    this.passes = passes
    this.span = length
    this.unit = unit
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
    // A controller can repeat its current value every frame. Compare the
    // validated overrides, since a held dial can also equal its saved value.
    if (
      next.size === this.held.size &&
      [...next].every(([channel, values]) => {
        const old = this.held.get(channel)
        return old && midiFields.every(key => old[key] === values[key])
      })
    )
      return
    // An unchanged expression or program can stay held during a sweep.
    // A release matters even when the last dial on a channel disappears.
    const sameNotes = (channel: number) => {
      const old = this.held.get(channel)
      const held = next.get(channel)
      return old?.expression === held?.expression && old?.program === held?.program
    }
    if ([...this.held.keys(), ...next.keys()].every(sameNotes)) this.mixEdits++
    this.held = next
    this.holds++
    this.dispatchEvent(new Event('change'))
  }
  /** Let go of every held dial and generator button at once. Undo needs it where the
   * score stays as it is, because a hold belongs to the song that was played. */
  releaseHolds() {
    if (!this.held.size && !this.generatorHolds.size) return
    this.held = new Map()
    if (this.generatorHolds.size && this.delayed?.inputs) this.delayed = undefined
    this.generatorHolds.clear()
    this.holds++
    this.dispatchEvent(new Event('change'))
  }
  chain(n: number): MidiChain {
    return structuredClone(this.chains[address(n)]!)
  }
  /** A device editor owns just its patch. Do not clone the other instruments
   * on this channel every time a titlebar or a dial reads one setting. */
  chainPatch(n: number, id: string) {
    const patches = this.chains[address(n)]!.patches
    return patches && Object.hasOwn(patches, id) ? { ...patches[id]! } : undefined
  }
  chainValues(n: number) {
    return { ...this.chains[address(n)]!.values }
  }
  /** The first audible chain can need synthesis even when the outgoing mix had no PCM. */
  hasChainInstrument() {
    return this.chains.some((_, i) => this.playsInstrument(i + 1))
  }
  /** Whether an instrument in the chain of this channel can be heard. */
  playsInstrument(n: number) {
    const { order, bypassed } = this.chains[address(n)]!
    const sounds = (id: string) => {
      const device = chainDevice(id)
      return !!device?.render && device.kind !== 'effect' && !bypassed.includes(id)
    }
    return order.some(sounds) && this.channelAudible(n)
  }
  /** Device names and switches for strip labels. Leave patches with the editor. */
  chainLayout(n: number) {
    const { order, bypassed } = this.chains[address(n)]!
    return { order: order.slice(), bypassed: bypassed.slice() }
  }
  /** Inspect an instrument's trigger mode without copying its full patch. */
  runsWithoutKeys(n: number, id: string) {
    const device = chainDevice(id)
    return device?.continuous?.(this.chains[address(n)]!.patches?.[id] ?? defaultsFor(device)) ?? false
  }
  /** Whether this channel sounds without any notes. */
  runsFree(n: number) {
    const { order, bypassed } = this.chains[address(n)]!
    return order.some(id => !bypassed.includes(id) && this.runsWithoutKeys(n, id))
  }
  setChain(n: number, chain: MidiChain) {
    const i = address(n)
    const previous = this.chains[i]!
    const next = readMidiChain(chain)
    this.chains[i] = next
    for (const id of previous.order) {
      if (!next.order.includes(id)) this.releaseMaq(target => target.startsWith('midi/' + n + '/' + id + '/'))
    }
    this.passes = this.cycle(this.span)
    this.useTrack(n)
    this.changed()
  }
  // Consecutive turns on one audio device can arrive faster than that
  // device renders. Never preview an intermediate turn across a note edit,
  // an undo, a different device or an edit that changes the song clock. A hand
  // moves one dial, or the two of an XY pad. More than that is a new program, and
  // the sound of the one before must not be heard any more. So is an edit that names
  // every dial, as a saved program does, even if it has the same values for most.
  private gesture:
    | { channel: number; id: string; from: number; to: number; dials: ReadonlySet<string> }
    | undefined
  /** Whether a hand on one device of this channel made every edit since then. */
  turningSince(channel: number, version: number) {
    const g = this.gesture
    if (!g || g.channel !== channel || g.dials.size > 2) return false
    return g.from <= version && g.to === this.performanceVersion
  }
  editChain(n: number, edit: MidiChainEdit) {
    const i = address(n)
    const previous = this.chains[i]!
    // An installed chain already owns a complete, validated patch per
    // device. Changing one dial need not rebuild the others on the strip.
    const id = 'configure' in edit ? edit.configure : undefined
    const device = id && previous.order.includes(id) && chainDevice(id)
    let dials: string[] = []
    if (device && 'configure' in edit && previous.patches?.[edit.configure]) {
      const prior = previous.patches[edit.configure]!
      const patch = editPatch(device, prior, edit.patch)
      // Validate even repeated input. Several pointer positions can land on
      // the same dial step without changing the performance.
      const names = Object.keys(edit.patch)
      dials = names.filter(key => !Object.is(patch[key], prior[key]))
      if (this.hasTrack(n) && !dials.length) return
      // A program can leave out the one setting that only chooses a view or the power.
      const all = Object.keys(patch).length - 1
      if (names.length > 2 && names.length >= all) dials = names
      this.chains[i] = { ...previous, patches: { ...previous.patches, [edit.configure]: patch } }
    } else this.chains[i] = editMidiChain(previous, edit)
    const removed = 'remove' in edit && processesMidi(edit.remove)
    if (removed) this.releaseMaq(target => target.startsWith('midi/' + n + '/' + edit.remove + '/'))
    if (removed || ('add' in edit && processesMidi(edit.add))) {
      const prior = previous.order.filter(processesMidi)
      const at = removed ? prior.indexOf(edit.remove) : prior.length
      // Rerouting to a shorter chain can leave a saved slot beyond its end.
      // Keep existing rows ahead of a newly added processor.
      const shift = (after: number) => Math.min(after, prior.length) - Number(removed && after > at)
      for (const lane of channelNumbers) {
        if (this.primary(lane) !== n) continue
        const route = this.routes[lane - 1]!
        const take = route.take
        if (take?.position && take.position.after > at)
          this.routes[lane - 1] = {
            ...route,
            take: { ...take, position: { ...take.position, after: shift(take.position.after) } },
          }
        const state = this.sources[lane - 1]!
        if (state.stages?.some(stage => stage.after > at))
          this.sources[lane - 1] = {
            ...state,
            stages: state.stages.map(stage =>
              stage.after > at ? { ...stage, after: shift(stage.after) } : stage,
            ),
          }
      }
    }
    const before = this.passes
    this.passes = this.cycle(this.span)
    this.useTrack(n)
    if (id && device && !processesMidi(id) && before === this.passes) {
      const current = this.performanceVersion
      const g = this.gesture
      const both = new Set([...(g?.dials ?? []), ...dials])
      const goesOn = g?.channel === n && g.id === id && g.to === current && both.size <= 2
      const from = goesOn ? g.from : current
      this.gesture = { channel: n, id, from, to: current + 1, dials: goesOn ? both : new Set(dials) }
    }
    this.changed()
  }
  effects(n: number): MidiEffects {
    return { ...this.racks[address(n)]! }
  }
  setEffects(n: number, patch: Partial<MidiEffects>) {
    const index = address(n)
    this.racks[index] = editMidiEffects(this.racks[index]!, patch)
    this.useTrack(n)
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
    this.layers = next
    this.useTrack(track)
    for (const channel of channels) this.useTrack(channel)
    this.changed()
  }
  lite(track: number): Readonly<LiteSettings> | undefined {
    return this.banks[address(track)]!.lite
  }
  setLite(track: number, patch: Partial<LiteSettings>) {
    const bank = this.banks[address(track)]!
    const next = merge(bank.lite ?? liteDefaults, patch)
    integer(next.length, 1, 16)
    integer(next.base, 0, 127)
    if (
      !Number.isFinite(next.time) ||
      next.time < 0 ||
      next.time > 200 ||
      !liteClocks.includes(next.clock) ||
      !liteInputs.includes(next.input) ||
      typeof next.mono !== 'boolean'
    )
      throw RangeError('Invalid PX19Lite settings')
    if (!bank.lite) {
      if (this.usesPx(track) || bank.delayMs) throw RangeError('This track already has a saved PX program.')
      bank.playing = 0
    }
    bank.lite = next
    this.passes = this.cycle(this.span)
    this.useTrack(track)
    this.changed()
  }
  playingSlot(track: number) {
    return this.banks[address(track)]!.playing
  }
  trackDelay(track: number) {
    return this.banks[address(track)]!.delayMs
  }
  setTrackDelay(track: number, delayMs: number) {
    this.banks[address(track)]!.delayMs = integer(delayMs, 0, 127)
    this.useTrack(track)
    this.changed()
  }
  private row(track: number, slot: number) {
    const bank = this.banks[address(track)]!
    return bank.slots.get(integer(slot, 0, bank.lite ? 15 : 16)) ?? silent
  }
  notePattern(track: number, slot = this.playingSlot(track)): NotePattern {
    return structuredClone(this.row(track, slot))
  }
  steps(track: number, slot = this.playingSlot(track)) {
    return this.row(track, slot).steps.map(s => ({ ...s }))
  }
  occupied(track: number, slot: number) {
    const p = this.row(track, slot)
    if (p === silent) return false
    return (
      p.baseNote !== 60 ||
      p.durationMs !== 0 ||
      p.steps.some(
        s =>
          s.velocity ||
          s.note !== 60 ||
          s.gate !== 85 ||
          s.bar ||
          s.shift ||
          s.time ||
          s.delayMs ||
          s.durationOffset ||
          s.releaseVelocity !== undefined,
      )
    )
  }
  /** The active cells are the steps field of the track. Never serialize a
   * second, potentially contradictory copy of the running pattern. */
  patternBank(track: number): PatternBank | undefined {
    const { playing, delayMs, lite } = this.banks[address(track)]!
    const { baseNote, durationMs } = this.row(track, playing)
    const other = (lite ? patternSlots.slice(0, 16) : patternSlots)
      .filter(slot => slot !== playing && this.occupied(track, slot))
      .map(slot => ({ slot, ...this.notePattern(track, slot) }))
    if (!lite && playing === 1 && !delayMs && baseNote === 60 && !durationMs && !other.length) return
    return { playing, delayMs, baseNote, durationMs, other, ...(lite && { lite: { ...lite } }) }
  }
  // All local instruments pre-render a complete cycle. Reject an unbounded
  // product of coprime periods before changing a cell or the running bank.
  // Only legacy replacement takes hide their underlying steps.
  private stepCycle(length: number, { track, pattern, source, routes = this.routes }: CycleEdit = {}) {
    let bars = 1
    for (const n of channelNumbers) {
      if (replaces(routes[n - 1]!.take) || !this.pxEnabled(n, source?.lane === n ? source.state : undefined))
        continue
      const p = n === track ? pattern! : this.row(n, this.playingSlot(n))
      const lite = this.lite(n)
      if (lite) {
        // A device loop is independent of the song meter. Express both in
        // 1/6 sixteenths to keep triplet clocks and odd lengths exact.
        const ticks = (96 / lite.clock) * lite.length
        let period = ticks
        for (const step of p.steps.slice(0, lite.length)) {
          if (!step.velocity || !step.bar) continue
          const want = ticks * step.bar
          const both = (period / gcd(period, want)) * want
          if (both <= 16 * length * 6) period = both
        }
        if (p.steps.slice(0, lite.length).some(step => step.velocity)) {
          const want = period / gcd(period, length * 6)
          const both = (bars / gcd(bars, want)) * want
          if (both <= 16) bars = both
        }
        continue
      }
      for (let i = 0; i < length; i++) {
        const step = p.steps[i]!
        if (!step.velocity || !step.bar) continue
        bars = (bars / gcd(bars, step.bar)) * step.bar
        if (bars > 16) throw RangeError('Choose Bar values whose combined cycle fits in 16 bars.')
      }
    }
    return bars
  }
  /** The bars before the steps repeat, without what the devices ask for. */
  get stepBars() {
    return this.stepCycle(this.span)
  }
  private cycle(length: number, edit?: CycleEdit) {
    let bars = this.stepCycle(length, edit)
    // A device that asks for more than fits starts over at the end of the
    // cycle. It must never refuse a pattern edit on another track. Short
    // cycles go first, so the order of tracks and devices does not matter.
    for (const want of this.chains.flatMap(chain => chainCycles(chain, length)).sort((a, b) => a - b)) {
      const both = (bars / gcd(bars, want)) * want
      bars = both <= 16 ? both : bars * Math.floor(16 / bars)
    }
    return bars
  }
  launch(track: number, slot: number) {
    const candidate = this.row(track, slot)
    if (this.playingSlot(track) === slot) return
    this.passes = this.cycle(this.span, { track, pattern: candidate })
    this.banks[track - 1]!.playing = slot
    this.useTrack(track)
    this.changed()
  }
  private writePattern(track: number, slot: number, next: NotePattern) {
    const live = slot === this.playingSlot(track)
    if (live) this.passes = this.cycle(this.span, { track, pattern: next })
    this.banks[track - 1]!.slots.set(slot, next)
    this.useTrack(track)
    if (live) this.changed()
    else {
      // Editing another slot must not cancel queued MIDI or restart audio.
      this.previewEdits++
      this.dispatchEvent(new Event('pattern-edit'))
    }
  }
  setNotePattern(track: number, slot: number, patch: Partial<NotePattern>) {
    const next = merge(this.row(track, slot), patch)
    integer(next.baseNote, 0, 127)
    integer(next.durationMs, 0, 9999)
    const lite = this.lite(track)
    if (!Array.isArray(next.steps)) throw TypeError('Expected steps')
    if (lite && next.steps.length === 16) next.steps = [...next.steps, ...silent.steps.slice(16)]
    if (next.steps.length !== voiceCount) throw TypeError(lite ? 'Expected 16 steps' : 'Expected 24 steps')
    next.steps = Array.from(next.steps, cell => editCell(silent.steps[0]!, cell, !!lite))
    if (
      lite &&
      (next.baseNote !== 60 ||
        next.durationMs ||
        next.steps.some(
          (cell, i) =>
            cell.time ||
            cell.releaseVelocity !== undefined ||
            cell.gate !== 85 ||
            (i >= 16 &&
              (cell.velocity ||
                cell.note !== 60 ||
                cell.shift ||
                cell.bar ||
                cell.delayMs ||
                cell.durationOffset)),
        ))
    )
      throw RangeError('PX19Lite has 16 steps, with Base and Time on the device.')
    this.writePattern(track, slot, next)
  }
  copyPattern(track: number, from: number, to: number) {
    const source = this.row(track, from)
    this.row(track, to)
    if (from !== to) this.writePattern(track, to, structuredClone(source))
  }
  rotatePattern(track: number, slot: number, by: number) {
    const p = this.notePattern(track, slot)
    const length = this.lite(track)?.length ?? this.span
    const n = integer(by, -voiceCount, voiceCount) % length
    if (!n) return
    const row = p.steps.slice(0, length)
    p.steps.splice(0, length, ...row.slice(-n), ...row.slice(0, -n))
    this.writePattern(track, slot, p)
  }
  setChannel(n: number, patch: Partial<MidiChannel>) {
    const saved = this.parts[address(n)]!
    const next = merge(saved, patch)
    for (const k of midiFields) integer(next[k], 0, 127)
    if (typeof next.mute !== 'boolean' || typeof next.solo !== 'boolean')
      throw TypeError('Mute and solo are switches')
    // A repeated MIDI value shouldn't invalidate scheduled notes. Compare
    // with the authored channel even while a controller holds it elsewhere.
    // The first write still claims a missing track at its default level.
    const mixOnly =
      this.hasTrack(n) &&
      saved.mute === next.mute &&
      saved.solo === next.solo &&
      saved.program === next.program &&
      saved.expression === next.expression
    if (mixOnly && saved.pan === next.pan && saved.volume === next.volume) return
    this.useTrack(n)
    if (mixOnly) this.mixEdits++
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
    }
    // Moving the primary to an existing layer must never double a note.
    this.layers[n - 1] = this.layers[n - 1]!.filter(ch => ch !== next.channel)
    this.outputs[n - 1] = next
    this.useTrack(n)
    this.useTrack(next.channel)
    this.changed()
  }
  setStep(track: number, step: number, patch: Partial<Step>, slot = this.playingSlot(track)) {
    const row = this.row(track, slot)
    const lite = this.lite(track)
    const i = integer(step, 1, lite ? 16 : voiceCount) - 1
    const steps = row.steps.slice()
    steps[i] = editCell(steps[i]!, patch, !!lite)
    if (lite && (steps[i]!.time || steps[i]!.gate !== 85 || steps[i]!.releaseVelocity !== undefined))
      throw RangeError('Use PX19Lite duration offsets instead of gate or release velocity.')
    this.writePattern(track, slot, { ...row, steps })
  }
  describe() {
    return {
      version: this.version,
      tempo: this.tempo,
      length: this.length,
      signature: this.signature,
      seconds: this.seconds,
      bars: this.bars,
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
        bank: this.patternBank(n),
      })),
    }
  }
  enabled(n: number, input = false, destination?: number) {
    const index = address(n)
    const output = this.outputs[index]!
    const layers = this.layers[index]!
    if (output.mute || (!output.solo && this.outputs.some(t => t.solo))) return false
    if (input && destination === undefined) return true
    const plan = this.plan()
    if (destination !== undefined) {
      const routed = this.primary(n) === destination || layers.includes(destination)
      if (!routed) return false
      if (input) return true
    } else if (plan.soloPath) return this.soloTracks().has(n)
    const solo = this.parts.some(p => p.solo)
    const audible = (ch: number) => {
      const part = this.parts[ch - 1]!
      return !part.mute && (!solo || part.solo)
    }
    if (destination !== undefined) return audible(destination)
    return audible(this.primary(n)) || layers.some(audible)
  }
  protected onset(_track: number, step: number) {
    return step
  }
  /** When a step of the pattern sounds and when the next one does, in sixteenths with
   * swing from the bar line. Delays are not in it. */
  stepSpan(track: number, step: number) {
    return { start: this.onset(track, step), end: Math.min(this.length, this.onset(track, step + 1)) }
  }
  /** A private Piano Roll leaves the monitored path connected. */
  hearsInput(track: number) {
    const { feed, take } = this.routes[address(track)]!
    return !!feed && !replaces(take)
  }
  /** While a roll covers the steps of a track, other tracks can take Bar values that no
   * longer fit with them. The steps come back switched off then, so the roll can always go. */
  private parkSteps(track: number, routes: readonly TrackRouting[]) {
    if (!this.pxEnabled(track)) return
    try {
      this.stepCycle(this.span, { routes })
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      const stages = this.sourceStages(track).map(s => (s.id === 'px' ? { ...s, bypass: true } : s))
      this.sources[track - 1] = { active: null, patches: this.sources[track - 1]!.patches, stages }
    }
  }
  /** Adding parked steps must obey the same cycle limit as their first edit. */
  canEnablePx(track: number) {
    if (this.pxEnabled(track)) return true
    try {
      this.stepCycle(this.span, { source: { lane: track, state: { active: null, patches: {} } } })
      return true
    } catch (error) {
      if (error instanceof RangeError) return false
      throw error
    }
  }
  /** Whether PX is on this track, switched on or off. The cells of a PX that was
   * removed stay in the song until it comes back, and count for nothing. */
  hasPx(track: number, { stages } = this.sources[address(track)]!) {
    return !stages || stages.some(stage => stage.id === 'px')
  }
  pxEnabled(track: number, { stages } = this.sources[address(track)]!) {
    return !stages || stages.some(stage => stage.id === 'px' && !stage.bypass)
  }
  /** The sounding cells of one track over the whole cycle. A delay past the end
   * lands `late` laps on, at that lap's own time. Chosen bars have the cells that
   * land in them in the song, so a delay can bring one in from the bar before. */
  private grid(track: number, bypass = false) {
    const i = track - 1
    const source = this.playingSource(i)
    if (
      this.lite(track) ||
      !this.pxEnabled(track, source) ||
      (!bypass && source.active && !source.layer) ||
      replaces(this.routes[i]!.take) ||
      this.routes[i]!.feed
    )
      return []
    const tick = 15 / this.tempo
    const bank = this.banks[i]!
    const { steps, durationMs, baseNote } = this.row(track, bank.playing)
    const hits: { voice: number; late: number; step: Step; note: number; start: number; end: number }[] = []
    // A longer piano roll on another track repeats the patterns and never changes them.
    const { patternBars, selection } = this
    const cycle = selection?.cycle ?? this.bars
    const barTime = this.length * tick
    const seconds = cycle * barTime
    for (let bar = 0; bar < cycle; bar++) {
      const pass = bar % patternBars
      const offset = bar * this.length
      for (let j = 0; j < this.length * 2; j++) {
        const step = steps[j % this.length]!
        const { start: onset, end: next } = this.stepSpan(track, j)
        if (onset >= this.length) break
        if (!step.velocity || (pass - (step.shift ?? 0)) % (step.bar ?? 1)) continue
        const delay = (bank.delayMs + (step.delayMs ?? 0)) / 1000
        const due = (offset + onset) * tick + delay
        const late = Math.floor((due + 1e-9) / seconds)
        const wrap = late * seconds
        const start = Math.max(0, due - wrap)
        const gate = ((next - onset) * step.gate) / 100
        const end = durationMs
          ? start + (durationMs * (step.time ?? 1)) / 1000
          : (offset + onset + gate * (step.time ?? 1)) * tick + delay - wrap
        // It ends with its turn of the patterns, also where the song goes on.
        const sounds = Math.floor((due + 1e-9) / barTime) - late * cycle
        const turn = sounds + Math.min(cycle - sounds, patternBars - (sounds % patternBars))
        hits.push({
          voice: bar * 1024 + i * voiceCount * 2 + j,
          late,
          step,
          note: step.note + baseNote - 60,
          start,
          end: Math.min(turn * barTime, end),
        })
      }
    }
    if (!selection) return hits
    // Chosen bars can run on through more than one round of the song.
    const { first, bars } = selection
    const rounds = Array.from(
      { length: Math.floor((first + bars - 1) / cycle) - Math.floor(first / cycle) + 1 },
      (_, n) => Math.floor(first / cycle) + n,
    )
    return rounds.flatMap(round =>
      hits.flatMap(hit => {
        const moved = (round * cycle - first) * barTime
        const start = Math.max(0, hit.start + moved)
        const bar = Math.floor((hit.start + moved + 1e-9) / barTime)
        if (bar < 0 || bar >= bars) return []
        // A step comes only once in each bar, wherever its delay takes it.
        const voice = bar * 1024 + (hit.voice % 1024)
        return [{ ...hit, voice, late: Math.max(0, hit.late - round), start, end: hit.end + moved }]
      }),
    )
  }
  /** Keep a gate alive across bars even when the next step changes pitch.
   * The host carries notes that began before a cut. */
  private joinBars(track: number, plan: EventPlan, rows: GeneratorHit[][], active?: boolean[]) {
    let previous: GeneratorHit | undefined
    let end = this.sustained?.[track - 1]?.tied ? 0 : -1
    const tied = new Set<number>()
    plan.tiedBars.set(track, tied)
    return rows.map((row, bar) => {
      if (active && !active[bar]) {
        previous = undefined
        end = -1
        return row
      }
      const start = bar * this.length
      const first = row[0]
      if (first?.continuation && end === start && this.sourceBar(bar)) {
        tied.add(bar)
        if (previous) previous.length += first.length
        end += first.length
        row = row.slice(1)
      }
      if (!row.length) return row
      const last = row.at(-1)!
      // Preview and cached input rows may also be read by another channel.
      previous = { ...last }
      end = start + last.at + last.length
      return [...row.slice(0, -1), previous]
    })
  }
  /** `raw` reads the notes as written: also while muted, before transpose and velocity.
   * `bypass` leaves the generator out. */
  private prepared(i: number, plan: EventPlan, raw = false, bypass = false): Voiced[] {
    if (!raw && !this.enabled(i + 1, true)) return []
    const track = raw ? { transpose: 0, velocityScale: 100 } : this.outputs[i]!
    const { feed, take } = this.routes[i]!
    const tick = 15 / this.tempo
    const notes: Voiced[] = []
    const add = (
      voice: number,
      key: number,
      level: number,
      start: number,
      end: number,
      local?: LocalVoice & { gesture?: Gesture; source?: string },
    ) => {
      const note = key + track.transpose
      const velocity = Math.min(127, Math.round((level * track.velocityScale) / 100))
      if (!velocity || note < 0 || note > 127 || end <= start) return
      const hit: Voiced = { voice, note, velocity, start, end }
      if (local) Object.assign(hit, localVoice(local))
      if (local?.gesture) hit.gesture = local.gesture
      if (local?.source) hit[printed] = local.source
      notes.push(hit)
    }
    const source = this.playingSource(i)
    const routed = !bypass && this.generatorRoute(i + 1, source, plan)
    if (routed) {
      if (source.layer)
        for (const hit of this.prepared(i, plan, true, true))
          add(hit.voice, hit.note, hit.velocity, hit.start, hit.end, hit)
      const used = new Set(notes.map(hit => hit.voice))
      const rows = routed.map(row => row.notes)
      const lines = source.active === 'zillion' ? this.joinBars(i + 1, plan, rows) : rows
      lines.forEach((line, bar) => {
        for (const hit of line) {
          const at = bar * this.length + hit.at
          add(
            voiceAddress(used, i, at, hit.note),
            hit.note,
            hit.velocity,
            this.swung(at) * tick,
            this.swung(at + hit.length) * tick,
            hit,
          )
        }
      })
      return notes
    }
    if (take && sounding(take)) {
      const cycle = this.selection?.cycle ?? this.bars
      const turns = this.turns(take)
      const used = new Set<number>()
      // An export of chosen bars can open anywhere in the song and run past its end.
      for (let bar = 0; bar < this.bars; ) {
        const opens = this.sourceBar(bar)
        const count = Math.min(cycle - opens, this.bars - bar)
        const first = opens * this.length
        const last = first + count * this.length
        const moved = (bar - opens) * this.length
        for (let from = first - (first % take.length); from < last; from += take.length)
          for (const written of take.notes) {
            const { at: offset, length, note, velocity, late = 0 } = written
            const at = from + offset
            if (at < first || at >= last || this.lap * turns + from / take.length < late) continue
            const start = moved + at
            const end = moved + Math.min(cycle * this.length, at + length)
            // A generator can play the same pitch at the same instant. Give
            // new roll voices their own range after the track-offset voices.
            const voice = voiceAddress(used, take.position ? 3 * channelNumbers.length + i : i, start, note)
            const gesture = gestureOf(written)
            add(voice, note, velocity, this.swung(start) * tick, this.swung(end) * tick, {
              ...(gesture && { gesture }),
              ...(take.position ? { source: 'roll' } : written.source && { source: written.source }),
            })
          }
        bar += count
      }
      if (replaces(take)) return notes
    }
    if (feed) {
      const incoming = this.readTap(feed.source, feed.stage, plan)
      // A strip can listen to the same Post FX stream as MIDI To. Share
      // its parent slots, keeping a separate track ID for parallel layers.
      const slots =
        feed.stage === 'channel' && this.primary(i + 1) === i + 1
          ? this.sendSlots[feed.source - 1]!
          : this.feedSlots[i]!
      for (const hit of this.copies(incoming, slots, feedBase, i, plan))
        add(hit.voice, hit.note, hit.velocity, hit.start, hit.end, hit)
      return notes
    }
    if (!bypass && source.active) {
      const hits = this.generatorBars(i + 1, source)
      const before = this.beforeRecall
      const earlier =
        before && source !== before.sources[i] ? this.generatorBars(i + 1, before.sources[i]!) : hits
      const used = new Set<number>()
      const zillion: boolean[] = []
      const lines = Array.from({ length: this.bars }, (_, bar) => {
        const page = this.pageAt(bar)?.[i] ?? source
        zillion.push((before && bar < before.bars ? before.sources[i] : page)?.active === 'zillion')
        const rows = before && bar < before.bars ? earlier : hits
        // A long selection may contain many page turns. Read the chosen
        // page once for this bar, without generating the other bars again.
        return page === source
          ? (rows[bar] ?? rows[0]!)
          : generateForTrack(this, i + 1, page, this.sourceBar(bar), this.lap * this.bars)
      })
      const phrase = zillion.includes(true) ? this.joinBars(i + 1, plan, lines, zillion) : lines
      for (const [bar, line] of phrase.entries()) {
        const offset = bar * this.length
        for (const hit of line) {
          add(
            voiceAddress(used, i, offset + hit.at, hit.note),
            hit.note,
            hit.velocity,
            (offset + this.generatorOnset(hit.at)) * tick,
            this.swung(offset + hit.at + hit.length) * tick,
            take ? { ...hit, source: source.active } : hit,
          )
        }
      }
    }
    for (const { voice, late, step, note, start, end } of this.grid(i + 1, bypass)) {
      if (late <= this.lap)
        add(
          voice,
          note,
          step.velocity,
          start,
          end,
          step.releaseVelocity === undefined
            ? undefined
            : { gesture: { releaseVelocity: step.releaseVelocity } },
        )
    }
    return notes
  }

  private trackEffects(i: number, pre: Voiced[], fromSong: readonly Hit[] | undefined) {
    const change = onSong(this.clockOfSong, seconds => hit => applyMidiEffects(this.racks[i]!, hit, seconds))
    const post = pre.flatMap(source => {
      const hit = change(source)
      return hit ? [{ ...source, ...hit }] : []
    })
    post.push(...this.movedIn(fromSong, 2 * channelNumbers.length + i, change))
    return post
  }
  private lane(track: number, plan: EventPlan): Lane {
    const saved = plan.tracks.get(track)
    if (saved) return saved
    const i = address(track)
    const pre = this.prepared(i, plan)
    const post = this.trackEffects(i, pre, this.sustained?.[i]?.track)
    const lane: Lane = { pre, post }
    // prepared has already realized the requested tap. Keep timed automation
    // independent of note count, including on a controller-only input.
    const { feed } = this.routes[i]!
    if (feed && this.enabled(track, true) && this.hearsInput(track)) {
      const { source, stage } = feed
      const controls =
        stage === 'channel'
          ? !this.parts[source - 1]!.mute && plan.outputs.get(source)?.score?.controls
          : stage === 'channel-pre'
            ? plan.controllers.get(source)
            : plan.tracks.get(source)?.controls
      if (controls && controls.length) lane.controls = controls
    }
    plan.tracks.set(track, lane)
    return lane
  }
  /** Notes from the rest of the song that a stage moves into the chosen bars. They get
   * voices in a `lane` of their own, see voiceAddress. */
  private movedIn(notes: readonly Hit[] | undefined, lane: number, change: ReturnType<typeof onSong>) {
    const tick = 15 / this.tempo
    const used = new Set<number>()
    return aroundBars(this.clockOfSong, notes).flatMap((hit: OwnedHit): Voiced[] => {
      const { at, length, note, velocity } = hit
      const out = change({ start: at * tick, end: (at + length) * tick, note, velocity })
      if (!out) return []
      const voice = voiceAddress(used, lane, out.start / tick, out.note)
      const gesture = gestureOf(hit)
      return [
        {
          ...out,
          voice,
          ...localVoice(hit),
          ...(gesture && { gesture }),
          ...(hit[printed] && { [printed]: hit[printed] }),
        },
      ]
    })
  }
  /** Stable ownership across parallel paths, even if a preceding note disappears. */
  private copies(incoming: Voiced[], slots: Map<number, number>, base: number, i: number, plan: EventPlan) {
    const limit = 512 * this.bars
    let active = incoming
    if (incoming.length > limit) {
      // Keep the later bars even when an earlier contributor fills a bar.
      const counts = Array<number>(this.bars).fill(0)
      active = incoming.filter(hit => {
        const bar = Math.min(this.bars - 1, Math.floor((hit.start * this.bars) / this.seconds))
        return counts[bar]!++ < 512
      })
      plan.dropped.set(i + 1, incoming.length - active.length)
    }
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
      return { ...hit, voice: base + i * routeSize + slot }
    })
  }
  /** Effective MIDI To, shared by the transport and live keys. */
  sendTo(channel: number) {
    if (this.parts[address(channel)]!.mute || this.instrumentChannels.has(channel)) return undefined
    const { to } = this.routes[channel - 1]!
    // Notes drawn over the input that this same send feeds play in its place.
    return to && replaces(this.routes[to - 1]!.take) && this.sharedInput(to) === channel ? undefined : to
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
  // The PX playhead and automation follow the tracks feeding a soloed
  // channel. Through buses carry the sender but keep their own tracks quiet.
  private soloTracks() {
    const plan = this.plan()
    if (plan.soloTracks) return plan.soloTracks
    const tracks = new Set<number>()
    const channels = new Set<number>()
    const track = (n: number) => {
      if (tracks.has(n) || !this.enabled(n, true)) return
      tracks.add(n)
      const { feed } = this.routes[n - 1]!
      if (!feed || !this.hearsInput(n)) return
      if (feed.stage === 'pre' || feed.stage === 'post') track(feed.source)
      else channel(feed.source, feed.stage === 'channel-pre')
    }
    const channel = (n: number, pre = false) => {
      if (channels.has(n) || (!pre && this.parts[n - 1]!.mute)) return
      channels.add(n)
      for (const source of channelNumbers) {
        if (this.primary(source) === n || this.layers[source - 1]!.includes(n)) track(source)
        if (this.sendTo(source) === n) channel(source)
      }
    }
    for (const n of channelNumbers) if (this.parts[n - 1]!.solo) channel(n)
    plan.soloTracks = tracks
    return tracks
  }
  /** The strip processing the track's input, also used by the visible rack. */
  primary(track: number) {
    return this.routes[track - 1]!.feed?.onStrip ? track : this.outputs[track - 1]!.channel
  }
  /** Whether the notes of a track play on a channel. */
  playsInto(track: number, n: number) {
    return this.primary(track) === n || this.layers[address(track)]!.includes(n)
  }
  /** Default lane for adding a device. An installed device keeps its own lane. */
  rollTrack(n: number) {
    return this.primary(n) === n ? n : channelNumbers.find(t => this.primary(t) === n)
  }
  /** The channel whose MIDI To is also what this one listens to. It counts once. */
  sharedInput(n: number) {
    const feed = this.routes[address(n)]!.feed
    return feed?.stage === 'channel' && (feed.onStrip || this.outputs[n - 1]!.channel === n)
      ? feed.source
      : undefined
  }
  /** Parallel sends and track taps hear only the sources on this lane.
   * Each receiving channel runs its own processors after the split. */
  private splitLane(track: number, plan: EventPlan): Lane & { inputs?: Record<string, readonly Hit[]> } {
    const saved = plan.layers.get(track)
    if (saved) return saved
    const base = this.lane(track, plan)
    const i = track - 1
    if (!this.enabled(track, true)) return base
    if (!this.lite(track) && !this.playingSource(i).stages?.some(s => s.id !== 'px' && !s.bypass)) {
      if (!this.overlays(track) || !sounding(this.routes[i]!.take)) return base
      // Match the main strip's stable order for simultaneous attacks, even
      // when there is no generator to run on a parallel track or tap.
      const stages = this.orderedStages(track, this.primary(track))!.toSorted(sourceOrder)
      const ordered = (notes: Voiced[]) => {
        const groups = this.rollGroups(track, stages, notes)
        return [...(groups.get(undefined) ?? []), ...stages.flatMap(s => groups.get(s.id) ?? [])].sort(
          (a, b) => a.start - b.start,
        )
      }
      const lane = { ...base, pre: ordered(base.pre), post: ordered(base.post) }
      plan.layers.set(track, lane)
      return lane
    }
    const inputs: Record<string, readonly Hit[]> = {}
    // As on the main channel, filter incoming notes before a follower
    // transforms them. Never filter the follower's output a second time.
    const pre = this.sourceNotes(track, plan, base.pre, 'pre', inputs)
    const post = this.sourceNotes(track, plan, base.post, 'post', inputs)
    const result = { ...base, pre, post, inputs }
    plan.layers.set(track, result)
    return result
  }
  // Legacy Note Water Motel used a pulse on a blank pattern, but transformed
  // real PX strikes. Only promote that second case on the first roll edit.
  private followsPattern(track: number) {
    const { active, patches } = this.playingSource(track - 1)
    return (
      active === 'notemotel' &&
      !!patches[active]?.stepSource &&
      !this.routes[track - 1]!.feed &&
      this.row(track, this.playingSlot(track))
        .steps.slice(0, this.length)
        .some(step => step.velocity)
    )
  }
  private writtenLane(track: number, plan: EventPlan) {
    const i = track - 1
    const source = this.playingSource(i)
    const { stages } = source
    // A single follower can sit directly on the lane. Edit its incoming
    // strikes too, so it never plays its own output a second time.
    const pre = this.prepared(i, plan, true, readsRoll(source) || this.followsPattern(track))
    const strikes = this.sourceNotes(track, plan, pre, 'raw')
    if (stages?.length && this.routes[i]!.feed) for (const hit of strikes) hit[printed] ??= rollInput
    return strikes
  }
  private sourceNotes(
    track: number,
    plan: EventPlan,
    pre: Voiced[],
    mode: 'raw' | 'pre' | 'post',
    inputs?: Record<string, readonly Hit[]>,
  ) {
    const i = track - 1
    const stages = this.orderedStages(track, this.primary(track))
    if (!stages?.some(s => !s.bypass && (s.id === 'px' ? this.lite(track) : s.id !== 'roll'))) return pre
    const placed = this.rollGroups(track, stages, pre)
    let score: Score = this.scoreInput(track, placed.get(undefined) ?? [], plan)
    for (const stage of stages.toSorted(sourceOrder)) {
      const cells = placed.get(stage.id)
      if (cells?.length)
        score = {
          ...score,
          notes: [...score.notes, ...this.scoreInput(track, cells, plan).notes].sort((a, b) => a.at - b.at),
        }
      if (stage.bypass || stage.id === 'roll') continue
      if (stage.id === 'px') {
        if (this.lite(track) && !replaces(this.routes[i]!.take)) score = this.playLite(track, score, mode)
        continue
      }
      // The editor owns the strikes that feed a follower, not a recording
      // of its output that the follower would then transform once more.
      if (
        mode === 'raw' &&
        this.sources[i]!.patches[stage.id]?.stepSource &&
        !this.emptyPulse(track, stage.id)
      )
        continue
      const input = mode + ':' + stage.id
      if (inputs) inputs[input] = score.notes
      if (score.part) {
        const around = aroundBars(score, this.sustained?.[i]?.split?.[input])
        score = { ...score, held: around.filter(h => h.at < -1e-9 && h.at + h.length > 1e-9) }
      }
      score = this.runGenerator(track, stage, score, mode, plan, this.sustained?.[i]?.split?.[input])
    }
    return this.voices(score, i)
  }
  private merged(n: number, plan: EventPlan, beforeDevices = false) {
    const cache = beforeDevices ? plan.channelInputs : plan.inputs
    const saved = cache.get(n)
    if (saved) return saved
    const through = !this.parts[n - 1]!.solo && plan.soloPath?.has(n) ? plan.soloPath : undefined
    // The same Post FX connection can be selected from either end. Keep
    // the monitored lane's transpose and effects, even during sender solo.
    const shared = this.sharedInput(n)
    const monitored = this.hearsInput(n) ? shared : undefined
    const controls: Control[] = []
    const collect = (events?: readonly Control[]) => {
      if (!events) return
      for (const c of events) if (!stripControllers.includes(c.cc)) controls.push(c)
    }
    const input = channelNumbers.flatMap(track => {
      const i = track - 1
      if (through && !(i + 1 === n && monitored && through.has(monitored) && this.sendTo(monitored) === n))
        return []
      // A mixer input belongs to the receiving strip even when its local PX
      // pattern is assigned elsewhere. Preserve PX-level subscriptions.
      if (this.primary(track) !== n && !this.layers[i]!.includes(n)) return []
      const isolate = beforeDevices || this.primary(track) !== n
      // A soloed sender may still drive a follower on the receiving strip.
      // Remove the local notes before that transformation, while their owner
      // is known. Generated and time-shifted input can have new voice IDs.
      const lane = isolate && !through ? this.splitLane(track, plan) : this.lane(track, plan)
      collect(lane.controls)
      const notes = !isolate
        ? (this.rollGroups(track, this.orderedStages(track, n), lane.post).get(undefined) ?? [])
        : through
          ? this.sourceNotes(
              track,
              plan,
              lane.post.filter(hit => hit[printed] !== 'roll'),
              'post',
            )
          : lane.post
      if (!monitored || track !== n) return notes
      // Keep the MIDI To identity across input edits, even when the
      // listener was connected first. Pitch and timing still come from FX.
      const offset = sendBase + (monitored - 1) * routeSize - (feedBase + i * routeSize)
      const first = feedBase + i * routeSize
      return notes.map(hit =>
        hit.voice >= first && hit.voice < first + routeSize ? { ...hit, voice: hit.voice + offset } : hit,
      )
    })
    for (const source of channelNumbers) {
      if (source === shared || this.sendTo(source) !== n || (through && !through.has(source))) continue
      const { notes, score } = this.processed(source, plan)
      collect(score?.controls)
      input.push(...this.copies(notes, this.sendSlots[source - 1]!, sendBase, source - 1, plan))
    }
    if (controls.length) {
      // Allow each bar its own budget, even on a bus with several senders.
      const count = Array<number>(this.bars).fill(0)
      const events = controls
        .sort((a, b) => a.at - b.at)
        .filter(c => {
          const bar = Math.floor(c.at / this.length)
          return bar >= 0 && bar < count.length && ++count[bar]! <= 1024
        })
      plan.controllers.set(n, events)
    }
    cache.set(n, input)
    return input
  }
  private scoreInput(n: number, input: Voiced[], plan: EventPlan): LapScore {
    const tick = 15 / this.tempo
    const notes = input.map(hit => ({
      at: onBarLine(hit.start / tick, this.length),
      length: (hit.end - hit.start) / tick,
      note: hit.note,
      velocity: hit.velocity,
      ...localVoice(hit),
      ...hit.gesture,
      [origin]: hit.voice,
    }))
    return {
      notes,
      length: this.length * this.bars,
      bars: this.bars,
      tempo: this.tempo,
      channel: n,
      controls: plan.controllers.get(n) ?? [],
      expression: this.parts[n - 1]!.expression,
      ...(this.lap !== Infinity && this.delayed?.inputs
        ? { [readStrikes]: this.delayed.inputs.read(n, this.lap, this.planning) }
        : {}),
      ...(this.selection && {
        part: {
          first: this.selection.first % this.selection.cycle,
          cycle: this.selection.cycle,
          laps: this.sustained![n - 1]!.laps,
          song: this.sustained![n - 1]!.inputs,
          controls: this.sustained![n - 1]!.controls,
        },
      }),
      // Only a song with a device that wraps, or a delayed note, has a lap 0 of its own.
      ...(this.lap === 0 && chainWraps(this.chains[n - 1]!) ? { first: true as const } : {}),
    }
  }
  // Note Water Motel uses its pulse when the track has never had any input.
  // A rest, a PX that is switched off, a filtered signal and a deliberately
  // silent take must stay silent. The cells of a removed PX are no input.
  private emptyPulse(lane: number, id: string) {
    if (id !== 'notemotel') return false
    const { take } = this.routes[lane - 1]!
    const stages = this.playingSource(lane - 1).stages ?? this.sourceStages(lane)
    return (
      !replaces(take) &&
      !this.rollBefore(lane, id) &&
      !this.reached(lane) &&
      stages.every(s => s.id === 'px' || (s.id === id && !s.after)) &&
      !(
        stages.some(s => s.id === 'px') &&
        this.row(lane, this.playingSlot(lane))
          .steps.slice(0, this.length)
          .some(step => step.velocity)
      )
    )
  }
  private rollBefore(lane: number, id: string) {
    const roll = this.rollStage(lane)
    if (!roll || !this.routes[lane - 1]!.take?.active) return false
    const other = this.sourceStages(lane).find(s => s.id === id)
    return !!other && sourceOrder(roll, other) < 0
  }
  private stageInput(state: GeneratorState, notes: readonly Hit[], history?: readonly Hit[]) {
    return this.drivenBars(
      state,
      notes.map(hit => {
        const { at, length, note, velocity } = hit
        const start = this.unswung(at)
        return {
          at: start,
          length: this.unswung(at + length) - start,
          note,
          velocity,
          ...localVoice(hit as Hit & LocalVoice),
          ...gestureOf(hit),
        }
      }),
      true,
      history,
    )
  }
  /** Project source positions into the processing order without writing virtual
   * device IDs to the audio chain. The rack, meters and playback use this order. */
  private orderedStages(lane: number, n: number): GeneratorStage[] | undefined {
    const roll = this.rollStage(lane)
    if (roll) return [...this.sourceStages(lane), roll]
    return this.orderedSources(lane, n)
  }
  private orderedSources(lane: number, n: number): GeneratorStage[] | undefined {
    const { stages } = this.playingSource(lane - 1)
    if (stages) return this.ranked(lane, stages)
    if (this.lite(lane)) return this.sourceStages(lane)
    // A second PX playing into a positioned chain is a row even before
    // anyone moves it. Its first bypass must not move it past a follower.
    if (!channelNumbers.some(l => this.primary(l) === n && this.playingSource(l - 1).stages?.length)) return
    if (this.usesPx(lane)) return [{ id: 'px', after: 0, rank: 0 }]
  }
  /** A printed phrase must re-enter at its source. Inserting the entire
   * roll at the front sends later sources through earlier processors. */
  private rollGroups(track: number, stages: readonly GeneratorStage[] | undefined, notes: Voiced[]) {
    const groups = new Map<string | undefined, Voiced[]>()
    const { feed, take } = this.routes[track - 1]!
    // Incoming MIDI enters before the chain. PX, implicit generators and
    // the roll join only at their own rows, even after the lane rack moves a note.
    const drawn = this.printedSources(track)
    const first =
      !stages || (feed && !replaces(take))
        ? undefined
        : !replaces(take) || stages.some(s => s.id === 'px')
          ? 'px'
          : stages.toSorted(sourceOrder).find(s => drawn.includes(s.id))?.id
    if (!stages || !take) return groups.set(first, notes)
    // Implicit PX and generator voices used to enter together at the front.
    // Preserve that ordering for chords and last-note-priority instruments.
    const implicit = !replaces(take) && !this.orderedSources(track, this.primary(track))
    for (const hit of notes) {
      const source = hit[printed]
      const id = source === rollInput || (implicit && source !== 'roll') ? undefined : (source ?? first)
      const row = groups.get(id) ?? []
      row.push(hit)
      groups.set(id, row)
    }
    return groups
  }
  private positioned(n: number) {
    const main = this.sourceOn(n)
    return channelNumbers
      .toSorted((a, b) => Number(b === main) - Number(a === main))
      .flatMap(lane =>
        this.primary(lane) === n
          ? (this.orderedStages(lane, n) ?? []).map(stage => ({
              lane,
              stage,
              key: sourceKey(lane, stage.id),
            }))
          : [],
      )
  }
  noteOrder(n: number, ids = this.chains[address(n)]!.order, sources = this.positioned(n)) {
    const rows = sources.toSorted((a, b) => sourceOrder(a.stage, b.stage))
    const order: string[] = []
    let count = 0,
      index = 0
    const insert = () => {
      while (index < rows.length && rows[index]!.stage.after <= count) order.push(rows[index++]!.key)
    }
    insert()
    for (const id of ids) {
      order.push(id)
      if (processesMidi(id)) {
        count++
        insert()
      }
    }
    while (index < rows.length) order.push(rows[index++]!.key)
    return order
  }
  private pipeline(n: number, plan: EventPlan) {
    const chain = this.chains[n - 1]!
    const rows = this.positioned(n)
    if (!rows.length) return { chain, stages: undefined }
    const stages = new Map<string, (score: Score) => Score>()
    const groups = new Map<number, ReturnType<StepSequence['rollGroups']>>()
    for (const { lane, stage, key } of rows)
      stages.set(key, score => {
        if (!this.enabled(lane, true)) return score
        // A soloed sender still passes through input-driven devices on the
        // receiving channel. Only that channel's own patterns go quiet.
        const through = !this.parts[n - 1]!.solo && plan.soloPath?.has(n)
        const follows = this.sources[lane - 1]!.patches[stage.id]?.stepSource
        if (!through && !groups.has(lane))
          groups.set(lane, this.rollGroups(lane, this.orderedStages(lane, n), this.lane(lane, plan).post))
        const placed = groups.get(lane)?.get(stage.id)
        if (placed?.length) {
          const cells = this.scoreInput(n, placed, plan)
          score = { ...score, notes: [...score.notes, ...cells.notes].sort((a, b) => a.at - b.at) }
        }
        if (stage.bypass || stage.id === 'roll' || (through && !follows)) return score
        if (stage.id === 'px') {
          if (this.lite(lane) && !replaces(this.routes[lane - 1]!.take))
            return this.playLite(lane, score, 'post')
          return score
        }
        // Its notes came from prepared() with the original per-track voice IDs.
        if (this.playingSource(lane - 1).active === stage.id) return score
        return this.runGenerator(lane, stage, score, 'post', plan)
      })
    return { chain: { ...chain, order: this.noteOrder(n, chain.order, rows) }, stages }
  }
  /** PX19Lite reads note-ons at this point in the chain.
   * The transport supplies sixteenths. Only the device's subdivision and
   * loop length determine which of its sixteen cells is due. */
  private playLite(track: number, score: Score, mode: 'post' | 'pre' | 'raw'): Score {
    const lite = this.lite(track)!
    const i = track - 1
    const { transpose, velocityScale } =
      mode === 'raw' ? { transpose: 0, velocityScale: 100 } : this.outputs[i]!
    const ms = 15000 / this.tempo
    const spacing = 16 / lite.clock
    const offset = (this.selection?.first ?? 0) * this.length
    const input = lite.input === 'Off' ? [] : score.notes.filter(hit => hit.velocity > 0)
    const first = Math.max(0, Math.ceil((offset - 255 / ms) / spacing - 1e-9))
    const last = Math.ceil((offset + score.length) / spacing - 1e-9)
    const pending: { at: number; index: number; slot: number; velocity: number }[] = []
    let slot = this.playingSlot(track)
    let shift = 0
    let scale = 1
    let next = 0
    const consume = (at: number) => {
      while (next < input.length && input[next]!.at <= at + 1e-9) {
        const key = input[next++]!
        if (lite.input === 'Pattern') {
          if (key.note >= 60 && key.note <= 75) slot = key.note - 60
        } else {
          shift = key.note - 60
          scale = key.velocity / 100
        }
      }
    }
    for (let step = first; step < last; step++) {
      const index = step % lite.length
      const loop = Math.floor(step / lite.length)
      const at = this.swung(step * spacing - offset)
      consume(at)
      const cell = this.row(track, slot).steps[index]!
      if (!cell.velocity || (loop - (cell.shift ?? 0)) % (cell.bar ?? 1)) continue
      const due = at + (cell.delayMs ?? 0) / ms
      if (due < 0) continue
      const late = Math.floor(due / score.length)
      if (late && (this.selection || late > this.lap)) continue
      pending.push({ at: due - late * score.length, index, slot, velocity: cell.velocity })
    }
    // A delayed attack retains the slot address and velocity. The latest
    // transpose and level are read when the note actually sounds.
    next = 0
    shift = 0
    scale = 1
    const notes: OwnedHit[] = []
    const lastPitch = new Map<number, Hit>()
    const used = new Set<number>()
    for (const hit of pending.sort((a, b) => a.at - b.at)) {
      consume(hit.at)
      const cell = this.row(track, hit.slot).steps[hit.index]!
      const note = lite.base + cell.note - 60 + shift + transpose
      if (note < 0 || note > 127) continue
      const level = Math.max(1, Math.min(127, Math.trunc(hit.velocity * scale)))
      const velocity = Math.min(127, Math.round((level * velocityScale) / 100))
      if (!velocity) continue
      const duration = Math.max(5, Math.trunc(Math.max(0, lite.time + (cell.durationOffset ?? 0)) ** 1.4))
      const previous = lite.mono ? notes.at(-1) : lastPitch.get(note)
      if (previous && previous.at + previous.length > hit.at) previous.length = hit.at - previous.at
      const strike: OwnedHit = {
        at: hit.at,
        note,
        velocity,
        length: duration / ms,
        [origin]: voiceAddress(used, 4 * channelNumbers.length + i, hit.at, note),
      }
      notes.push(strike)
      lastPitch.set(note, strike)
    }
    const audible = notes.filter(hit => hit.length > 0)
    if (mode !== 'post' || this.racks[i]!.bypass) return { ...score, notes: audible }
    const change = onSong(this.clockOfSong, seconds => hit => applyMidiEffects(this.racks[i]!, hit, seconds))
    const post = audible.flatMap(hit => {
      const applied = change({
        ...hit,
        start: (hit.at * ms) / 1000,
        end: ((hit.at + hit.length) * ms) / 1000,
      })
      if (!applied) return []
      return [
        {
          ...hit,
          at: (applied.start * 1000) / ms,
          length: ((applied.end - applied.start) * 1000) / ms,
          note: applied.note,
          velocity: applied.velocity,
        },
      ]
    })
    return { ...score, notes: post }
  }
  private runGenerator(
    lane: number,
    stage: GeneratorStage,
    score: Score,
    mode: 'post' | 'pre' | 'raw',
    plan: EventPlan,
    stageHistory?: readonly Hit[],
  ): Score {
    const i = lane - 1
    const id = stage.id
    const { transpose, velocityScale } =
      mode === 'raw' ? { transpose: 0, velocityScale: 100 } : this.outputs[i]!
    const notes: Hit[] = stage.layer ? [...score.notes] : []
    const current = this.sources[i]!
    if (this.printedSources(lane).includes(id) && (!current.patches[id]?.stepSource || id === 'notemotel'))
      return score
    const history =
      id === 'zillion' && score.part ? (stageHistory ?? score.part.song?.[sourceKey(lane, id)]) : undefined
    const input = !history && carriesInput(id) && score.held ? [...score.held, ...score.notes] : score.notes
    // PX, monitored notes and preceding stages already passed the track
    // rack. Apply it only to newly introduced independent voices here.
    const rack = this.racks[i]!
    const change =
      mode === 'post' && !rack.bypass
        ? onSong(this.clockOfSong, seconds => hit => applyMidiEffects(rack, hit, seconds))
        : undefined
    const tick = 15 / this.tempo
    const pattern: Hit[] = []
    let previous: GeneratorState['patches'][string]
    let driven: DrivenRow[] | undefined
    const lines = Array.from({ length: this.bars }, (_, bar) => {
      const earlier = this.beforeRecall
      const page =
        this.pageAt(bar)?.[i] ?? (earlier && bar < earlier.bars ? earlier.sources[i] : current) ?? current
      const { patches } = this.playingGenerator(lane, page)
      const state = { active: id, patches }
      // A different device can turn its page on every bar. Divide this
      // input again only when the follower's own patch changes.
      if (previous !== page.patches[id]) {
        driven =
          patches[id]?.stepSource && (input.length || !this.emptyPulse(lane, id))
            ? this.stageInput(state, input, history)
            : undefined
        previous = page.patches[id]
      }
      return {
        notes: driven ? driven[bar]!.notes : generate(state, this.length, undefined, this.sourceBar(bar)),
        driven: !!driven,
      }
    })
    const rows = lines.map(row => row.notes)
    const phrase = id === 'zillion' ? this.joinBars(lane, plan, rows) : rows
    for (const [bar, line] of phrase.entries()) {
      const { driven } = lines[bar]!
      for (const hit of line) {
        const start = bar * this.length + hit.at
        const at = onBarLine(this.swung(start), this.length)
        const note = hit.note + (driven ? 0 : transpose)
        // A follower normally keeps its input's scaled velocity. Trillionaire
        // uses incoming pitches but generates an independent velocity.
        const velocity =
          driven && id !== 'zillion'
            ? hit.velocity
            : Math.min(127, Math.round((hit.velocity * velocityScale) / 100))
        if (note < 0 || note > 127 || !velocity) continue
        const end = this.swung(start + hit.length)
        if (end * tick <= at * tick) continue
        const strike = {
          at,
          length: end - at,
          note,
          velocity,
          ...localVoice(hit),
          ...gestureOf(hit),
          ...hit.gesture,
          ...(mode === 'raw' && { [printed]: id }),
        }
        if (change && !driven) pattern.push(strike)
        else notes.push(strike)
      }
    }
    if (change) {
      const key = sourceKey(lane, id)
      // Track timing may pull an attack across either edge of a selection.
      if (rack.offsetMs) plan.patterns.set(key, pattern)
      const outside = rack.offsetMs ? aroundBars(score, this.sustained?.[i]?.patterns.get(key)) : []
      for (const hit of [...pattern, ...outside]) {
        const out = change({
          start: hit.at * tick,
          end: (hit.at + hit.length) * tick,
          note: hit.note,
          velocity: hit.velocity,
        })
        if (out)
          notes.push({
            ...hit,
            at: onBarLine(out.start / tick, this.length),
            length: (out.end - out.start) / tick,
            note: out.note,
            velocity: out.velocity,
          })
      }
    }
    return { ...score, notes: notes.sort((a, b) => a.at - b.at) }
  }
  private voices(score: Score, lane: number) {
    const notes: Voiced[] = []
    const tick = 15 / this.tempo
    const clock = this.clockOfSong
    const assigned = new Set<number>()
    score.notes.forEach((hit: OwnedHit) => {
      // A passthrough keeps its source owner, even when another contributor
      // disappears. A generated note or extra child gets its own paired ID.
      const parent = hit[origin]
      const voice =
        parent !== undefined && !assigned.has(parent)
          ? parent
          : voiceAddress(assigned, lane, hit.at, hit.note)
      assigned.add(voice)
      const start = hit.at * tick,
        end = Math.min(songEnd(clock, hit.at) * tick, (hit.at + hit.length) * tick)
      if (end > start) {
        const gesture = gestureOf(hit)
        notes.push({
          start,
          end,
          note: hit.note,
          velocity: hit.velocity,
          voice,
          ...(hit[printed] && { [printed]: hit[printed] }),
          ...localVoice(hit),
          ...(gesture && { gesture }),
        })
      }
    })
    return notes
  }
  private processed(n: number, plan: EventPlan) {
    const saved = plan.outputs.get(n)
    if (saved) return saved
    const index = address(n)
    const { chain, stages } = this.pipeline(n, plan)
    const input = this.merged(n, plan)
    let notes: Voiced[] = []
    let score: Score | undefined
    if (
      this.midiModulation(n) ||
      plan.controllers.has(n) ||
      input.some(h => h.gesture) ||
      // Timing can bring in the only expressive note from an adjacent bar.
      // Keep the whole song's processing path even if the selection is empty.
      this.sustained?.[index]?.song ||
      chain.order.some(id => !basicModel(id) && !chain.bypassed.includes(id))
    ) {
      score = processChain(
        chain,
        this.scoreInput(n, input, plan),
        undefined,
        stages,
        undefined,
        this.midiModulation(n),
      )
      if (this.sustained) score = { ...score, held: this.sustained[index]!.output }
      notes = this.voices(score, channelNumbers.length + index)
    } else {
      // Work in seconds, one hit at a time, to retain exact retrigger ties.
      const process = onSong(this.clockOfSong, seconds => midiProcessor(chain, seconds))
      for (const hit of input) {
        const out = process(hit)
        if (out) notes.push({ ...out, voice: hit.voice, ...localVoice(hit) })
      }
      // The first device gets the notes of the channel, and here all of them work at once.
      const id = chain.order.find(id => !chain.bypassed.includes(id))
      const song = id && this.sustained?.[index]?.inputs[id]
      if (song) notes.push(...this.movedIn(song, channelNumbers.length + index, process))
    }
    const result = { notes, score }
    plan.outputs.set(n, result)
    return result
  }
  private eventPlan: EventPlan | undefined
  private plan() {
    if (this.eventPlan?.revision !== this.noteVersion || this.eventPlan.lap !== this.lap) {
      this.eventPlan = {
        revision: this.noteVersion,
        lap: this.lap,
        // Changing laps keeps just the encoded packets. Previewing a recall
        // swaps out the whole plan, including this cache, until the read ends.
        schedules: this.eventPlan?.revision === this.noteVersion ? this.eventPlan.schedules : new Map(),
        soloPath: this.soloPath(),
        tracks: new Map(),
        tiedBars: new Map(),
        layers: new Map(),
        patterns: new Map(),
        channelInputs: new Map(),
        inputs: new Map(),
        controllers: new Map(),
        outputs: new Map(),
        dropped: new Map(),
        written: new Map(),
      }
    }
    return this.eventPlan
  }
  channelAudible(n: number) {
    const part = this.parts[address(n)]!
    return !part.mute && (this.plan().soloPath?.has(n) ?? true)
  }
  private readTap(source: number, stage: TapStage, plan: EventPlan): Voiced[] {
    if (stage === 'channel-pre') return this.merged(source, plan, true)
    // A listener can pull Post FX before the source's solo output switch.
    if (stage === 'channel')
      return this.parts[address(source)]!.mute ? [] : this.processed(source, plan).notes
    if (stage !== 'pre' && stage !== 'post') throw RangeError('Unknown MIDI tap')
    return this.splitLane(source, plan)[stage]
  }
  /** Notes from before the chosen bars, as they leave a channel. Never a source of
   * another channel, whose own ones have been read already. */
  private voicesHeld(n: number) {
    return this.past(n).flatMap(hit => (hit.end > 1e-9 ? [{ ...hit, start: 0, age: -hit.start }] : []))
  }
  /** What a channel plays in the song before the chosen bars. In seconds from their start,
   * so every note begins below zero, and one that ends above it is still down there. */
  past(n: number): readonly Voiced[] {
    return (!this.parts[address(n)]!.mute && this.sustained?.[n - 1]?.past) || []
  }
  tap(source: number, stage: TapStage): (TapNote & LocalVoice)[] {
    if (stage === 'channel' && !this.channelAudible(source)) return []
    const held = stage === 'channel' ? this.voicesHeld(source) : []
    return [...held, ...this.heard(this.readTap(source, stage, this.plan()))]
      .map(hit => ({
        start: hit.start,
        end: hit.end,
        note: hit.note,
        velocity: hit.velocity,
        ...(hit.gesture?.releaseVelocity !== undefined && { releaseVelocity: hit.gesture.releaseVelocity }),
        ...localVoice(hit),
      }))
      .sort((a, b) => a.start - b.start)
  }
  droppedNotes(track: number) {
    const plan = this.plan()
    this.lane(track, plan)
    return plan.dropped.get(track) ?? 0
  }
  /** Snapshot every device meter in a single pass through the channel.
   * Keep only the timing and velocity of each note, in seconds like tap(). */
  chainVelocities(n: number) {
    address(n)
    const plan = this.plan()
    const { chain, stages } = this.pipeline(n, plan)
    const input = this.scoreInput(n, this.merged(n, plan), plan)
    const tick = 15 / this.tempo
    const taps = new Map<string | undefined, Omit<TapNote, 'note'>[]>()
    // Bypassed and audio-only devices pass their note list through unchanged.
    let last: Score['notes'] | undefined
    let row: Omit<TapNote, 'note'>[]
    const capture = (id: string | undefined, score: Score) => {
      const heard = this.heardScore(score).notes
      if (heard !== last) {
        last = heard
        row = heard.map(({ at, length, velocity }) => ({
          start: at * tick,
          end: (at + length) * tick,
          velocity,
        }))
      }
      taps.set(id, row)
    }
    capture(undefined, processChain(chain, input, undefined, stages, capture, this.midiModulation(n)))
    return taps
  }
  score(n: number, before?: string): SequenceScore {
    address(n)
    const plan = this.plan()
    const output = before === undefined ? this.processed(n, plan).score : undefined
    if (output) return structuredClone(this.heardScore(output))
    const { chain, stages } = this.pipeline(n, plan)
    const input = this.scoreInput(n, this.merged(n, plan), plan)
    return structuredClone(
      this.heardScore(processChain(chain, input, before, stages, undefined, this.midiModulation(n))),
    )
  }
  /** SDK clients own their packets, including the bytes and gesture curves. */
  messages(stage: MidiStage = 'output'): MidiEvent[] {
    return this.midiSchedule(stage).events.map<MidiEvent>(event => ({
      ...event,
      bytes: [...event.bytes],
      ...(event.gesture && { gesture: structuredClone(event.gesture) }),
    }))
  }
  /** Encode once for the local receivers, meters, gates and pulse clock. */
  midiSchedule(stage: MidiStage = 'output'): MidiSchedule {
    const plan = this.plan()
    const { schedules, lap } = plan
    const saved = schedules.get(lap) ?? {}
    const cached = saved[stage]
    const version = this.scheduleVersion
    if (cached) {
      if (cached.version !== version) {
        cached.schedule = remix(cached.schedule, this)
        cached.version = version
      }
      return cached.schedule
    }
    const events: MidiEvent[] = []
    const tick = 15 / this.tempo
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
      const notes: (Voiced & { age?: number })[] = output
        ? [...this.voicesHeld(n), ...this.heard(output.notes)]
        : this.heard(this.merged(n, plan, true))
      const release = releases(notes)
      for (const hit of notes) {
        const { start, note, velocity, voice: sourceVoice, age } = hit
        // A layer must release independently of its primary destination.
        const voice = sourceVoice * channelNumbers.length + channel
        events.push(
          {
            seconds: start,
            voice,
            bytes: [0x90 | channel, note, velocity],
            ...localVoice(hit),
            ...(hit.gesture && { gesture: structuredClone(hit.gesture) }),
            ...(age && { age }),
          },
          { seconds: release(hit), voice, bytes: [0x80 | channel, note, hit.gesture?.releaseVelocity ?? 0] },
        )
      }
      if (output?.score) {
        expression(this.heardScore(output.score), channel, tick, events)
        for (const c of output.score.controls)
          events.push({ seconds: c.at * tick, automation: true, bytes: [status, c.cc, c.value] })
      }
    }
    const rank = (e: MidiEvent) => (e.voice === undefined ? 0 : e.bytes[0] >> 4 === 8 ? 1 : 2)
    events.sort((a, b) => a.seconds - b.seconds || rank(a) - rank(b))
    const schedule = indexMessages(events)
    saved[stage] = { version, schedule }
    schedules.set(lap, saved)
    // A long bounce can turn pages on every lap. Keep a small window around
    // playback, without retaining the entire export on the sequence.
    if (schedules.size > 8) schedules.delete(schedules.keys().next().value!)
    return schedule
  }
}
