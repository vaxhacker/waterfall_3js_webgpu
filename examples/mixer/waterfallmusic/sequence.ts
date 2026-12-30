import { drumPad } from '@waterfallsim/sdk/parameters'
import {
  checkedGenerator,
  generatorDefaults,
  generators,
  generate,
  type GeneratorState,
} from '@waterfallmusic/sdk/generators/bank'
import {
  applyMidiEffects,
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
  /** Local rendering only. Wire MIDI and file exports retain the original bytes. */
  drum?: { kit: number; pad: number; duration: number }
  pitchedSource?: number
}
export const channelNumbers = Array.from({ length: 16 }, (_, i) => i + 1)
export const midiFields = Object.keys(midiDials) as MidiDial[]
const voiceCount = 24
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
  private gestures = new Set<{ track: number; model: string; values: Record<string, number> }>()
  /** A performance gesture lives only until its own release or a document swap. */
  holdGenerator(track: number, model: string, values: Record<string, number>) {
    const patch = this.playingPatch(track, model)
    const validated = checkedGenerator({ active: model, patches: { [model]: { ...patch, ...values } } })
    const gesture = {
      track,
      model,
      values: Object.fromEntries(Object.keys(values).map(k => [k, validated.patches[model]![k]!])),
    }
    const notify = () => {
      this.holds++
      this.dispatchEvent(new Event('change'))
    }
    this.gestures.add(gesture)
    notify()
    return () => {
      if (this.gestures.delete(gesture)) notify()
    }
  }
  playingPatch(track: number, model: string) {
    const source = this.sources[address(track)]!
    if (!Object.hasOwn(generators, model)) throw RangeError('Unknown generator')
    const patch = { ...(source.patches[model] ?? generatorDefaults(generators[model]!)) }
    for (const g of this.gestures) if (g.track === track && g.model === model) Object.assign(patch, g.values)
    return patch
  }
  generator(track: number) {
    return structuredClone(this.sources[address(track)]!)
  }
  setGenerator(track: number, state: GeneratorState) {
    const i = address(track),
      before = this.sources[i]!,
      next = checkedGenerator(state)
    this.sources[i] = next
    const timbre = (g: GeneratorState, key: string) =>
      g.active
        ? (g.patches[g.active]?.[key] ?? generators[g.active]?.dials.find(d => d.key === key)?.value)
        : undefined
    // A live source change has to rebuild the render even for identical notes.
    // A preview or face selection cannot invalidate a different playing voice.
    if (
      before.active === next.active &&
      timbre(before, 'voiceKit') === timbre(next, 'voiceKit') &&
      timbre(before, 'pitchedSource') === timbre(next, 'pitchedSource') &&
      !!before.layer === !!next.layer &&
      JSON.stringify(this.generated(track, before)) === JSON.stringify(this.generated(track, next))
    ) {
      this.revision++
      this.dispatchEvent(new Event('generator-patch'))
    } else this.changed()
  }
  protected stepSpacing(_track: number) {
    return 1
  }
  /** Read the original grid without recursively consuming generator output.
   * Swing, track transforms, channel FX and routing are applied once later. */
  inputHits(track: number) {
    const row = this.cells[address(track)]!
    const spacing = this.stepSpacing(track)
    const hits = []
    for (let i = 0; i < this.length * 2 && i * spacing < this.length; i++) {
      const step = row[i % this.length]!
      if (step.velocity)
        hits.push({
          at: i * spacing,
          length: Math.min(this.length - i * spacing, (spacing * step.gate) / 100),
          note: step.note,
          velocity: step.velocity,
        })
    }
    return hits
  }
  generated(track: number, state: GeneratorState) {
    const input = state.active && state.patches[state.active]?.stepSource ? this.inputHits(track) : undefined
    return generate(state, this.length, input)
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
  generatorPosition(seconds: number) {
    return (this.patternTime(seconds) * this.tempo) / 15
  }
  protected generatorOnset(t: number) {
    return t
  }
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
  private holds = 0
  /** Includes transient controller holds. The saved document revision excludes them. */
  get performanceVersion() {
    return this.revision + this.holds
  }
  get version() {
    return this.revision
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
    this.racks = structuredClone(source.racks)
    this.sources = structuredClone(source.sources)
    this.cells = structuredClone(source.cells)
    this.bpm = source.bpm
    this.span = source.span
    this.held.clear()
    this.gestures.clear()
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
      tracks: channelNumbers.map(n => ({
        ...this.track(n),
        generator: this.generator(n),
        effects: this.effects(n),
        steps: this.steps(n),
      })),
    }
  }
  enabled(n: number) {
    const output = this.track(n)
    const part = this.channel(output.channel)
    return (
      !output.mute &&
      (!this.outputs.some(t => t.solo) || output.solo) &&
      !part.mute &&
      (!this.parts.some(p => p.solo) || part.solo)
    )
  }
  protected onset(_track: number, step: number) {
    return step
  }
  /** MIDI 1.0 wire channels are zero based. FX run before tracks join the channel.
   * Insertion order sends setup before notes and releases before retriggers. */
  messages() {
    const events: MidiEvent[] = []
    const solo = this.parts.some(p => p.solo)
    const tick = 15 / this.tempo
    for (const n of channelNumbers) {
      const channel = n - 1
      const part = this.channel(n)
      const active = !part.mute && (!solo || part.solo)
      if (active) {
        const status = 0xb0 | channel
        events.push({ seconds: 0, bytes: [0xc0 | channel, part.program] })
        for (const key of midiFields) {
          const cc = midiDials[key][1]
          if (cc !== null) events.push({ seconds: 0, bytes: [status, cc, part[key]] })
        }
      }
      this.outputs.forEach((track, i) => {
        if (track.channel !== n || track.mute || (this.outputs.some(t => t.solo) && !track.solo)) return
        const source = this.sources[i]!
        if (source.active) {
          // A generator temporarily takes the place of the cells. The cells
          // survive every edit and reappear untouched when Steps is selected.
          const spec = generators[source.active]!
          const preset = source.patches[source.active]
          const drumMenu = spec.dials.find(d => d.key === 'voiceKit')
          const kit = preset?.voiceKit ?? drumMenu?.value
          const pitchedSource =
            preset?.pitchedSource ?? spec.dials.find(d => d.key === 'pitchedSource')?.value
          const linear = !!spec.linearPads && (!preset || spec.linearPads(preset))
          const playing = this.gestures.size
            ? { active: source.active, patches: { [source.active]: this.playingPatch(i + 1, source.active) } }
            : source
          const used = new Set<number>()
          for (const hit of this.generated(i + 1, playing)) {
            const dest = hit.channelOverride ?? n
            const addressed = this.channel(dest)
            if (addressed.mute || (solo && !addressed.solo)) continue
            const note = hit.note + track.transpose
            const velocity = Math.min(127, Math.round((hit.velocity * track.velocityScale) / 100))
            if (!velocity || note < 0 || note > 127) continue
            const played = applyMidiEffects(
              this.racks[i]!,
              {
                velocity,
                note,
                start: this.generatorOnset(hit.at) * tick,
                end: this.generatorOnset(hit.at + hit.length) * tick,
              },
              this.seconds,
            )
            if (!played) continue
            // Address a voice by its time and pitch. A list index would move when
            // another step is edited and attack every sounding note again.
            let voice = 1024 + (i * 16384 + Math.round(hit.at * 480)) * 128 + hit.note
            while (used.has(voice)) voice += 2 ** 32
            used.add(voice)
            const pad = hit.padOverride ?? drumPad(played.note, linear)
            const bank = hit.kitOverride ?? kit
            if (
              kit &&
              (!Number.isInteger(pad) ||
                pad < 0 ||
                pad >= 16 ||
                !Number.isInteger(bank) ||
                !bank ||
                bank < 1 ||
                bank > (drumMenu?.max ?? 0))
            )
              throw RangeError('Invalid drum override')
            const local =
              kit && bank
                ? {
                    drum: {
                      kit: bank === spec.synthKit ? 0 : bank,
                      pad,
                      duration: played.end - played.start,
                    },
                  }
                : {}
            events.push(
              {
                seconds: played.start,
                voice,
                ...local,
                ...(pitchedSource ? { pitchedSource } : {}),
                bytes: [0x90 | (dest - 1), played.note, played.velocity],
              },
              { seconds: played.end, voice, bytes: [0x80 | (dest - 1), played.note, 0] },
            )
          }
          if (!source.layer) return
        }
        if (!active) return
        // The fastest PX rate is eight notes per beat. Revisit the lane when
        // its clock wraps before the song loop, and truncate at the boundary.
        for (let j = 0; j < this.length * 2; j++) {
          const s = this.cells[i]![j % this.length]!
          const start = this.onset(i + 1, j)
          if (start >= this.length) break
          const velocity = Math.min(127, Math.round((s.velocity * track.velocityScale) / 100))
          const note = s.note + track.transpose
          if (!velocity || note < 0 || note > 127) continue
          const voice = i * voiceCount * 2 + j
          const end = Math.min(this.length, this.onset(i + 1, j + 1))
          const hit = applyMidiEffects(
            this.racks[i]!,
            {
              note,
              velocity,
              start: start * tick,
              end: (start + ((end - start) * s.gate) / 100) * tick,
            },
            this.seconds,
          )
          if (!hit) continue
          events.push(
            { seconds: hit.start, voice, bytes: [0x90 | channel, hit.note, hit.velocity] },
            { seconds: hit.end, voice, bytes: [0x80 | channel, hit.note, 0] },
          )
        }
      })
    }
    const rank = (e: MidiEvent) => (e.voice === undefined ? 0 : e.bytes[0] >> 4 === 8 ? 1 : 2)
    return events.sort((a, b) => a.seconds - b.seconds || rank(a) - rank(b))
  }
}
