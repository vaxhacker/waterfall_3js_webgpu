import { css, html, LitElement, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { live } from 'lit/directives/live.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { midiChannelSelect } from '@waterfallmusic/sdk/panel'
import type { MidiChain } from '@waterfallmusic/sdk/midi-effects'
import { straightTime, type RollNote } from '@waterfallmusic/sdk/roll'
import { type MidiNoteEditor, noteControlStyles } from '@waterfallmusic/sdk/note-editor'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

const device = 'piano-roll'
const empty: RollNote[] = []

/** One window, one target. The chain keeps the take and the transport owns capture. */
export class PianoRoll extends LitElement {
  static override properties = { transport: { attribute: false } }
  declare transport: MusicTransport
  private readonly editor = createRef<MidiNoteEditor>()
  private listening?: MusicTransport
  private scope?: AbortController
  private target?: number
  private snapshot?: MidiChain
  private generation = -1
  private error = ''

  get channel() {
    return this.target ?? 1
  }
  set channel(n: number) {
    if (!channelNumbers.includes(n)) throw RangeError('Invalid MIDI channel')
    if (this.target === n) return
    this.target = n
    this.error = ''
    this.changed()
  }

  private readonly refresh = () => this.requestUpdate()
  private readonly sessionChanged = () => {
    this.error = this.transport.rolls.error
    this.requestUpdate()
  }
  private readonly changed = () => {
    delete this.snapshot
    this.requestUpdate()
  }
  private listen(next?: MusicTransport) {
    if (next === this.listening) return
    this.scope?.abort()
    delete this.listening
    delete this.snapshot
    this.error = ''
    if (!next) return
    this.listening = next
    const sequence = next.project.sequence
    this.target ??= channelNumbers.find(n => sequence.chain(n).order.includes(device)) ?? 1
    this.scope = new AbortController()
    const { signal } = this.scope
    sequence.addEventListener('change', this.changed, { signal })
    next.rolls.addEventListener('change', this.sessionChanged, { signal })
    next.addEventListener('change', this.refresh, { signal })
    next.addEventListener('tick', this.paint, { signal })
  }
  override connectedCallback() {
    super.connectedCallback()
    this.listen(this.transport)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.listen()
    super.disconnectedCallback()
  }
  protected override willUpdate() {
    if (this.isConnected) this.listen(this.transport)
    if (!this.transport) return
    const { songGeneration } = this.transport.project.sequence
    if (this.generation !== songGeneration) {
      this.generation = songGeneration
      this.error = ''
    }
  }

  private position() {
    const t = this.transport
    const s = t.project.sequence
    if (!t.playing && t.describe().state !== 'paused') return -1
    return straightTime((s.patternTime(t.position) * s.tempo) / 15, s.length, s.rollSwing)
  }
  // The clock only repaints the visible playhead and growing notes. Keep the
  // same committed note array during gestures, even while the clock runs.
  private readonly paint = () => {
    const editor = this.editor.value
    if (!editor) return
    editor.position = this.position()
    const { rolls } = this.transport
    if (rolls.channel === this.channel && rolls.state === 'recording') {
      const draft = rolls.draft ?? empty
      if (editor.notes.length !== draft.length) this.requestUpdate()
      editor.notes = draft
    }
  }

  private async perform(action: () => void | Promise<void>) {
    const channel = this.channel
    if (this.error) {
      this.error = ''
      this.requestUpdate()
    }
    try {
      await action()
    } catch (error) {
      if (this.channel !== channel) return
      this.error = error instanceof Error ? error.message : String(error)
      this.requestUpdate()
    }
  }

  protected override render() {
    if (!this.transport) return nothing
    const { rolls, project } = this.transport
    const s = project.sequence
    const n = this.channel
    this.snapshot ??= s.chain(n)
    const chain = this.snapshot
    const installed = chain.order.includes(device)
    const bypass = chain.bypassed.includes(device)
    const active = rolls.channel === n
    const recording = active && rolls.state === 'recording'
    const locked = !installed || rolls.channel !== null
    const take = installed ? chain.roll : undefined
    const notes = recording ? (rolls.draft ?? empty) : (take?.notes ?? empty)
    const count = notes.length + (notes.length === 1 ? ' note' : ' notes')
    let status = count
    if (!installed) status = ''
    else if (active && !recording) status = 'Armed'
    else if (recording) status = 'Recording · ' + count
    else if (bypass) status = 'Bypassed'
    else if (!recording && !take) status = 'Thru'
    else if (!recording && !notes.length) status = 'Silent'
    const editable = () =>
      n === this.channel && this.snapshot === chain && installed && rolls.channel === null
    const commit = (updated: RollNote[]) => {
      if (!editable() || notes === updated) return
      // Editing in a shorter loop must preserve all hidden notes and tails.
      void this.perform(() => rolls.commit(n, { span: Math.max(s.length, take?.span ?? 0), notes: updated }))
    }
    const undo = () => {
      if (editable() && rolls.canUndo(n)) void this.perform(() => rolls.undo(n))
    }
    const redo = () => {
      if (editable() && rolls.canRedo(n)) void this.perform(() => rolls.redo(n))
    }
    return keyed(
      this.generation,
      html`<midi-note-editor ${ref(this.editor)} .channel=${n} .notes=${live(notes)} .span=${s.length}
        .locked=${locked} .position=${live(this.position())}
        .canUndo=${!locked && rolls.canUndo(n)} .canRedo=${!locked && rolls.canRedo(n)}
        @roll-edit=${(e: CustomEvent<RollNote[]>) => commit(e.detail)}
        @roll-undo=${undo} @roll-redo=${redo}>
        <div class="source" slot="source">
          ${midiChannelSelect('Piano Roll channel', n, value => {
            this.channel = value
          })}
          ${installed ? nothing : html`<button class="add" @click=${() => this.perform(() => s.editChain(n, { add: device }))}>Add</button>`}
        </div>
        ${this.error ? html`<div slot="message" role="alert">${this.error}</div>` : nothing}
        <span slot="status" ?data-recording=${recording}>${status}</span>
      </midi-note-editor>`,
    )
  }

  static override styles = [
    ...noteControlStyles,
    css`
      :host {
        display: block;
        container-type: inline-size;
        height: max(318px, min(var(--own-height, 520px), var(--window-height, 100dvh)) - 46px);
      }
      .source { display: flex; align-items: center; gap: 6px; }
      .source select { color: var(--mint); font-weight: 750; }
      [role=alert] { padding: 4px 10px; color: var(--rose); overflow-wrap: anywhere; }
      [slot=status] { color: var(--mint); }
      [data-recording] { color: var(--rose); }
      @container (max-width: 590px) {
        .source { flex: 1 1 100%; gap: 4px; }
      }
    `,
  ]
}
customElements.define(device, PianoRoll)
