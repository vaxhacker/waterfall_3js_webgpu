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
}
export interface MidiEvent {
  seconds: number
  bytes: [number, number] | [number, number, number]
  /** Match the release to the right voice even when two tracks hit the same key. */
  voice?: number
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
  private outputs = channelNumbers.map(channel => ({ channel, transpose: 0, velocityScale: 100 }))
  private cells = channelNumbers.map(() =>
    Array.from({ length: voiceCount }, () => ({ note: 60, velocity: 0, gate: 85 })),
  )
  private held = new Map<number, Partial<Record<MidiDial, number>>>()
  private bpm = 120
  private span = 16
  private revision = 0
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
  private changed() {
    this.revision++
    this.dispatchEvent(new Event('change'))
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
    this.dispatchEvent(new Event('change'))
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
      tracks: channelNumbers.map(n => ({ ...this.track(n), steps: this.steps(n) })),
    }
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
      if (part.mute || (solo && !part.solo)) continue
      const status = 0xb0 | channel
      events.push({ seconds: 0, bytes: [0xc0 | channel, part.program] })
      for (const key of midiFields) {
        const cc = midiDials[key][1]
        if (cc !== null) events.push({ seconds: 0, bytes: [status, cc, part[key]] })
      }
      this.outputs.forEach((track, i) => {
        if (track.channel !== n) return
        this.cells[i]!.slice(0, this.length).forEach((s, j) => {
          const velocity = Math.min(127, Math.round((s.velocity * track.velocityScale) / 100))
          const note = s.note + track.transpose
          if (!velocity || note < 0 || note > 127) return
          const voice = i * voiceCount + j
          events.push(
            { seconds: j * tick, voice, bytes: [0x90 | channel, note, velocity] },
            { seconds: (j + s.gate / 100) * tick, voice, bytes: [0x80 | channel, note, 0] },
          )
        })
      })
    }
    const rank = (e: MidiEvent) => (e.voice === undefined ? 0 : e.bytes[0] >> 4 === 8 ? 1 : 2)
    return events.sort((a, b) => a.seconds - b.seconds || rank(a) - rank(b))
  }
}
