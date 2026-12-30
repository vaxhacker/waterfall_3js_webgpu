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
  type MidiHit,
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

export const channelNumbers = Array.from({ length: 16 }, (_, i) => i + 1)
export const midiFields = Object.keys(midiDials) as MidiDial[]
const voiceCount = 24
export const patternSlots = [0, ...channelNumbers]
const silent: NotePattern = {
  baseNote: 60,
  durationMs: 0,
  steps: Array.from({ length: voiceCount }, () => ({ note: 60, velocity: 0, gate: 85 })),
}

// A list index changes when a neighbouring step is edited. Give generated
// voices their own track/time/pitch address, including separate unisons.
// Reserve 1024 grid voices per bar, then 2^18 ticks per source or device
// lane. A 16-bar cycle at 24 steps and 480 ticks per step uses 184320 ticks.
function voiceAddress(used: Set<number>, lane: number, at: number, pitch: number) {
  let id = 16384 + (lane * 262144 + Math.round(at * 480)) * 128 + pitch
  while (used.has(id)) id += 2 ** 32
  used.add(id)
  return id
}
function integer(n: number, lo: number, hi: number) {
  if (!Number.isInteger(n) || n < lo || n > hi)
    throw RangeError('Expected an integer from ' + lo + ' to ' + hi)
  return n
}
const address = (n: number) => integer(n, 1, 16) - 1
function merge<T extends object>(current: T, patch: Partial<T>) {
  for (const key of Object.keys(patch))
    if (!Object.hasOwn(current, key)) throw RangeError('Unknown field ' + key)
  return { ...current, ...patch }
}
function editCell(cell: Step, patch: Partial<Step>): Step {
  const next = merge({ bar: 1, shift: 0, time: 1, delayMs: 0, ...cell }, patch)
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

export class StepSequence extends EventTarget {
  // Mixer focus is UI state. Switching channels must not invalidate the MIDI
  // queue, restart a voice, rewrite a saved route or dirty a song.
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
  // Older songs and SDK hosts can explicitly reroute a source. Never write
  // to a different channel just because its old array index matches.
  get editorSource() {
    const n = this.selectedChannel
    if (this.outputs[n - 1]!.channel === n) return n
    return channelNumbers.find(i => this.outputs[i - 1]!.channel === n)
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
    this.sources = next
    try {
      return read()
    } finally {
      this.sources = current
    }
  }
  // Set while laps() reads one lap. Otherwise every delayed note is in place.
  private lap = Infinity
  /** Read the score lap by lap, starting at `from`. A note delayed past the end
   * of the cycle first sounds in a later lap, so the laps before it lack it.
   * The last entry repeats from then on. Most songs have just that one. */
  laps<T>(read: () => T, from = 0, to = Infinity): T[] {
    const late = new Set(
      channelNumbers.flatMap(n => (this.enabled(n, true) ? this.grid(n).map(hit => hit.late) : [])),
    )
    const last = Math.max(from, Math.min(to, Math.max(0, ...late)))
    const result: T[] = []
    try {
      for (let lap = from; lap <= last; lap++) {
        this.lap = lap
        result.push(lap === from || late.has(lap) ? read() : result.at(-1)!)
      }
    } finally {
      this.lap = Infinity
    }
    return result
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
  private chains = channelNumbers.map(() => emptyMidiChain())
  private racks = channelNumbers.map(() => defaultMidiEffects())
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
  get bars() {
    return this.passes
  }
  get seconds() {
    return (this.span * this.passes * 15) / this.bpm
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
  /** Publish the validated score once, without bringing across transient holds. */
  replaceFrom(source: StepSequence) {
    if (!(source instanceof StepSequence)) throw TypeError('Expected a step sequence')
    this.parts = structuredClone(source.parts)
    this.outputs = structuredClone(source.outputs)
    this.racks = structuredClone(source.racks)
    this.sources = structuredClone(source.sources)
    this.chains = structuredClone(source.chains)
    this.banks = structuredClone(source.banks)
    this.passes = source.passes
    this.bpm = source.bpm
    this.span = source.span
    this.held.clear()
    this.changed()
  }
  clock(tempo: number, length = this.span) {
    integer(tempo, 30, 300)
    this.passes = this.cycle(integer(length, 1, voiceCount))
    this.span = length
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
  playingSlot(track: number) {
    return this.banks[address(track)]!.playing
  }
  trackDelay(track: number) {
    return this.banks[address(track)]!.delayMs
  }
  setTrackDelay(track: number, delayMs: number) {
    this.banks[address(track)]!.delayMs = integer(delayMs, 0, 127)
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
  /** Keep the active cells in the legacy steps field. Never serialize a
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
  private cycle(length: number, track?: number, replacement?: NotePattern) {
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
    this.outputs[n - 1] = next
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
      seconds: this.seconds,
      bars: this.bars,
      parameters: midiDials,
      channels: channelNumbers.map(n => this.channel(n)),
      chains: channelNumbers.map(n => this.chain(n)),
      tracks: channelNumbers.map(n => ({
        ...this.track(n),
        generator: this.generator(n),
        effects: this.effects(n),
        steps: this.steps(n),
        bank: this.patternBank(n),
      })),
    }
  }
  enabled(n: number, input = false) {
    const output = this.track(n)
    const part = this.channel(output.channel)
    return (
      !output.mute &&
      (!this.outputs.some(t => t.solo) || output.solo) &&
      (input || (!part.mute && (!this.parts.some(p => p.solo) || part.solo)))
    )
  }
  protected onset(_track: number, step: number) {
    return step
  }
  /** The sounding cells of one track over the whole cycle. A delay past the end
   * lands `late` laps on, at that lap's own time. */
  private grid(track: number) {
    const i = track - 1
    const source = this.sources[i]!
    if (source.active && !source.layer) return []
    const tick = 15 / this.tempo
    const bank = this.banks[i]!
    const { steps, durationMs, baseNote } = this.row(track, bank.playing)
    const hits: { voice: number; late: number; step: Step; note: number; start: number; end: number }[] = []
    for (let bar = 0; bar < this.bars; bar++) {
      const offset = bar * this.length
      for (let j = 0; j < this.length * 2; j++) {
        const step = steps[j % this.length]!
        const onset = this.onset(track, j)
        if (onset >= this.length) break
        if (!step.velocity || (bar - (step.shift ?? 0)) % (step.bar ?? 1)) continue
        const next = Math.min(this.length, this.onset(track, j + 1))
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
  score(n: number, before?: string): Score {
    const channel = address(n)
    const tick = 15 / this.tempo
    const down = new Map<number, { start: number; hit: Hit }>()
    const notes: Hit[] = []
    for (const { seconds, voice, bytes } of this.messages('input')) {
      if (voice === undefined || (bytes[0] & 15) !== channel) continue
      if (bytes[0] >> 4 === 9) {
        // Preserve attack order within a chord even when the upper note ends first.
        const hit = { at: seconds / tick, length: 0, note: bytes[1], velocity: bytes[2]! }
        notes.push(hit)
        down.set(voice, { start: seconds, hit })
      } else {
        const held = down.get(voice)
        if (held) held.hit.length = (seconds - held.start) / tick
      }
    }
    return processChain(
      this.chains[channel]!,
      {
        notes,
        length: this.length * this.bars,
        bars: this.bars,
        tempo: this.tempo,
        channel: n,
        controls: [],
      },
      before,
    )
  }
  /** MIDI 1.0 wire channels are zero based. FX run before tracks join the channel.
   * Insertion order sends setup before notes and releases before retriggers. */
  messages(stage: 'input' | 'output' = 'output') {
    const input = stage === 'input'
    const events: MidiEvent[] = []
    const solo = this.parts.some(p => p.solo)
    const tick = 15 / this.tempo
    for (const n of channelNumbers) {
      const channel = n - 1
      const part = this.channel(n)
      if (!input && (part.mute || (solo && !part.solo))) continue
      const chain = this.chains[n - 1]!
      const grouped = !input && chain.order.some(id => !isBasic(id) && !chain.bypassed.includes(id))
      const sourceNotes: Hit[] = []
      const process = midiProcessor(chain, this.seconds)
      const status = 0xb0 | channel
      events.push({ seconds: 0, bytes: [0xc0 | channel, part.program] })
      for (const key of midiFields) {
        const cc = midiDials[key][1]
        if (cc !== null) events.push({ seconds: 0, bytes: [status, cc, part[key]] })
      }
      // Both lanes feed the same track rack, then the channel chain. Stateful
      // devices need a single score, including tracks that share this channel.
      const send = (i: number, voice: number, source: MidiHit) => {
        const played = applyMidiEffects(this.racks[i]!, source, this.seconds)
        if (!played) return
        if (grouped) {
          sourceNotes.push({
            at: played.start / tick,
            length: (played.end - played.start) / tick,
            note: played.note,
            velocity: played.velocity,
          })
          return
        }
        const hit = input ? played : process(played)
        if (!hit) return
        events.push(
          { seconds: hit.start, voice, bytes: [0x90 | channel, hit.note, hit.velocity] },
          { seconds: hit.end, voice, bytes: [0x80 | channel, hit.note, 0] },
        )
      }
      this.outputs.forEach((track, i) => {
        if (track.channel !== n || !this.enabled(i + 1, input)) return
        const source = this.sources[i]!
        const generated = source.active ? generate(source, this.length) : []
        const used = new Set<number>()
        for (let bar = 0; bar < this.bars; bar++) {
          const offset = bar * this.length
          generated.forEach(hit => {
            const note = hit.note + track.transpose
            const velocity = Math.min(127, Math.round((hit.velocity * track.velocityScale) / 100))
            if (!velocity || note < 0 || note > 127) return
            const start = (offset + this.generatorOnset(hit.at)) * tick
            const end = (offset + this.generatorOnset(hit.at + hit.length)) * tick
            if (end > start)
              send(i, voiceAddress(used, i, offset + hit.at, hit.note), { note, velocity, start, end })
          })
        }
        for (const { voice, late, step, start, end, ...hit } of this.grid(i + 1)) {
          const velocity = Math.min(127, Math.round((step.velocity * track.velocityScale) / 100))
          const note = hit.note + track.transpose
          if (late > this.lap || !velocity || note < 0 || note > 127) continue
          send(i, voice, { note, velocity, start, end })
        }
      })
      if (grouped) {
        const result = processChain(chain, {
          notes: sourceNotes.sort((a, b) => a.at - b.at),
          length: this.length * this.bars,
          bars: this.bars,
          tempo: this.tempo,
          channel: n,
          controls: [],
        })
        const used = new Set<number>()
        result.notes.forEach(hit => {
          const voice = voiceAddress(used, channelNumbers.length + channel, hit.at, hit.note)
          events.push(
            { seconds: hit.at * tick, voice, bytes: [0x90 | channel, hit.note, hit.velocity] },
            {
              seconds: Math.min(this.seconds, (hit.at + hit.length) * tick),
              voice,
              bytes: [0x80 | channel, hit.note, 0],
            },
          )
        })
        expression(result, channel, tick, events)
        for (const c of result.controls)
          events.push({ seconds: c.at * tick, automation: true, bytes: [status, c.cc, c.value] })
      }
    }
    const rank = (e: MidiEvent) => (e.voice === undefined ? 0 : e.bytes[0] >> 4 === 8 ? 1 : 2)
    return events.sort((a, b) => a.seconds - b.seconds || rank(a) - rank(b))
  }
}
