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
  generatorPosition(seconds: number) {
    return (this.patternTime(seconds) * this.tempo) / 15
  }
  protected generatorOnset(t: number) {
    return t
  }
  private chains = channelNumbers.map(() => emptyMidiChain())
  private racks = channelNumbers.map(() => defaultMidiEffects())
  // Extra sends are parallel to the primary send. Channels never feed tracks,
  // so even a fully connected patch has just one pass through each chain.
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
  private held = new Map<number, Partial<Record<MidiDial, number>>>()
  private bpm = 120
  private span = 16
  private revision = 0
  private previewEdits = 0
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
    this.layers = structuredClone(source.layers)
    this.racks = structuredClone(source.racks)
    this.sources = structuredClone(source.sources)
    this.chains = structuredClone(source.chains)
    this.cells = structuredClone(source.cells)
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
    this.layers[i] = [...channels]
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
      chains: channelNumbers.map(n => this.chain(n)),
      tracks: channelNumbers.map(n => ({
        ...this.track(n),
        layers: this.layerChannels(n),
        generator: this.generator(n),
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
      { notes, length: this.length, tempo: this.tempo, channel: n, controls: [] },
      before,
    )
  }
  /** MIDI 1.0 wire channels are zero based. FX run before tracks join the channel.
   * Insertion order sends setup before notes and releases before retriggers. */
  messages(stage: 'input' | 'output' = 'output') {
    const input = stage === 'input'
    const events: MidiEvent[] = []
    const generated = new Map<number, ReturnType<typeof generate>>()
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
      // Channel is part of the voice identity. Removing a parallel send
      // releases only that copy, even for the same note, track and beat.
      const send = (i: number, sourceVoice: number, source: MidiHit) => {
        const voice = sourceVoice * channelNumbers.length + channel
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
        if (!this.enabled(i + 1, input, n)) return
        const source = this.sources[i]!
        if (source.active) {
          const phrase = generated.get(i) ?? generate(source, this.length)
          generated.set(i, phrase)
          phrase.forEach((hit, event) => {
            const note = hit.note + track.transpose
            const velocity = Math.min(127, Math.round((hit.velocity * track.velocityScale) / 100))
            if (!velocity || note < 0 || note > 127) return
            const start = this.generatorOnset(hit.at) * tick
            const end = this.generatorOnset(hit.at + hit.length) * tick
            if (end > start) send(i, 1024 + i * 512 + event, { note, velocity, start, end })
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
      if (grouped) {
        const result = processChain(chain, {
          notes: sourceNotes.sort((a, b) => a.at - b.at),
          length: this.length,
          tempo: this.tempo,
          channel: n,
          controls: [],
        })
        result.notes.forEach((hit, i) => {
          const voice = (1024 + 512 * channelNumbers.length + i) * channelNumbers.length + channel
          events.push(
            { seconds: hit.at * tick, voice, bytes: [0x90 | channel, hit.note, hit.velocity] },
            {
              seconds: Math.min(this.seconds, (hit.at + hit.length) * tick),
              voice,
              bytes: [0x80 | channel, hit.note, 0],
            },
          )
        })
        expression(result.notes, channel, tick, events)
        for (const c of result.controls)
          events.push({ seconds: c.at * tick, automation: true, bytes: [status, c.cc, c.value] })
      }
    }
    const rank = (e: MidiEvent) => (e.voice === undefined ? 0 : e.bytes[0] >> 4 === 8 ? 1 : 2)
    return events.sort((a, b) => a.seconds - b.seconds || rank(a) - rank(b))
  }
}
