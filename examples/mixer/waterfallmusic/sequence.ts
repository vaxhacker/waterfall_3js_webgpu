import {
  RoutingCycle,
  validateRouting,
  type TrackRouting,
  type TapStage,
  type TapNote,
} from '@waterfallmusic/sdk/routing'
export type { MidiFeed, MidiTake, TrackRouting, TapStage, TapNote } from '@waterfallmusic/sdk/routing'
import type { Score, Hit } from '@waterfallmusic/sdk/devices/types'
import { needsStrikes, readStrikes, type LapScore } from '@waterfallmusic/sdk/devices/bank'
import { chainCycles, chainWraps, isBasic, processChain } from '@waterfallmusic/sdk/midi-effects'
import {
  checkedGenerator,
  generate,
  generators,
  generateForTrack,
  generatorInput,
  phraseLength,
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
import {
  beatSteps,
  checkedSignature,
  impliedSignature,
  signatureSteps,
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
  /** Optional PX-18 rows. Keep the original three-field cells in simple songs. */
  bar?: number
  shift?: number
  time?: number
  delayMs?: number
}
export interface NotePattern {
  /** Middle C is neutral. Stored MIDI notes double as offsets around 60. */
  baseNote: number
  /** Zero follows the step gate. A nonzero base duration is absolute. */
  durationMs: number
  steps: Step[]
}
export interface PatternBank {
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
export interface MidiEvent extends LocalVoice {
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
function expression(
  { notes, bars = 1 }: Pick<Score, 'notes' | 'bars'>,
  channel: number,
  tick: number,
  events: MidiEvent[],
) {
  const seven = (v: number) => Math.max(0, Math.min(127, Math.round(v)))
  for (const axis of ['bend', 'pressure', 'timbre'] as const) {
    const touched = notes.filter(h => h[axis] !== undefined || h.curves?.[axis]?.length)
    if (!touched.length) continue
    const times = new Set<number>()
    // Bound dense chords and do not emit duplicate controller values.
    const budget = Math.max(1, Math.floor((512 * bars) / touched.length))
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
export const patternSlots = [0, ...channelNumbers]
const silent: NotePattern = {
  baseNote: 60,
  durationMs: 0,
  steps: Array.from({ length: voiceCount }, () => ({ note: 60, velocity: 0, gate: 85 })),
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
type OwnedHit = Hit & LocalVoice & { [origin]?: number }
type Voiced = TapNote & LocalVoice & { voice: number }
interface Lane {
  pre: Voiced[]
  post: Voiced[]
}
function localVoice({ padOverride, kitOverride }: LocalVoice): LocalVoice | undefined {
  if (padOverride === undefined && kitOverride === undefined) return
  const out: LocalVoice = {}
  if (padOverride !== undefined) out.padOverride = integer(padOverride, 0, 15)
  if (kitOverride !== undefined) out.kitOverride = integer(kitOverride, 1, Number.MAX_SAFE_INTEGER)
  return out
}
interface EventPlan {
  revision: number
  lap: number
  soloPath: Set<number> | undefined
  soloTracks?: Set<number>
  tracks: Map<number, Lane>
  inputs: Map<number, Voiced[]>
  outputs: Map<number, { notes: Voiced[]; score: Score | undefined }>
  dropped: Map<number, number>
}

// Four sixteenths to a beat, with a plain step sequence playing one per cell.
function gridSpacing(px: Parameters<typeof generatorInput>[0], track: number) {
  return 4 / (px.pattern?.(track).division ?? 4)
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
const address = (n: number) => integer(n, 1, channelNumbers.length) - 1
function merge<T extends object>(current: T, patch: Partial<T>) {
  for (const key of Object.keys(patch))
    if (!Object.hasOwn(current, key)) throw RangeError('Unknown field ' + key)
  return { ...current, ...patch }
}
function editCell(cell: Step, patch: Partial<Step>): Step {
  const next = merge<Required<Step>>({ bar: 1, shift: 0, time: 1, delayMs: 0, ...cell }, patch)
  const result: Step = {
    note: integer(next.note, 0, 127),
    velocity: integer(next.velocity, 0, 127),
    gate: integer(next.gate, 1, 100),
  }
  if (integer(next.bar, 1, 16) !== 1) result.bar = next.bar
  if (integer(next.shift, 0, 16)) result.shift = next.shift
  if (integer(next.time, 1, 31) !== 1) result.time = next.time
  if (integer(next.delayMs, 0, 499)) result.delayMs = next.delayMs
  return result
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a
}

interface Wiring {
  routes: TrackRouting[]
  channels: number[]
  layers: number[][]
}
export type TakenChannel = ReturnType<StepSequence['takeChannel']>
const alike = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

const rewire = ({ routes, channels, layers }: Wiring): Wiring => ({
  routes: routes.map(route => ({ ...route })),
  channels: channels.slice(),
  layers: layers.map(list => list.slice()),
})

/** Connect a returning track. An edit made since it left always wins. Leave out
 * a link that would now feed back, or whose other end is a new track in a
 * reused slot. */
function relink(now: Wiring, taken: TakenChannel, same: (channel: number) => boolean): Wiring {
  const { channel: n, was, gone } = taken
  const i = n - 1
  const known = (channel: number) => channel === n || same(channel)
  const links: ((draft: Wiring) => void)[] = []
  const own = was.routes[i]!
  if (own.take)
    links.push(({ routes }) => {
      routes[i]!.take = own.take!
    })
  if (known(was.channels[i]!))
    links.push(({ channels }) => {
      channels[i] = was.channels[i]!
    })
  for (const layer of was.layers[i]!)
    if (known(layer))
      links.push(({ channels, layers }) => {
        if (channels[i] !== layer) layers[i]!.push(layer)
      })
  if (own.to && known(own.to))
    links.push(({ routes }) => {
      routes[i]!.to = own.to!
    })
  if (own.feed && known(own.feed.source))
    links.push(({ routes }) => {
      routes[i]!.feed = own.feed!
    })
  for (const [index, { to, feed }] of was.routes.entries()) {
    if (index === i || !same(index + 1)) continue
    const targets = [was.channels[index]!, ...was.layers[index]!]
    if (targets.includes(n)) {
      const untouched =
        now.channels[index] === gone.channels[index] && alike(now.layers[index], gone.layers[index])
      links.push(({ channels, layers }) => {
        if (untouched && targets.every(known)) {
          channels[index] = was.channels[index]!
          layers[index] = was.layers[index]!.slice()
        } else if (was.layers[index]!.includes(n) && channels[index] !== n && !layers[index]!.includes(n))
          layers[index]!.push(n)
      })
    }
    if (to === n && !now.routes[index]!.to)
      links.push(({ routes }) => {
        routes[index]!.to = n
      })
    // The removal also cuts an input that would have fed back without this track.
    if (feed && known(feed.source) && !gone.routes[index]!.feed && !now.routes[index]!.feed)
      links.push(({ routes }) => {
        routes[index]!.feed = feed
      })
  }
  function connect(from: Wiring, added: typeof links): Wiring | undefined {
    const draft = rewire(from)
    for (const link of added) link(draft)
    try {
      return { ...draft, routes: validateRouting(draft.routes, draft.channels, draft.layers) }
    } catch {
      return
    }
  }
  // Together they are the network the user built. One by one, a link can look
  // like a loop only because an output that leads elsewhere is not back yet.
  const whole = connect(now, links)
  if (whole) return whole
  let next = now
  let open = links
  let tried: number
  do {
    tried = open.length
    open = open.filter(link => {
      const joined = connect(next, [link])
      if (joined) next = joined
      return !joined
    })
  } while (open.length < tried)
  return next
}

export class StepSequence extends EventTarget {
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
    if (this.outputs[address(n)]!.channel === n) return n
    return channelNumbers.find(i => this.outputs[i - 1]!.channel === n)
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
  generator(track: number) {
    return structuredClone(this.sources[address(track)]!)
  }
  // A conditional step can leave the first bar empty. Compare every input
  // bar on edits and share a single realization for free-running sources.
  private generatorBars(track: number, state: GeneratorState) {
    const fromTrack = state.active && state.patches[state.active]?.stepSource
    const length = fromTrack || phraseLength(state) ? this.bars : 1
    if (
      fromTrack &&
      this.selection &&
      this.notePattern(track)
        .steps.slice(0, this.length)
        .some(s => s.velocity)
    ) {
      // Test the PX condition where the step was played, then give it
      // to the generator in the bar where it lands inside the selection.
      const rows = Array.from({ length }, (): GeneratorHit[] => [])
      const tick = 15 / this.tempo
      for (const { late, start, end, note, step } of this.grid(track, true)) {
        if (late > this.lap) continue
        const bar = Math.floor(start / tick / this.length + 1e-9)
        const at = Math.max(0, start / tick - bar * this.length)
        rows[bar]!.push({
          at,
          note,
          velocity: step.velocity,
          length: Math.min(this.length - at, (end - start) / tick),
        })
      }
      return rows.map((row, bar) =>
        row.length
          ? generate(
              state,
              this.length,
              row.sort((a, b) => a.at - b.at),
              this.sourceBar(bar),
            )
          : [],
      )
    }
    return Array.from({ length }, (_, bar) =>
      generateForTrack(this, track, state, this.sourceBar(bar), this.lap * this.bars),
    )
  }
  setGenerator(track: number, state: GeneratorState) {
    const i = address(track),
      before = this.sources[i]!,
      next = checkedGenerator(state)
    if (next.active) this.useTrack(track)
    this.sources[i] = next
    // A preview or face selection cannot invalidate a different playing voice.
    if (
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
    let noted = !running
    for (const [i, state] of this.sources.entries()) {
      if (!state.active) continue
      const p = state.patches[state.active]
      if (!p) continue
      const delta = generators[state.active]!.advance?.(p, tick)
      if (!delta) continue
      if (!noted) this.keepPlayedBars(seconds)
      noted = true
      this.setGenerator(i + 1, {
        ...state,
        patches: { ...state.patches, [state.active]: { ...p, ...delta } },
      })
    }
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
    if (!replan) return
    this.recallEdits++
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
      const next = current.map(state => {
        const p = state.active ? state.patches[state.active] : undefined
        const page = p && generators[state.active!]!.turn?.(p)
        return page ? { ...state, patches: { ...state.patches, [state.active!]: { ...p, ...page } } } : state
      })
      if (next.every((state, i) => state === current[i])) break
      pages.push(next)
    }
    this.pages = pages.at(-1) === this.sources ? undefined : pages
    this.changed()
  }
  /** What the generators play once their queued pages have turned. */
  private queuedSources() {
    const next = this.sources.map(state => {
      const p = state.active ? state.patches[state.active] : undefined
      const delta = p && generators[state.active!]!.advance?.(p, 0)
      return delta ? { ...state, patches: { ...state.patches, [state.active!]: { ...p, ...delta } } } : state
    })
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
    if (this.delayed?.revision !== this.revision) {
      const laps = new Set<number>()
      // Nobody hears a muted channel, not even through Audio From or MIDI From.
      const wrapping = channelNumbers.filter(n => !this.parts[n - 1]!.mute && chainWraps(this.chains[n - 1]!))
      if (wrapping.length) laps.add(1)
      for (const n of channelNumbers) {
        if (!this.enabled(n, true)) continue
        for (const hit of this.grid(n)) if (hit.late) laps.add(hit.late)
        const state = this.sources[n - 1]!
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
      this.delayed = { revision: this.revision, laps }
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
  /** Keep the single routing undo with its branch. A route edit replaces
   * the wiring, so the checkpoint can share the old arrays. */
  routingUndo() {
    return this.previousRoutes
  }
  restoreRoutingUndo(previous: ReturnType<StepSequence['routingUndo']>) {
    this.previousRoutes = previous
  }
  undoRouting() {
    if (!this.previousRoutes) return
    const { routes, channels, layers } = this.previousRoutes
    this.routes = routes
    this.layers = layers.slice()
    this.outputs = this.outputs.map((track, i) => ({ ...track, channel: channels[i]! }))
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
    // Capture the same feed the receiver monitors, upstream of the sender's
    // solo switch. Soloing only the receiver leaves its armed input audible.
    const events =
      stage === 'input'
        ? this.readTap(route.feed!.source, route.feed!.stage, this.plan()).toSorted(
            (a, b) => a.start - b.start,
          )
        : this.tap(track, stage)
    if (!events.length) throw Error('No notes at this tap')
    if (events.length > 512) throw RangeError('More than 512 notes. Shorten the pattern before printing.')
    const tick = 15 / this.tempo
    const length = this.length * this.bars
    const notes = events.map(({ start, end, note, velocity }) => {
      const at = start / tick
      return { at, length: Math.min(length, end / tick) - at, note, velocity }
    })
    return { ...route, take: { length, notes, active: false } }
  }
  private held = new Map<number, Partial<Record<MidiDial, number>>>()
  private bpm = 120
  private span = 16
  // Only a beat length that differs from what the bar implies. It changes how
  // the bar is counted and shown, never which steps sound or when.
  private beat: BeatUnit | undefined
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
  private sourceBar(bar: number) {
    const cut = this.selection
    return cut ? (cut.first + bar) % cut.cycle : bar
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
    this.selection = { first, bars: whole ? cycle : bars, cycle }
    if (this.pages) this.pages = this.pages.slice(Math.min(first, this.pages.length - 1))
    this.changed()
    return 0
  }
  get bars() {
    if (this.selection) return this.selection.bars
    // Fit the whole generator phrase when it can share the bounded PX cycle.
    const source = this.sources.find(phraseLength)
    if (!source) return this.passes
    const steps = phraseLength(source)
    const bars = (this.passes * steps) / gcd(this.passes * this.span, steps)
    return bars <= 16 ? bars : this.passes
  }
  /** How the bar is counted. Without a choice its length decides: 16 is 4/4. */
  get signature(): TimeSignature {
    const { beat, span } = this
    return beat === undefined ? impliedSignature(span) : { beats: span / beatSteps(beat), unit: beat }
  }
  /** The chosen beat length, when it says more than the length of the bar. */
  get chosenBeat(): BeatUnit | undefined {
    return this.beat
  }
  /** Set the length of the bar and of its beats. From 3/4 to 6/8 only the count
   * changes, so a playing song goes on undisturbed. */
  setSignature(beats: number, unit: number) {
    const next = checkedSignature(beats, unit)
    const length = signatureSteps(next)
    const beat = impliedSignature(length).unit === next.unit ? undefined : next.unit
    if (length !== this.span) return this.retime(this.bpm, length, beat)
    if (beat === this.beat) return
    this.beat = beat
    this.previewEdits++
    this.dispatchEvent(new Event('signature'))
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
  /** Free a numbered slot. Call the result to undo it. */
  clearChannel(n: number): () => void {
    const taken = this.takeChannel(n)
    return () => this.prepareChannel(taken)()
  }
  /** Never renumber the neighbours or replay a saved route. */
  protected emptyChannel(n: number) {
    const i = address(n)
    const empty = new StepSequence()
    this.names[i] = ''
    this.parts[i] = empty.parts[i]!
    this.outputs[i] = empty.outputs[i]!
    this.banks[i] = empty.banks[i]!
    this.racks[i] = empty.racks[i]!
    this.sources[i] = empty.sources[i]!
    this.chains[i] = empty.chains[i]!
    this.held.delete(n)
    this.instrumentChannels.delete(n)
    this.previousRoutes = undefined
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
        const { routes, channels, layers } = this.wiring()
        validateRouting(routes, channels, layers)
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
  private wiring(): Wiring {
    return rewire({ routes: this.routes, channels: this.outputs.map(t => t.channel), layers: this.layers })
  }
  /** Clear a channel and keep what it held, so prepareChannel can bring it back. */
  takeChannel(n: number) {
    const i = address(n)
    const was = this.wiring()
    const held = {
      name: this.names[i]!,
      part: this.parts[i]!,
      output: this.outputs[i]!,
      bank: this.banks[i]!,
      rack: this.racks[i]!,
      source: this.sources[i]!,
      chain: this.chains[i]!,
      instrument: this.instrumentChannels.has(n),
    }
    this.emptyChannel(n)
    return { channel: n, ...held, was, gone: this.wiring() }
  }
  /** Check that a taken channel can return, without changing anything. The
   * result puts it back. `same` tells whether a number still names the track
   * it named when this one left. */
  prepareChannel(taken: TakenChannel, same: (channel: number) => boolean = () => true): () => void {
    const n = taken.channel
    const i = address(n)
    // Refuse a pattern that no longer fits before anything changes.
    this.cycle(this.span, n, taken.bank.slots.get(taken.bank.playing) ?? silent)
    const next = relink(this.wiring(), taken, same)
    // The last routing edit can still be undone, now with this track in place.
    const previous = this.previousRoutes && relink(this.previousRoutes, taken, same)
    return () => {
      this.names[i] = taken.name
      this.parts[i] = taken.part
      // The removal may still be reachable on another branch.
      this.banks[i] = { ...taken.bank, slots: new Map(taken.bank.slots) }
      this.racks[i] = taken.rack
      this.sources[i] = taken.source
      this.chains[i] = taken.chain
      this.outputs = this.outputs.map((t, index) => ({
        ...(index === i ? taken.output : t),
        channel: next.channels[index]!,
      }))
      this.routes = next.routes
      this.layers = next.layers
      this.previousRoutes = previous
      // Park the send before anyone reads it. Its instrument is connected next.
      if (taken.instrument) this.instrumentChannels.add(n)
      this.beforeRecall = undefined
      this.delayed = undefined
      this.passes = this.cycle(this.span)
      this.changed()
    }
  }

  /** Publish the validated score once, without bringing across transient holds.
   * Name the tracks it edited, so the host can show them. */
  replaceFrom(source: StepSequence, edited: Iterable<number> = []) {
    if (!(source instanceof StepSequence)) throw TypeError('Expected a step sequence')
    for (const n of edited) this.useTrack(n)
    this.parts = structuredClone(source.parts)
    this.outputs = structuredClone(source.outputs)
    for (const slots of [...this.feedSlots, ...this.sendSlots]) slots.clear()
    this.routes = structuredClone(source.routes)
    this.previousRoutes = undefined
    this.layers = structuredClone(source.layers)
    this.racks = structuredClone(source.racks)
    this.sources = structuredClone(source.sources)
    this.chains = structuredClone(source.chains)
    this.banks = structuredClone(source.banks)
    this.passes = source.passes
    this.names = source.names.slice()
    this.bpm = source.bpm
    this.span = source.span
    const recounted = this.beat !== source.beat
    this.beat = source.beat
    this.held.clear()
    this.pages = undefined
    delete this.selection
    this.played = undefined
    this.changed()
    if (recounted) this.dispatchEvent(new Event('signature'))
  }
  /** A new length goes back to the signature that it implies. */
  clock(tempo: number, length = this.span) {
    this.retime(tempo, length, length === this.span ? this.beat : undefined)
  }
  private retime(tempo: number, length: number, beat: BeatUnit | undefined) {
    integer(tempo, 30, 300)
    this.passes = this.cycle(integer(length, 1, voiceCount))
    this.span = length
    this.beat = beat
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
    this.passes = this.cycle(this.span)
    this.useTrack(n)
    this.changed()
  }
  editChain(n: number, edit: MidiChainEdit) {
    const i = address(n)
    this.chains[i] = editMidiChain(this.chains[i]!, edit)
    this.passes = this.cycle(this.span)
    this.useTrack(n)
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
    this.rememberRoutes()
    this.layers = next
    this.useTrack(track)
    for (const channel of channels) this.useTrack(channel)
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
    return this.banks[address(track)]!.slots.get(integer(slot, 0, 16)) ?? silent
  }
  notePattern(track: number, slot = this.playingSlot(track)): NotePattern {
    return structuredClone(this.row(track, slot))
  }
  steps(track: number, slot = this.playingSlot(track)) {
    return this.row(track, slot).steps.map(s => ({ ...s }))
  }
  occupied(track: number, slot: number) {
    const p = this.row(track, slot)
    return (
      p.baseNote !== 60 ||
      p.durationMs !== 0 ||
      p.steps.some(
        s => s.velocity || s.note !== 60 || s.gate !== 85 || s.bar || s.shift || s.time || s.delayMs,
      )
    )
  }
  /** The active cells are the steps field of the track. Never serialize a
   * second, potentially contradictory copy of the running pattern. */
  patternBank(track: number): PatternBank | undefined {
    const { playing, delayMs } = this.banks[address(track)]!
    const { baseNote, durationMs } = this.row(track, playing)
    const other = patternSlots
      .filter(slot => slot !== playing && this.occupied(track, slot))
      .map(slot => ({ slot, ...this.notePattern(track, slot) }))
    if (playing === 1 && !delayMs && baseNote === 60 && !durationMs && !other.length) return
    return { playing, delayMs, baseNote, durationMs, other }
  }
  // All local instruments pre-render a complete cycle. Reject an unbounded
  // product of coprime periods before changing a cell or the running bank.
  private stepCycle(length: number, track?: number, replacement?: NotePattern) {
    let bars = 1
    for (const n of channelNumbers) {
      const p = n === track ? replacement! : this.row(n, this.playingSlot(n))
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
  get patternBars() {
    return this.stepCycle(this.span)
  }
  private cycle(length: number, track?: number, replacement?: NotePattern) {
    let bars = this.stepCycle(length, track, replacement)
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
    this.passes = this.cycle(this.span, track, candidate)
    this.banks[track - 1]!.playing = slot
    this.changed()
  }
  private writePattern(track: number, slot: number, next: NotePattern) {
    const live = slot === this.playingSlot(track)
    if (live) this.passes = this.cycle(this.span, track, next)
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
    if (!Array.isArray(next.steps) || next.steps.length !== voiceCount) throw TypeError('Expected 24 steps')
    next.steps = Array.from(next.steps, cell => editCell(silent.steps[0]!, cell))
    this.writePattern(track, slot, next)
  }
  copyPattern(track: number, from: number, to: number) {
    const source = this.row(track, from)
    integer(to, 0, 16)
    if (from !== to) this.writePattern(track, to, structuredClone(source))
  }
  rotatePattern(track: number, slot: number, by: number) {
    const p = this.notePattern(track, slot)
    const n = integer(by, -voiceCount, voiceCount) % this.span
    if (!n) return
    const row = p.steps.slice(0, this.span)
    p.steps.splice(0, this.span, ...row.slice(-n), ...row.slice(0, -n))
    this.writePattern(track, slot, p)
  }
  setChannel(n: number, patch: Partial<MidiChannel>) {
    const next = merge(this.channel(n, false), patch)
    for (const k of midiFields) integer(next[k], 0, 127)
    if (typeof next.mute !== 'boolean' || typeof next.solo !== 'boolean')
      throw TypeError('Mute and solo are switches')
    this.useTrack(n)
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
    this.useTrack(n)
    this.useTrack(next.channel)
    this.changed()
  }
  setStep(track: number, step: number, patch: Partial<Step>, slot = this.playingSlot(track)) {
    const row = this.row(track, slot)
    const i = integer(step, 1, voiceCount) - 1
    const steps = row.steps.slice()
    steps[i] = editCell(steps[i]!, patch)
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
        !this.row(track, this.playingSlot(track))
          .steps.slice(0, this.length)
          .some(step => step.velocity > 0))
    )
  }

  /** The sounding cells of one track over the whole cycle. A delay past the end
   * lands `late` laps on, at that lap's own time. */
  private grid(track: number, straight = false) {
    const i = track - 1
    const source = this.sources[i]!
    if (
      (!straight && source.active && !source.layer) ||
      this.routes[i]!.take?.active ||
      this.monitoring(track)
    )
      return []
    // Generator inputs use straight sixteenths. Swing comes after generation.
    const spacing = straight ? gridSpacing(this, track) : 0
    const tick = 15 / this.tempo
    const bank = this.banks[i]!
    const { steps, durationMs, baseNote } = this.row(track, bank.playing)
    const hits: { voice: number; late: number; step: Step; note: number; start: number; end: number }[] = []
    for (let bar = 0; bar < this.bars; bar++) {
      const offset = bar * this.length
      for (let j = 0; j < this.length * 2; j++) {
        const step = steps[j % this.length]!
        const onset = straight ? j * spacing : this.onset(track, j)
        if (onset >= this.length) break
        if (!step.velocity || (this.sourceBar(bar) - (step.shift ?? 0)) % (step.bar ?? 1)) continue
        const next = straight ? onset + spacing : Math.min(this.length, this.onset(track, j + 1))
        const delay = (bank.delayMs + (step.delayMs ?? 0)) / 1000
        const due = (offset + onset) * tick + delay
        const late = Math.floor((due + 1e-9) / this.seconds)
        const wrap = late * this.seconds
        const start = Math.max(0, due - wrap)
        const gate = ((next - onset) * step.gate) / 100
        const end = durationMs
          ? start + (durationMs * (step.time ?? 1)) / 1000
          : (offset + onset + gate * (step.time ?? 1)) * tick + delay - wrap
        hits.push({
          voice: bar * 1024 + i * voiceCount * 2 + j,
          late,
          step,
          note: step.note + baseNote - 60,
          start,
          end: Math.min(this.seconds, end),
        })
      }
    }
    return hits
  }
  private prepared(i: number, plan: EventPlan): Voiced[] {
    if (!this.enabled(i + 1, true)) return []
    const track = this.outputs[i]!
    const { feed, take } = this.routes[i]!
    const tick = 15 / this.tempo
    if (take?.active && !this.monitoring(i + 1)) {
      const playing: Voiced[] = []
      // A device can make the cycle longer than the steps need. The take then
      // comes round as often as it did without that device.
      const every = Math.max(this.patternBars, Math.ceil(take.length / this.length))
      for (let bar = 0; bar < this.bars; ) {
        // A selection can open part way through a take.
        const skip = this.sourceBar(bar) % every
        const count = Math.min(every - skip, this.bars - bar)
        take.notes.forEach((hit, j) => {
          if (hit.at < skip * this.length || hit.at >= (skip + count) * this.length) return
          const start = ((bar - skip) * this.length + hit.at) * tick
          // Add in steps and scale once. Devices react to a last bit that differs.
          const end = Math.min(this.seconds, ((bar - skip) * this.length + hit.at + hit.length) * tick)
          // The first round keeps its old address. Later ones lie above all others.
          const voice = takeBase + i * 512 + j + bar * 2 ** 40
          if (end > start) playing.push({ start, end, note: hit.note, velocity: hit.velocity, voice })
        })
        bar += count
      }
      return playing
    }
    const notes: Voiced[] = []
    const add = (
      voice: number,
      key: number,
      level: number,
      start: number,
      end: number,
      local?: LocalVoice,
    ) => {
      const note = key + track.transpose
      const velocity = Math.min(127, Math.round((level * track.velocityScale) / 100))
      if (!velocity || note < 0 || note > 127 || end <= start) return
      const hit: Voiced = { voice, note, velocity, start, end }
      if (local) Object.assign(hit, localVoice(local))
      notes.push(hit)
    }
    if (feed && this.monitoring(i + 1)) {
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
    const source = this.sources[i]!
    if (source.active) {
      const hits = this.generatorBars(i + 1, source)
      const before = this.beforeRecall
      const earlier =
        before && source !== before.sources[i] ? this.generatorBars(i + 1, before.sources[i]!) : hits
      const used = new Set<number>()
      for (let bar = 0; bar < this.bars; bar++) {
        const offset = bar * this.length
        const page = this.pageAt(bar)?.[i] ?? source
        const rows = before && bar < before.bars ? earlier : hits
        // A long selection may contain many page turns. Read the chosen
        // page once for this bar, without generating the other bars again.
        const line =
          page === source
            ? (rows[bar] ?? rows[0]!)
            : generateForTrack(this, i + 1, page, this.sourceBar(bar), this.lap * this.bars)
        for (const hit of line) {
          add(
            voiceAddress(used, i, offset + hit.at, hit.note),
            hit.note,
            hit.velocity,
            (offset + this.generatorOnset(hit.at)) * tick,
            (offset + this.generatorOnset(hit.at + hit.length)) * tick,
            hit,
          )
        }
      }
    }
    for (const { voice, late, step, note, start, end } of this.grid(i + 1)) {
      if (late <= this.lap) add(voice, note, step.velocity, start, end)
    }
    return notes
  }

  private lane(track: number, plan: EventPlan): Lane {
    const saved = plan.tracks.get(track)
    if (saved) return saved
    const i = address(track)
    const pre = this.prepared(i, plan)
    const post =
      this.routes[i]!.take?.active && !this.monitoring(track)
        ? pre
        : pre.flatMap(source => {
            const hit = applyMidiEffects(this.racks[i]!, source, this.seconds)
            return hit ? [{ ...source, ...hit }] : []
          })
    const lane: Lane = { pre, post }
    plan.tracks.set(track, lane)
    return lane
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
      const feed = this.routes[n - 1]!.feed
      if (!feed || !this.monitoring(n)) return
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
  private primary(track: number) {
    return this.routes[track - 1]!.feed?.onStrip && this.monitoring(track)
      ? track
      : this.outputs[track - 1]!.channel
  }
  private merged(n: number, plan: EventPlan) {
    const saved = plan.inputs.get(n)
    if (saved) return saved
    const through = !this.parts[n - 1]!.solo && plan.soloPath?.has(n) ? plan.soloPath : undefined
    // The same Post FX connection can be selected from either end. Keep
    // the monitored lane's transpose and effects, even during sender solo.
    const feed = this.routes[n - 1]!.feed
    const monitored =
      feed?.stage === 'channel' && (feed.onStrip || this.outputs[n - 1]!.channel === n) && this.monitoring(n)
        ? feed.source
        : undefined
    const input = channelNumbers.flatMap(track => {
      const i = track - 1
      if (through && !(i + 1 === n && monitored && through.has(monitored) && this.sendTo(monitored) === n))
        return []
      // A mixer input belongs to the receiving strip even when its local PX
      // pattern is assigned elsewhere. Preserve PX-level subscriptions.
      if (this.primary(track) !== n && !this.layers[i]!.includes(n)) return []
      const notes = this.lane(track, plan).post
      if (!monitored || track !== n) return notes
      // Keep the MIDI To identity across monitor edits, even when the
      // listener was connected first. Pitch and timing still come from FX.
      const offset = sendBase + (monitored - 1) * routeSize - (feedBase + i * routeSize)
      return notes.map(hit => ({ ...hit, voice: hit.voice + offset }))
    })
    for (const source of channelNumbers) {
      if (source === monitored || this.sendTo(source) !== n || (through && !through.has(source))) continue
      const notes = this.processed(source, plan).notes
      input.push(...this.copies(notes, this.sendSlots[source - 1]!, sendBase, source - 1, plan))
    }
    plan.inputs.set(n, input)
    return input
  }
  private scoreInput(n: number, input: Voiced[]): LapScore {
    const tick = 15 / this.tempo
    const notes = input.map(hit => ({
      at: hit.start / tick,
      length: (hit.end - hit.start) / tick,
      note: hit.note,
      velocity: hit.velocity,
      ...localVoice(hit),
      [origin]: hit.voice,
    }))
    return {
      notes,
      length: this.length * this.bars,
      bars: this.bars,
      tempo: this.tempo,
      channel: n,
      controls: [],
      ...(this.lap !== Infinity && this.delayed?.inputs
        ? { [readStrikes]: this.delayed.inputs.read(n, this.lap, this.planning) }
        : {}),
      // Only a song with a device that wraps, or a delayed note, has a lap 0 of its own.
      ...(this.lap === 0 && chainWraps(this.chains[n - 1]!) ? { first: true as const } : {}),
    }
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
        if (end > start)
          notes.push({ start, end, note: hit.note, velocity: hit.velocity, voice, ...localVoice(hit) })
      })
    } else {
      // Work in seconds, one hit at a time, to retain exact retrigger ties.
      const process = midiProcessor(chain, this.seconds)
      for (const hit of input) {
        const out = process(hit)
        if (out) notes.push({ ...out, voice: hit.voice, ...localVoice(hit) })
      }
    }
    const result = { notes, score }
    plan.outputs.set(n, result)
    return result
  }
  private eventPlan: EventPlan | undefined
  private plan() {
    if (this.eventPlan?.revision !== this.performanceVersion || this.eventPlan.lap !== this.lap) {
      this.eventPlan = {
        revision: this.performanceVersion,
        lap: this.lap,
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
  tap(source: number, stage: TapStage): (TapNote & LocalVoice)[] {
    if (stage === 'channel' && !this.channelAudible(source)) return []
    return this.readTap(source, stage, this.plan())
      .map(hit => ({
        start: hit.start,
        end: hit.end,
        note: hit.note,
        velocity: hit.velocity,
        ...localVoice(hit),
      }))
      .sort((a, b) => a.start - b.start)
  }
  droppedNotes(track: number) {
    const plan = this.plan()
    this.lane(track, plan)
    return plan.dropped.get(track) ?? 0
  }
  score(n: number, before?: string): SequenceScore {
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
      const notes = output?.notes ?? this.merged(n, plan)
      const release = releases(notes)
      for (const hit of notes) {
        const { start, note, velocity, voice: sourceVoice } = hit
        // A layer must release independently of its primary destination.
        const voice = sourceVoice * channelNumbers.length + channel
        events.push(
          { seconds: start, voice, bytes: [0x90 | channel, note, velocity], ...localVoice(hit) },
          { seconds: release(hit), voice, bytes: [0x80 | channel, note, 0] },
        )
      }
      if (output?.score) {
        expression(output.score, channel, tick, events)
        for (const c of output.score.controls)
          events.push({ seconds: c.at * tick, automation: true, bytes: [status, c.cc, c.value] })
      }
    }
    const rank = (e: MidiEvent) => (e.voice === undefined ? 0 : e.bytes[0] >> 4 === 8 ? 1 : 2)
    return events.sort((a, b) => a.seconds - b.seconds || rank(a) - rank(b))
  }
}
