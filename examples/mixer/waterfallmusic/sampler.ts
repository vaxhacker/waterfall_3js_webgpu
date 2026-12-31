import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { css, html, type PropertyValues } from 'lit'
import { toggleButton } from '@waterfallsim/sdk/controls'
import '@waterfallmusic/sdk/dropdown'
import { DocumentHistory } from '@waterfallsim/sdk/history'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { dialField } from '@waterfallsim/studio/ui/panel-dial'
import { midiPan, placeStereo } from '@waterfallmusic/sdk/devices/stereo-pan'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { applyExpression, decodePart } from '@waterfallmusic/sdk/receiver'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'

const rate = 48000
const maxSeconds = 30
const maxBytes = 32 * 1024 * 1024
const padNumbers = Array.from({ length: 16 }, (_, i) => i + 1)
const digits = (n: number) => String(n).padStart(2, '0')
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export interface SamplerRouting {
  channel: number
  /** Lowest MIDI note of a consecutive bank of 16 pads. */
  baseNote: number
  /** 0 plays the bank. 1–16 selects one pad for chromatic playback. */
  keyPad: number
}

export interface SampleSettings {
  /** Trim in source frames. Start is inclusive and end is exclusive. */
  start: number
  end: number
  root: number
  cents: number
  level: number
  gate: boolean
  reverse: boolean
}

interface Source {
  readonly frames: number
  readonly sampleRate: number
  readonly channels: readonly Float32Array[]
  readonly peaks: readonly number[]
}
interface Slot {
  source: Source
  settings: SampleSettings
}
interface Bank extends SamplerRouting {
  /** Which of the tracks that have used this channel number was chosen. */
  track: number
  pads: readonly (Slot | null)[]
}

function integer(label: string, n: number, min: number, max: number) {
  if (!Number.isInteger(n) || n < min || n > max)
    throw new RangeError(`${label} must be an integer from ${min} to ${max}`)
  return n
}

function patch<T extends object>(value: T, changes: Partial<T>) {
  for (const key of Object.keys(changes))
    if (!Object.hasOwn(value, key)) throw new RangeError('Unknown sampler setting ' + key)
  return { ...value, ...changes }
}

function copySource(buffer: AudioBuffer): Source {
  const { length: frames, sampleRate, numberOfChannels } = buffer
  integer('Channels', numberOfChannels, 1, 2)
  if (
    !Number.isFinite(sampleRate) ||
    sampleRate <= 0 ||
    frames < 1 ||
    frames > sampleRate * maxSeconds ||
    frames * numberOfChannels * 4 > maxBytes
  )
    throw new RangeError('Use a mono or stereo sample up to 30 seconds and 32 MiB of decoded audio.')
  // Never keep a reference to caller-owned PCM or publish it through describe().
  const channels = Array.from({ length: numberOfChannels }, (_, i) => buffer.getChannelData(i).slice())
  const peaks = Array<number>(Math.min(384, frames)).fill(0)
  for (const channel of channels) {
    for (let i = 0; i < frames; i++) {
      const sample = Math.abs(channel[i]!)
      if (!Number.isFinite(sample)) throw new RangeError('Sample contains invalid audio data.')
      const bin = Math.floor((i * peaks.length) / frames)
      peaks[bin] = Math.max(peaks[bin]!, Math.min(1, sample))
    }
  }
  return { sampleRate, frames, channels, peaks: Object.freeze(peaks) }
}

/** Pad addresses are 1-based. Headless callers can load a rendered buffer and
 * print a cycle without mounting the panel or starting a playback clock. */
export class MidiSampler extends EventTarget {
  private history: DocumentHistory<Bank>

  constructor(input = 10) {
    super()
    this.history = new DocumentHistory<Bank>({
      channel: integer('Channel', input, 0, 16),
      track: 0,
      baseNote: 36,
      keyPad: 0,
      pads: padNumbers.map(() => null),
    })
  }

  // A channel number passes from one track to the next. A step that names an
  // earlier track reads as unassigned until that same track returns, so
  // removing one is not a step in the sampler's history.
  private readonly tracks = new Map<number, number>()
  private trackCount = 0
  private trackOn(channel: number) {
    return this.tracks.get(channel) ?? 0
  }
  private setTrack(channel: number, track: number) {
    const before = this.routing.channel
    this.tracks.set(channel, track)
    this.checkpoint = undefined
    if (before !== this.routing.channel) this.changed()
  }
  /** The track on this channel is gone. Call the result when it returns. */
  release(channel: number): () => void {
    const track = this.trackOn(channel)
    this.setTrack(channel, ++this.trackCount)
    return () => this.setTrack(channel, track)
  }
  /** Put the Sampler on a track, or on none with 0. The chain has its own undo
   * for this, so every step of the pads moves along. */
  place(channel: number) {
    const track = this.trackOn(integer('Channel', channel, 0, 16))
    this.history = DocumentHistory.restore(this.history.snapshot(), bank => ({
      ...(bank as Bank),
      channel,
      track,
    }))
    this.changed()
  }
  /** Take the input of another song. The pads stay, and earlier steps no
   * longer name a track, because the tracks they named belong to the last song. */
  install(channel: number) {
    this.checkpoint = undefined
    const kept = this.routing.channel === channel ? channel : 0
    for (const n of padNumbers) if (n !== kept) this.tracks.set(n, ++this.trackCount)
    this.route({ channel })
  }
  get routing(): SamplerRouting {
    const { channel, track, baseNote, keyPad } = this.history.value
    return { channel: track === this.trackOn(channel) ? channel : 0, baseNote, keyPad }
  }

  /** A branch shares immutable takes with the pad editor. Keep its own
   * undo position too, so a pad Undo can itself be undone. */
  private checkpoint: ReturnType<MidiSampler['remember']> | undefined
  private remember() {
    const history = this.history.snapshot()
    const tracks = new Map(this.tracks)
    const sources = new Set(history.values.flatMap(bank => bank.pads.flatMap(slot => slot?.source ?? [])))
    return {
      current: this.history.value,
      sources,
      restore: () => {
        this.history = DocumentHistory.restore(history, bank => bank as Bank)
        this.tracks.clear()
        for (const [channel, track] of tracks) this.tracks.set(channel, track)
        this.changed()
      },
    }
  }
  rememberPads() {
    this.checkpoint ??= this.remember()
    return this.checkpoint
  }

  /** Take over another sampler's bank and input. Its sounds are shared, since
   * no edit changes a loaded sound. */
  replaceFrom(other: MidiSampler) {
    const { channel } = other.routing
    const track = this.trackOn(channel)
    this.history = new DocumentHistory<Bank>({ ...other.history.value, channel, track })
    this.changed()
  }

  private slot(pad: number) {
    return this.history.value.pads[integer('Pad', pad, 1, 16) - 1]
  }

  pad(pad: number) {
    const slot = this.slot(pad)
    if (!slot) return null
    const { source, settings } = slot
    return {
      ...settings,
      frames: source.frames,
      sampleRate: source.sampleRate,
      channels: source.channels.length,
    }
  }

  /** Snapshot linked sources once for an instrument render. Keep file names,
   * handles and writable references out of device patches. */
  private pool?: {
    pads: Bank['pads']
    sources: { id: string; rate: number; left: Float32Array; right: Float32Array }[]
  }
  instrumentSources() {
    const { pads } = this.history.value
    if (this.pool?.pads === pads) return this.pool.sources
    const sources = padNumbers.flatMap(n => {
      const slot = this.slot(n)
      if (!slot) return []
      const { source } = slot
      const left = source.channels[0]!.slice()
      const right = source.channels[1]?.slice() ?? left
      return [{ id: 'pad-' + n, rate: source.sampleRate, left, right }]
    })
    this.pool = { pads, sources }
    return sources
  }
  waveform(pad: number): readonly number[] {
    return this.slot(pad)?.source.peaks ?? []
  }

  describe() {
    return { ...this.routing, pads: padNumbers.map(n => this.pad(n)) }
  }

  padForNote(note: number) {
    const { keyPad, baseNote } = this.history.value
    const pad = integer('Note', note, 0, 127) - baseNote + 1
    return keyPad || (pad >= 1 && pad <= 16 ? pad : 0)
  }

  get canUndo() {
    return this.history.canUndo
  }
  get canRedo() {
    return this.history.canRedo
  }

  private changed() {
    this.checkpoint = undefined
    this.stopAudition()
    this.dispatchEvent(new Event('change'))
  }
  undo() {
    if (!this.canUndo) return
    this.history.undo()
    this.changed()
  }
  redo() {
    if (!this.canRedo) return
    this.history.redo()
    this.changed()
  }

  private save(bank: Bank, group?: string) {
    this.history.edit(bank, group)
    // Keep up to 64 edits and 64 MiB of *retired* audio. Snapshots share immutable
    // sources, so changing a dial never clones a sample or evicts it from a live bank.
    const { values } = this.history.snapshot()
    const seen = new Set<Source>()
    let bytes = 0
    let first = values.length
    for (let i = values.length - 1; i >= Math.max(0, values.length - 65); i--) {
      for (const slot of values[i]!.pads) {
        if (!slot || seen.has(slot.source)) continue
        seen.add(slot.source)
        if (i !== values.length - 1) bytes += slot.source.channels.length * slot.source.frames * 4
      }
      if (bytes > 64 * 1024 * 1024) break
      first = i
    }
    if (first > 0) {
      this.history = new DocumentHistory<Bank>(values[first]!)
      // Keep an in-progress gesture grouped even when it evicts the oldest step.
      for (let i = first + 1; i < values.length; i++)
        this.history.edit(values[i]!, i === values.length - 1 ? group : undefined)
    }
    this.changed()
  }
  commit() {
    this.history.commit()
  }

  route(changes: Partial<SamplerRouting>) {
    const bank = this.history.value
    const next = patch(this.routing, changes)
    integer('Channel', next.channel, 0, 16)
    integer('Base note', next.baseNote, 0, 112)
    integer('Key pad', next.keyPad, 0, 16)
    // Editing another field must not forget which removed track this bank belongs to.
    const { channel, track } =
      changes.channel === undefined ? bank : { channel: next.channel, track: this.trackOn(next.channel) }
    if (
      channel === bank.channel &&
      track === bank.track &&
      next.baseNote === bank.baseNote &&
      next.keyPad === bank.keyPad
    )
      return
    this.save({ ...bank, ...next, channel, track })
  }

  private replace(pad: number, slot: Slot | null, group?: string) {
    const bank = this.history.value
    const pads = bank.pads.slice()
    pads[pad - 1] = slot
    this.save({ ...bank, pads }, group)
  }

  loadBuffer(pad: number, buffer: AudioBuffer) {
    integer('Pad', pad, 1, 16)
    const source = copySource(buffer)
    this.replace(pad, {
      source,
      settings: { start: 0, end: source.frames, root: 60, cents: 0, level: 100, gate: false, reverse: false },
    })
  }
  clear(pad: number) {
    if (this.slot(pad)) this.replace(pad, null)
  }
  /** Pass a common group while dragging one control, then call commit(). */
  edit(pad: number, changes: Partial<SampleSettings>, group?: string) {
    const slot = this.slot(pad)
    if (!slot) throw new RangeError('Sample a take on this pad before editing.')
    const s = patch(slot.settings, changes)
    integer('Start', s.start, 0, slot.source.frames - 1)
    integer('End', s.end, s.start + 1, slot.source.frames)
    integer('Root', s.root, 0, 127)
    integer('Tune', s.cents, -2400, 2400)
    integer('Level', s.level, 0, 100)
    if (typeof s.reverse !== 'boolean' || typeof s.gate !== 'boolean')
      throw new TypeError('Reverse and gate must be booleans.')
    if ((Object.keys(s) as (keyof SampleSettings)[]).every(k => s[k] === slot.settings[k])) return
    this.replace(pad, { ...slot, settings: s }, group && `${pad}/${group}`)
  }

  /** `version` is the sound version of the song, which decides how it pans. */
  render(sequence: StepSequence, version?: number): AudioBuffer | undefined {
    const bank = this.history.value
    const { channel } = this.routing
    if (!channel || !bank.pads.some(Boolean)) return
    return this.renderPart(decodePart(channel, sequence.messages()), sequence.seconds, undefined, version)
  }

  /** Audition an edited pad at its root without writing notes or changing mixer settings. */
  preview(pad: number) {
    const slot = this.slot(pad)
    if (!slot) return
    const { start, end, cents, root } = slot.settings
    const duration = Math.min(maxSeconds, (end - start) / slot.source.sampleRate / 2 ** (cents / 1200))
    return this.renderPart(
      {
        notes: [{ start: 0, duration, note: root, velocity: 96 }],
        volume: 100,
        expression: 127,
        pan: 64,
        program: 0,
      },
      duration,
      pad,
    )
  }

  private auditionContext?: AudioContext
  get auditioning() {
    return !!this.auditionContext
  }
  stopAudition() {
    const context = this.auditionContext
    if (!context) return
    delete this.auditionContext
    if (context.state !== 'closed') void context.close()
    this.dispatchEvent(new Event('audition'))
  }
  /** Play only on explicit request. A late completion from a replaced voice
   * must never close its successor or publish a stale permission error. */
  async audition(pad: number) {
    const audio = this.preview(pad)
    this.stopAudition()
    if (!audio) return
    const context = new AudioContext()
    this.auditionContext = context
    try {
      const voice = context.createBufferSource()
      voice.buffer = audio
      voice.connect(context.destination)
      voice.onended = () => {
        if (this.auditionContext === context) this.stopAudition()
      }
      voice.start()
      const ready = context.resume()
      this.dispatchEvent(new Event('audition'))
      await ready
    } catch (error) {
      if (this.auditionContext !== context) return
      this.stopAudition()
      throw error
    }
  }

  private renderPart(
    { notes, volume, expression, expressionChanges, pan }: ReturnType<typeof decodePart>,
    seconds: number,
    preview?: number,
    version?: number,
  ) {
    const bank = this.history.value
    if (!volume || (!expression && !expressionChanges)) return
    const gain = (volume * (expressionChanges ? 127 : expression)) / (127 * 127)
    const length = Math.ceil(seconds * rate)
    let output: AudioBuffer | undefined
    for (const hit of notes) {
      const slot = bank.pads[(preview ?? this.padForNote(hit.note)) - 1]
      if (!slot || !slot.settings.level || !hit.velocity) continue
      const { source, settings: s } = slot
      const delta = !preview && bank.keyPad ? hit.note - s.root : 0
      const stride = (source.sampleRate / rate) * 2 ** ((delta + s.cents / 100) / 12)
      const start = Math.round(hit.start * rate)
      const end = Math.min(
        length,
        start + Math.ceil((s.end - s.start) / stride),
        s.gate ? Math.round((hit.start + hit.duration) * rate) : length,
      )
      if (end <= start) continue
      output ??= new AudioBuffer({ numberOfChannels: 2, length, sampleRate: rate })
      for (let side = 0; side < 2; side++) {
        const input = source.channels[side] ?? source.channels[0]!
        const out = output.getChannelData(side)
        const level = gain * (hit.velocity / 127) * (s.level / 100)
        for (let i = start; i < end; i++) {
          // Interpolate only within the trim, including for fractional reverse reads.
          const offset = (i - start) * stride
          const pos = clamp(s.reverse ? s.end - 1 - offset : s.start + offset, s.start, s.end - 1)
          const a = Math.floor(pos)
          const b = Math.min(a + 1, s.end - 1)
          out[i] = out[i]! + (input[a]! + (input[b]! - input[a]!) * (pos - a)) * level
        }
      }
    }
    if (output && expressionChanges) applyExpression(output, expression, expressionChanges)
    // Clip once, after summing overlapping voices, so voice order doesn't change the mix.
    // Pan afterwards, so moving a loud pad to one side never distorts it.
    // Older songs were turned down first, so overlapping pads clipped less.
    if (output) {
      const sides = [output.getChannelData(0), output.getChannelData(1)] as const
      const place = () => pan !== 64 && placeStereo(...sides, midiPan(pan, version))
      if (version === 0) place()
      for (const data of sides) for (let i = 0; i < data.length; i++) data[i] = clamp(data[i]!, -1, 1)
      if (version !== 0) place()
    }
    return output
  }
}

type Trim = Pick<SampleSettings, 'start' | 'end'>

/** Selection and unfinished trim gestures belong to the view, never to the bank. */
export class SamplerPanel extends SequencePanel {
  static override properties = {
    ...SequencePanel.properties,
    sampler: { attribute: false },
    capture: { attribute: false },
  }
  declare sampler: MidiSampler
  private selected = 1
  declare capture: (() => AudioBuffer) | undefined
  private message = ''
  private dragging?: { id: number; edge: keyof Trim; frames: number; trim: Trim }
  private dialing = false

  private showAudition = () => this.requestUpdate()
  private auditionPad = async () => {
    if (this.sampler.auditioning) return this.sampler.stopAudition()
    try {
      await this.sampler.audition(this.selected)
    } catch {
      this.message = 'Could not play the preview. Check audio permissions.'
      this.requestUpdate()
    }
  }

  private refreshBank = () => {
    this.message = ''
    this.cancelTrim()
    this.requestUpdate()
  }
  override connectedCallback() {
    super.connectedCallback()
    this.sampler?.addEventListener('change', this.refreshBank)
    this.sampler?.addEventListener('audition', this.showAudition)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (changed.has('sampler')) {
      const old = changed.get('sampler')
      old?.removeEventListener('change', this.refreshBank)
      old?.removeEventListener('audition', this.showAudition)
      old?.stopAudition()
      this.sampler.addEventListener('audition', this.showAudition)
      this.sampler.addEventListener('change', this.refreshBank)
      this.refreshBank()
    }
  }
  override disconnectedCallback() {
    this.sampler?.removeEventListener('change', this.refreshBank)
    this.sampler?.removeEventListener('audition', this.showAudition)
    this.sampler?.stopAudition()
    this.endDial()
    this.refreshBank()
    super.disconnectedCallback()
  }
  private select(pad: number) {
    if (this.selected === pad) return
    this.sampler.stopAudition()
    this.selected = pad
    this.refreshBank()
  }

  private capturePad = () => {
    if (!this.capture) return
    try {
      this.sampler.loadBuffer(this.selected, this.capture())
    } catch (error) {
      this.message = error instanceof Error ? error.message : 'Could not sample WF-33.'
      this.requestUpdate()
    }
  }

  private cancelTrim = () => {
    if (!this.dragging) return
    delete this.dragging
    window.removeEventListener('blur', this.cancelTrim)
    window.removeEventListener('keydown', this.escape, true)
    this.requestUpdate()
  }
  private escape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    this.cancelTrim()
  }
  private frame(e: PointerEvent, frames: number) {
    const rect = (e.currentTarget as Element).getBoundingClientRect()
    return Math.round(((e.clientX - rect.left) / rect.width) * frames)
  }
  private beginTrim = (e: PointerEvent) => {
    if (this.dragging || e.button !== 0 || !e.isPrimary) return
    const pad = this.sampler.pad(this.selected)
    if (!pad) return
    const { start, end, frames } = pad
    const pointer = this.frame(e, frames)
    const edge = Math.abs(pointer - start) <= Math.abs(pointer - end) ? 'start' : 'end'
    this.dragging = { id: e.pointerId, edge, frames, trim: { start, end } }
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    window.addEventListener('blur', this.cancelTrim)
    window.addEventListener('keydown', this.escape, true)
    this.moveTrim(e)
  }
  private moveTrim = (e: PointerEvent) => {
    if (this.dragging?.id !== e.pointerId) return
    const { edge, frames, trim } = this.dragging
    const frame = this.frame(e, frames)
    if (edge === 'start') trim.start = clamp(frame, 0, trim.end - 1)
    else trim.end = clamp(frame, trim.start + 1, frames)
    this.requestUpdate()
  }
  private finishTrim = (e: PointerEvent) => {
    if (this.dragging?.id !== e.pointerId) return
    this.moveTrim(e)
    const { trim } = this.dragging
    this.cancelTrim()
    this.sampler.edit(this.selected, trim)
  }
  private endDial = () => {
    if (this.dialing) this.sampler.commit()
    this.dialing = false
  }

  private pads() {
    const bank = this.sampler
    const { channel, baseNote, keyPad } = bank.routing
    const part = decodePart(channel, this.sequence.messages())
    const hits = padNumbers.map(() => 0)
    for (const note of part.notes) {
      const pad = bank.padForNote(note.note)
      if (pad) hits[pad - 1] = hits[pad - 1]! + 1
    }
    return html`<div class="bank" role="group" aria-label="Choose a pad to edit">
    ${padNumbers.map(n => {
      const loaded = !!bank.pad(n)
      const label = keyPad ? (n === keyPad ? 'All keys' : 'Off') : 'N ' + (baseNote + n - 1)
      return html`<button class="pad" aria-pressed=${this.selected === n}
        title=${label}
        aria-label=${`Pad ${digits(n)}, ${label}, ${loaded ? 'loaded' : 'empty'}, ${hits[n - 1]} hits`}
        ?data-loaded=${loaded} @click=${() => this.select(n)}>
        <b>${digits(n)}</b><small>${hits[n - 1] ? `×${hits[n - 1]}` : loaded ? '●' : '○'}</small>
        <span>${label}</span>
      </button>`
    })}
    </div>`
  }

  private editor() {
    const bank = this.sampler
    const n = this.selected
    const pad = bank.pad(n)
    if (!pad)
      return html`<div class="empty">
      <strong>Pad ${digits(n)} is empty</strong>
      <span>${this.capture ? 'Sample a pattern from WF-33, then trim and tune it.' : 'No take on this pad.'}</span>
      <span>Mono or stereo · up to ${maxSeconds} seconds · session only</span>
    </div>`
    const { start, end } = this.dragging?.trim ?? pad
    const { frames, sampleRate, channels, root, cents, level, gate, reverse } = pad
    const left = (start / frames) * 100
    const right = (end / frames) * 100
    const peaks = bank.waveform(n)
    const path = peaks.map((peak, i) => `M${i + 0.5} ${50 - peak * 49}v${peak * 98}`).join('')
    const edit = (changes: Partial<SampleSettings>) =>
      bank.edit(n, changes, this.dialing ? Object.keys(changes)[0] : undefined)
    return html`<div class="screen">
      <div class="readout">
        <span>${channels === 2 ? 'Stereo' : 'Mono'} · ${sampleRate / 1000} kHz</span>
        <b>${reverse ? '◀' : '▶'} ${(((end - start) * 1000) / sampleRate).toFixed(2)} ms</b>
      </div>
      <div class="wave" role="img" aria-label=${`Trim from frame ${start} to ${end} of ${frames}`}
        title="Drag the nearest edge or enter the exact frame below"
        @pointerdown=${this.beginTrim} @pointermove=${this.moveTrim} @pointerup=${this.finishTrim}
        @pointercancel=${this.cancelTrim} @lostpointercapture=${this.cancelTrim}>
        <svg viewBox=${`0 0 ${peaks.length} 100`} preserveAspectRatio="none" aria-hidden="true">
          <path stroke="currentColor" stroke-width="1.1" d=${path}></path>
        </svg>
        <div class="trim" style=${`left:${left}%;right:${100 - right}%`}></div>
      </div>
      <div class="readout">
        ${numberField('Start', start, 0, end - 1, 'First source frame', v => edit({ start: v }), true)}
        ${numberField('End', end, start + 1, frames, 'First excluded source frame', v => edit({ end: v }), true)}
        <button ?disabled=${start === 0 && end === frames} @click=${() => edit({ start: 0, end: frames })}>Full trim</button>
      </div>
    </div>
    <div class="controls" @pointerdown=${(event: PointerEvent) => {
      this.dialing = (event.target as Element).localName === 'panel-dial'
    }} @pointerup=${this.endDial} @lostpointercapture=${this.endDial} @pointercancel=${this.endDial}>
      ${dialField('Level %', level, 0, 100, 'Pad level before MIDI volume', v => edit({ level: v }))}
      ${dialField('Tune ¢', cents, -2400, 2400, 'Fine tuning in cents', v => edit({ cents: v }))}
      ${dialField('Root key', root, 0, 127, 'Native MIDI note in Keys mode', v => edit({ root: v }))}
      <div class="switches">
        ${toggleButton({ text: 'Reverse', pressed: reverse }, () => edit({ reverse: !reverse }))}
        ${toggleButton(
          {
            text: gate ? 'Gate' : 'One shot',
            label: 'Gate',
            pressed: gate,
            hint: 'Gate stops at note off. One shot continues to the trim boundary.',
          },
          () => edit({ gate: !gate }),
        )}
      </div>
    </div>`
  }

  protected override render() {
    const bank = this.sampler
    const { channel, baseNote, keyPad } = bank.routing
    const pad = this.selected
    const loaded = !!bank.pad(pad)
    const route = keyPad
      ? keyPad === pad
        ? 'All keys'
        : 'Off · Keys uses pad ' + digits(keyPad)
      : 'Note ' + (baseNote + pad - 1)
    return html`<article aria-label="MIDI sampler">
      <header><strong>S / 16</strong><span>SAMPLER</span><span>${channel ? 'MIDI CH ' + digits(channel) : 'No MIDI input'}</span></header>
      <div class="ports">
        <label>Map ${choiceMenu(
          html,
          {
            label: 'Sampler mapping',
            choices: ['16 pads', ...padNumbers.map(n => 'Keys · Pad ' + digits(n))],
          },
          keyPad,
          v => bank.route({ keyPad: v }),
        )}</label>
        ${keyPad ? null : numberField('First note', baseNote, 0, 112, 'MIDI note for pad 01', v => bank.route({ baseNote: v }), true)}
        <div class="history">
          <button ?disabled=${!bank.canUndo} @click=${() => bank.undo()}>Undo</button>
          <button ?disabled=${!bank.canRedo} @click=${() => bank.redo()}>Redo</button>
        </div>
      </div>
      <div role="status">${this.message}</div>
      <div class="deck">
        <section>${this.pads()}<footer>● Loaded · ○ Empty · × Hits per cycle</footer></section>
        <section class="editor">
          <div class="tools">
            <b>Pad ${digits(pad)} · ${route}</b>
            ${
              this.capture
                ? html`<button class="load" @click=${this.capturePad}
              title="Copy the current WF-33 pattern to this pad. Undo restores the previous take.">Sample WF-33</button>`
                : null
            }
            <button ?disabled=${!loaded} aria-pressed=${this.sampler.auditioning} @click=${this.auditionPad}>${this.sampler.auditioning ? 'Stop preview' : 'Preview'}</button>
            <button ?disabled=${!loaded} @click=${() => bank.clear(pad)}>Clear</button>
          </div>
          ${this.editor()}
        </section>
      </div>
    </article>`
  }

  static override styles = [
    ...foundation,
    css`
      :host { display:block; container-type:inline-size; color-scheme:light; color:#262535; --ink:#262535; --mono:monospace; font:12px Arial,sans-serif }
      article { padding:9px; background:linear-gradient(120deg,#ebe8de,#bcbac2); border-radius:5px; box-shadow:inset 0 2px 1px white,inset 0 -2px 2px #57535b }
      header,.tools,.ports,.history,label,.readout,.controls { display:flex; flex-wrap:wrap; align-items:center; gap:6px }
      header { color:#f3eef2; background:#292734; padding:7px 10px; font:bold 12px var(--mono); letter-spacing:.08em; border-radius:3px; box-shadow:inset 0 2px 3px #0008 }
      header strong { color:#ffa278; font:italic 900 20px Arial,sans-serif; margin-right:4px }
      header span:last-child,.history,.load { margin-left:auto }
      .ports { padding:7px 0; gap:8px 12px }
      button,music-dropdown,input { border-radius:4px; border:1px solid #64616c; color:#20202a; font:bold 12px Arial,sans-serif; padding:5px 8px; min-height:40px; min-width:0 }
      music-dropdown { --drop-focus:#085cca }
      button,music-dropdown { background:linear-gradient(#fffff9,#cccad0); box-shadow:inset 0 1px white,0 2px 1px #33303f77; cursor:pointer }
      button:disabled { color:#605c69; box-shadow:none; background:#cccbd0; cursor:default }
      button:enabled:hover { border-color:#101020; filter:brightness(1.08) }
      button:enabled:hover:not(.pad):not([aria-pressed=true]) { color:#242134; background:#fff4dd }
      button:active:enabled,button[aria-pressed=true] { background:#34303c; color:#fff4dd; box-shadow:inset 0 2px 3px #0009 }
      button:focus-visible,input:focus-visible { outline:3px solid #085cca; outline-offset:2px }
      input { width:11ch; font:13px var(--mono); padding-inline:3px; text-align:center; background:#fffdf8 }
      .ports input { width:6ch }
      label { font-weight:bold }
      [role=status]:not(:empty) {margin-bottom:6px}
      .deck { display:grid; grid-template-columns:minmax(260px,2fr) minmax(350px,3fr); gap:12px }
      section { min-width:0 }
      .bank { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); padding:6px; gap:5px; background:#494652; border:1px solid #211d27; border-radius:6px; box-shadow:inset 0 2px 5px #000b }
      button.pad { display:grid; grid-template-columns:minmax(0,1fr) auto; text-align:left; gap:2px 0; align-content:space-between; padding:7px 5px; min-height:66px; font:11px var(--mono); color:#ede8dd; background:linear-gradient(#54505c,#3b3944); border:1px solid #211d27; border-radius:5px; box-shadow:inset 0 1px #ffffff58,0 2px 1px #14131b }
      .pad b { font-size:16px }
      .pad small { font-size:11px; text-align:right }
      .pad span { grid-column:1/-1; min-width:0; overflow-wrap:anywhere; font:600 11px/1.13 Arial,sans-serif }
      .pad[data-loaded] { background:linear-gradient(#bde2d0,#88bcaf); color:#102e2d }
      .pad[aria-pressed=true] { background:#ffb589; color:#331c13; outline:2px solid #ffcfac; outline-offset:-4px }
      .pad:focus-visible { outline-color:white; outline-offset:1px }
      footer { padding-block:8px; text-align:center; font-size:11px }
      .tools b { font: bold 12px var(--mono) }
      .load { color:#172822; background:linear-gradient(#b0f1da,#79baa5) }
      [role=status]:not(:empty) { padding:6px; margin-top:6px; background:#fff5cf; border-left:4px solid #b35719 }
      .screen,.empty { background:#102521; color:#a8f4d4; font:12px var(--mono); border-radius:5px; padding:7px; margin-top:8px; box-shadow:inset 0 2px 5px #000a,0 1px #ffffff99 }
      .empty { min-height:190px; display:grid; align-content:center; justify-items:center; gap:10px; text-align:center; line-height:1.5; padding:14px }
      .empty strong { font-size:16px }
      .readout { justify-content:space-between }
      .readout b { color:#ffbd90 }
      .readout input { color:#dbffea; background:#1f4039; border-color:#548677 }
      .wave { position:relative; overflow:hidden; margin:7px 0; height:82px; touch-action:none; cursor:ew-resize; user-select:none; background:linear-gradient(transparent 49%,#5ca78e 50%,transparent 51%),repeating-linear-gradient(90deg,#2c4b42 0 1px,transparent 1px 12.5%) }
      .wave svg { width:100%; height:100% }
      .trim { position:absolute; inset-block:0; border-inline:2px solid #ffb689; box-shadow:0 0 0 1000px #050c0fc2 }
      .trim::before,.trim::after { content:''; position:absolute; background:#ffb689; width:8px; height:10px }
      .trim::before { top:0; left:0 }
      .trim::after { bottom:0; right:0 }
      .controls { margin-top:8px; justify-content:space-evenly }
      .dial-field,.dial-field label,.switches { display:grid; gap:4px; text-align:center }
      .dial-field { justify-items:center; --dial-size:60px }
      .dial-field input { width:9ch }
      .switches { gap:6px }
      @container(max-width:660px) {
        .deck { grid-template-columns:minmax(0,1fr); gap:3px }
        .pad { min-height:48px; gap:1px; padding:4px 6px }
        .bank { gap:4px; padding:4px }
        .ports label { display:grid; gap:2px }
        .ports { gap:8px }
        .tools b { flex-basis:100% }
        .load { margin-left:0 }
        .empty { min-height:100px }
        .switches { display:flex; flex-basis:100%; justify-content:center }
      }
      @container(max-width:340px) {
        article { padding:6px }
        header { letter-spacing:0; gap:4px }
        .pad { font-size:10px; padding-inline:4px }
        .pad small { font-size:10px }
        .readout label { display:grid; gap:2px }
        .history { margin-left:0 }
      }
    `,
  ]
}

if (!customElements.get('midi-sampler')) customElements.define('midi-sampler', SamplerPanel)

export function samplerApp(
  sampler: MidiSampler,
  sequence: StepSequence,
  capture?: () => AudioBuffer,
): DesktopApp {
  return {
    id: 'sampler',
    title: 'Sampler',
    description: 'Trim a sample, build a 16-pad kit or play one pad across the MIDI range.',
    icon: 'sound',
    width: 820,
    view: () =>
      html`<midi-sampler .sampler=${sampler} .sequence=${sequence} .capture=${capture}></midi-sampler>`,
  }
}
