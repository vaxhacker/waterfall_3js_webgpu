import { waveState, type WaveState } from '@waterfallmusic/sdk/devices/one-state'
import { WavePreview } from '@waterfallmusic/sdk/devices/one-preview'
import { processChain } from '@waterfallmusic/sdk/midi-effects'
import type { MidiOutput } from '@waterfallmusic/sdk/midi-output'
import { channelNumbers, type StepSequence } from '@waterfallmusic/sdk/sequence'

function check(value: number, min = 0, max = 127) {
  if (!Number.isInteger(value) || value < min || value > max) throw RangeError('Invalid MIDI value')
  return value
}

/** Virtual MIDI source. Closing an editor never owns the piano's notes.
 * The audition and keyboard stream are transient. They do not alter the score. */
export class PianoController extends EventTarget {
  private selected = 1
  private state: WaveState | undefined
  private held = new Set<number>()
  private deferred = new Set<number>()
  private pedal = false
  private wheel = 0
  private pitch = 0
  private preview = new WavePreview()
  private label = ''
  private closed = false
  private forwarding = false
  private mutedBefore = false
  private previewed = false
  constructor(
    private sequence: StepSequence,
    private tuning = () => 440,
    private output?: MidiOutput,
  ) {
    super()
    sequence.addEventListener('change', this.sync)
    sequence.addEventListener('song-replaced', this.stop)
    output?.addEventListener('change', this.sync)
    output?.addEventListener('unplug-keys', this.unplug)
    this.sync()
  }
  private unplug = (event: Event) => {
    const n = (event as CustomEvent<number>).detail
    if (!n || n === this.selected) this.stop()
  }
  get channel() {
    return this.selected
  }
  get destination() {
    return this.label
  }
  private muted() {
    const part = this.sequence.channel(this.channel)
    return part.mute || (!part.solo && channelNumbers.some(n => this.sequence.channel(n).solo))
  }
  choose(channel: number) {
    check(channel, 1, 16)
    if (this.closed || this.selected === channel) return
    this.stop()
    this.selected = channel
    this.sync()
    this.dispatchEvent(new Event('change'))
  }
  private sync = () => {
    if (this.closed) return
    const chain = this.sequence.chain(this.channel)
    const wave = chain.order.includes('onewave')
    const bypass = wave && chain.bypassed.includes('onewave')
    const muted = this.muted()
    const state = wave && !bypass && !muted ? waveState(this.sequence, this.channel) : undefined
    let out = !!this.output?.describe().armed.includes(this.channel)
    // Flush the previous destination before changing its gate. A key pressed
    // during mute or before arming must never release another player's note.
    if (
      state !== this.state ||
      muted !== this.mutedBefore ||
      (out && !muted) !== this.forwarding ||
      (this.previewed && (state?.busy || state?.error))
    ) {
      this.stop()
      // Releasing a note can synchronously disconnect a failing port.
      out = !!this.output?.describe().armed.includes(this.channel)
    }
    this.mutedBefore = muted
    this.forwarding = out && !muted
    if (state !== this.state) {
      this.state?.removeEventListener('change', this.sync)
      this.state?.removeEventListener('stop', this.stop)
      this.state = state
      state?.addEventListener('change', this.sync)
      state?.addEventListener('stop', this.stop)
    }
    if (state?.audio) this.preview.load(state.patch, state.audio, this.tuning(), this.sequence.tempo)
    const title = muted
      ? 'Channel muted'
      : bypass
        ? 'One Wave bypassed'
        : state?.error
          ? 'Missing sound'
          : state?.busy
            ? 'Loading…'
            : (state?.row?.title ?? (out ? '' : 'MIDI only'))
    const label = out && !muted ? [title, 'MIDI out'].filter(Boolean).join(' · ') : title
    if (this.label !== label) {
      this.label = label
      this.dispatchEvent(new Event('change'))
    }
  }
  private packet(status: number, key: number, amount: number) {
    const bytes = [status + this.selected - 1, key, amount]
    this.sequence.dispatchEvent(new CustomEvent('piano-midi', { detail: bytes.slice() }))
    if (this.forwarding) this.output?.playKeys(bytes)
  }
  note(note: number, velocity: number) {
    check(note)
    check(velocity)
    if (this.closed || this.held.has(note) === !!velocity) return
    const id = 'keys-' + note
    if (velocity) {
      this.held.add(note)
      if (this.deferred.delete(note)) this.preview.up(id)
      this.packet(144, note, velocity)
      const state = this.state
      // A failed MIDI send can synchronously unplug the keyboard and clear held.
      if (!this.held.has(note) || !state?.audio || state.busy || state.error || this.muted()) return
      const input = {
        notes: [{ at: 0, length: 1, note, velocity }],
        controls: [],
        channel: this.channel,
        tempo: this.sequence.tempo,
        length: 4,
      }
      const hit = processChain(this.sequence.chain(this.channel), input, 'onewave').notes[0]
      if (!hit) return
      this.preview.load(state.patch, state.audio, this.tuning(), this.sequence.tempo)
      this.previewed = true
      this.preview.down(id, hit.note, hit.velocity)
    } else {
      this.held.delete(note)
      this.packet(128, note, 0)
      if (this.previewed) {
        if (this.pedal) this.deferred.add(note)
        else this.preview.up(id)
      }
    }
  }
  cc(key: number, value: number) {
    if (key !== 1 && key !== 64) throw RangeError('Unsupported piano control')
    check(value)
    if (this.closed) return
    if (key === 1) {
      this.wheel = value
      this.preview.expression(this.pitch, (this.wheel * 100) / 127)
    } else {
      this.pedal = value >= 64
      if (!this.pedal) {
        for (const n of this.deferred) this.preview.up('keys-' + n)
        this.deferred.clear()
      }
    }
    this.packet(176, key, value)
  }
  bend(value: number) {
    check(value, -8192, 8191)
    if (this.closed) return
    this.pitch = (value * 100) / (value < 0 ? 8192 : 8191)
    this.preview.expression(this.pitch, (this.wheel * 100) / 127)
    const v = value + 8192
    this.packet(224, v & 127, v >> 7)
  }
  readonly stop = () => {
    const held = [...this.held]
    this.held.clear()
    this.deferred.clear()
    const pedal = this.pedal,
      pitch = this.pitch,
      wheel = this.wheel
    this.pedal = false
    this.pitch = this.wheel = 0
    if (this.previewed) this.preview.stop()
    this.previewed = false
    if (wheel || pitch) this.preview.expression(0, 0)
    for (const key of held) this.packet(128, key, 0)
    if (pedal) this.packet(176, 64, 0)
    if (pitch) this.packet(224, 0, 64)
    if (wheel) this.packet(176, 1, 0)
    if (held.length || pedal || pitch || wheel) this.dispatchEvent(new Event('reset'))
  }
  close() {
    if (this.closed) return
    this.closed = true
    this.stop()
    this.preview.close()
    this.sequence.removeEventListener('change', this.sync)
    this.sequence.removeEventListener('song-replaced', this.stop)
    this.state?.removeEventListener('change', this.sync)
    this.state?.removeEventListener('stop', this.stop)
    this.output?.removeEventListener('change', this.sync)
    this.output?.removeEventListener('unplug-keys', this.unplug)
  }
}
