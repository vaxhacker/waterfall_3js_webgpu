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
  /** Local readers can inspect one voice without flattening simultaneous expression. */
  gesture?: Pick<Hit, 'bend' | 'pressure' | 'timbre' | 'curves'>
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

export const channelNumbers = Array.from({ length: 16 }, (_, i) => i + 1)
export const midiFields = Object.keys(midiDials) as MidiDial[]
const voiceCount = 24

// A list index changes when a neighbouring step is edited. Give generated
// voices their own track/time/pitch address, including separate unisons.
// Each track has room for 24 steps at 480 ticks per step. Channel devices
// use the next 16 lanes. The first 1024 addresses belong to the step grid.
function voiceAddress(used: Set<number>, lane: number, at: number, pitch: number) {
  let id = 1024 + (lane * 16384 + Math.round(at * 480)) * 128 + pitch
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

/** Converting durations between seconds and steps can move a release just
 * past the next attack. Resolve rounding ties against the sorted attack
 * times for scheduling only. Keep the original fractional durations. */
function releaseStep(score: Score, index: number) {
  const hit = score.notes[index]!
  const end = hit.at + hit.length
  const tolerance = 16 * Number.EPSILON * score.length
  let lo = index + 1
  let hi = score.notes.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (score.notes[mid]!.at < end - tolerance) lo = mid + 1
    else hi = mid
  }
  const next = score.notes[lo]
  return next && next.at > hit.at && Math.abs(next.at - end) <= tolerance ? next.at : end
}

interface TrackHit {
  voice: number
  hit: MidiHit
}
interface RollScore {
  input: TrackHit[]
  before: Map<string, Score>
  output: Score
  swing: number
  monitor: boolean
}

export class StepSequence extends EventTarget {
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
    // A queued generator recall gets its own cache. Never reuse or replace
    // the notes captured from the current pass when peeking at the next one.
    const scores = this.rollScores
    this.sources = next
    this.rollScores = new Map()
    try {
      return read()
    } finally {
      this.sources = current
      this.rollScores = scores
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
  private generation = 0
  private monitor: number | null = null
  private rollScores = new Map<number, RollScore>()
  get songGeneration() {
    return this.generation
  }
  get rollSwing() {
    return 0
  }
  get rollMonitor() {
    return this.monitor
  }
  /** Synchronously render the next pass without publishing a monitor change
   * or pushing future notes into the running MIDI queue. */
  previewRoll<T>(n: number, render: () => T): T {
    address(n)
    const monitor = this.monitor
    this.monitor = n
    try {
      return render()
    } finally {
      this.monitor = monitor
    }
  }
  /** Listen through a saved take without changing the document or its history. */
  setRollMonitor(n: number | null) {
    if (n !== null) address(n)
    if (n === this.monitor) return
    this.monitor = n
    this.holds++
    this.dispatchEvent(new Event('change'))
  }
  /** Includes transient playback changes. The saved document revision excludes them. */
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
    this.rollScores.clear()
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
    this.cells = structuredClone(source.cells)
    this.bpm = source.bpm
    this.span = source.span
    this.held.clear()
    this.monitor = null
    this.generation++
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
      chains: channelNumbers.map(n => this.chain(n)),
      tracks: channelNumbers.map(n => ({
        ...this.track(n),
        generator: this.generator(n),
        effects: this.effects(n),
        steps: this.steps(n),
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
  /** Track effects precede the channel chain. Capture is upstream of channel mute and solo. */
  private trackHits(n: number) {
    const tick = 15 / this.tempo
    const input: TrackHit[] = []
    const send = (i: number, voice: number, source: MidiHit) => {
      const hit = applyMidiEffects(this.racks[i]!, source, this.seconds)
      if (hit) input.push({ voice, hit })
    }
    this.outputs.forEach((track, i) => {
      if (track.channel !== n || !this.enabled(i + 1, true)) return
      const source = this.sources[i]!
      if (source.active) {
        const used = new Set<number>()
        generate(source, this.length).forEach(hit => {
          const note = hit.note + track.transpose
          const velocity = Math.min(127, Math.round((hit.velocity * track.velocityScale) / 100))
          if (!velocity || note < 0 || note > 127) return
          const start = this.generatorOnset(hit.at) * tick
          const end = this.generatorOnset(hit.at + hit.length) * tick
          if (end > start) send(i, voiceAddress(used, i, hit.at, hit.note), { note, velocity, start, end })
        })
        if (!source.layer) return
      }
      // The fastest PX rate is eight notes per beat. Revisit the lane when
      // its clock wraps before the song loop, and truncate at the boundary.
      for (let j = 0; j < this.length * 2; j++) {
        const s = this.cells[i]![j % this.length]!
        const start = this.onset(i + 1, j)
        if (start >= this.length) break
        const velocity = Math.min(127, Math.round((s.velocity * track.velocityScale) / 100))
        const note = s.note + track.transpose
        if (!velocity || note < 0 || note > 127) continue
        const end = Math.min(this.length, this.onset(i + 1, j + 1))
        send(i, i * voiceCount * 2 + j, {
          note,
          velocity,
          start: start * tick,
          end: (start + ((end - start) * s.gate) / 100) * tick,
        })
      }
    })
    return input
  }
  private trackScore(n: number, input: TrackHit[]): Score {
    const tick = 15 / this.tempo
    const notes = input.map(({ hit }) => ({
      at: hit.start / tick,
      length: (hit.end - hit.start) / tick,
      note: hit.note,
      velocity: hit.velocity,
    }))
    return { notes, length: this.length, tempo: this.tempo, channel: n, controls: [] }
  }
  /** All readers share one pass, even when a generator replaces the incoming notes.
   * Keep its snapshots private. A device face or SDK client may edit its own copy. */
  private rollScore(n: number, chain: MidiChain) {
    const index = chain.order.indexOf('piano-roll')
    if (index < 0) return
    const swing = this.rollSwing
    const monitor = this.monitor === n && !!chain.roll && !chain.bypassed.includes('piano-roll')
    const cached = this.rollScores.get(n)
    const prior = cached?.swing === swing ? cached : undefined
    if (prior?.monitor === monitor) return prior
    // Switching monitoring changes only the roll and its downstream devices.
    // Reuse the very same upstream performance that the recorder received.
    const input = prior?.input ?? this.trackHits(n)
    const before = new Map<string, Score>(prior?.before)
    const output = processChain(
      prior ? { ...chain, order: chain.order.slice(index) } : chain,
      before.get('piano-roll') ?? this.trackScore(n, input),
      undefined,
      swing,
      monitor,
      (id, score) => before.set(id, score),
    )
    const result = { input, before, output, swing, monitor }
    this.rollScores.set(n, result)
    return result
  }
  score(n: number, before?: string): Score {
    const chain = this.chains[address(n)]!
    const roll = this.rollScore(n, chain)
    if (roll) return structuredClone(before ? (roll.before.get(before) ?? roll.output) : roll.output)
    return processChain(chain, this.trackScore(n, this.trackHits(n)), before)
  }
  /** MIDI 1.0 wire channels are zero based. FX run before tracks join the channel.
   * Insertion order sends setup before notes and releases before retriggers. */
  messages(stage: 'input' | 'output' | 'local' = 'output') {
    const input = stage === 'input'
    const events: MidiEvent[] = []
    const solo = this.parts.some(p => p.solo)
    const tick = 15 / this.tempo
    for (const n of channelNumbers) {
      const channel = n - 1
      const part = this.channel(n)
      if (!input && (part.mute || (solo && !part.solo))) continue
      const chain = this.chains[n - 1]!
      const status = 0xb0 | channel
      events.push({ seconds: 0, bytes: [0xc0 | channel, part.program] })
      for (const key of midiFields) {
        const cc = midiDials[key][1]
        if (cc !== null) events.push({ seconds: 0, bytes: [status, cc, part[key]] })
      }
      const roll = this.rollScore(n, chain)
      const hits = roll?.input ?? this.trackHits(n)
      const grouped = roll || chain.order.some(id => !isBasic(id) && !chain.bypassed.includes(id))
      if (input || !grouped) {
        const process = input ? undefined : midiProcessor(chain, this.seconds)
        for (const { voice, hit: source } of hits) {
          const hit = process ? process(source) : source
          if (!hit) continue
          events.push(
            { seconds: hit.start, voice, bytes: [0x90 | channel, hit.note, hit.velocity] },
            { seconds: hit.end, voice, bytes: [0x80 | channel, hit.note, 0] },
          )
        }
      } else {
        const result = roll?.output ?? processChain(chain, this.trackScore(n, hits))
        const used = new Set<number>()
        result.notes.forEach((hit, i) => {
          const voice = voiceAddress(used, channelNumbers.length + channel, hit.at, hit.note)
          const on: MidiEvent = {
            seconds: hit.at * tick,
            voice,
            bytes: [0x90 | channel, hit.note, hit.velocity],
          }
          if (
            stage === 'local' &&
            (hit.bend !== undefined || hit.pressure !== undefined || hit.timbre !== undefined || hit.curves)
          )
            on.gesture = structuredClone(hit)
          const release = roll ? releaseStep(result, i) : hit.at + hit.length
          events.push(on, {
            seconds: Math.min(this.seconds, release * tick),
            voice,
            bytes: [0x80 | channel, hit.note, 0],
          })
        })
        if (stage !== 'local') expression(result.notes, channel, tick, events)
        for (const c of result.controls)
          events.push({ seconds: c.at * tick, automation: true, bytes: [status, c.cc, c.value] })
      }
    }
    const rank = (e: MidiEvent) => (e.voice === undefined ? 0 : e.bytes[0] >> 4 === 8 ? 1 : 2)
    return events.sort((a, b) => a.seconds - b.seconds || rank(a) - rank(b))
  }
}
