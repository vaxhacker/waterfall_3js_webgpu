import { css, html, LitElement, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { live } from 'lit/directives/live.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { selectField, toggleButton } from '@waterfallsim/sdk/controls'
import { controlStyles } from '@waterfallsim/studio/ui/control-styles'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import type { RollNote } from '@waterfallmusic/sdk/roll'
import { changeNote, midiPitch, removeNote } from '@waterfallmusic/sdk/roll-edit'
import type { RollGrid } from '@waterfallmusic/sdk/roll-grid'
import '@waterfallmusic/sdk/roll-grid'
import '@waterfallmusic/sdk/midi-velocity'

/** Shared with controls supplied by the host in the source slot. */
export const noteControlStyles = [
  ...controlStyles,
  css`
    button, select {
      min-height: 32px;
      min-width: 34px;
      padding: 0 9px;
      border: 1px solid #10191e;
      border-radius: 5px;
      gap: 6px;
      box-shadow: inset 0 1px #ffffff20;
      background: linear-gradient(#40525d, #2b3b44);
    }
    select {
      background: #152127;
      box-shadow: inset 0 1px 3px #050b1080;
      padding-inline: 7px 3px;
    }
    button:enabled:hover, select:hover { border-color: var(--mint); }
    :is(button, select):focus-visible { box-shadow: inset 0 0 0 2px var(--amber); }
    button:disabled { opacity: 0.45; }
    button[aria-pressed=true], button.add { background: var(--mint); color: #112426; }
    @container (max-width: 590px) {
      button, select { flex-grow: 1; min-width: 34px; padding-inline: 6px; }
    }
    @media (pointer: coarse) {
      button, select { min-height: 44px; }
      button { min-width: 44px; }
    }
  `,
]

/** Controlled note editor. The host supplies notes and owns history. No song or clock is required.
 * @fires roll-edit - replacement notes for one completed gesture
 * @fires roll-undo
 * @fires roll-redo
 * @slot source - channel or other source controls
 * @slot message - optional error or feedback
 * @slot status - optional take state
 */
export class MidiNoteEditor extends LitElement {
  static override properties = {
    notes: { attribute: false },
    channel: { type: Number },
    span: { type: Number },
    locked: { type: Boolean },
    canUndo: { type: Boolean, attribute: 'can-undo' },
    canRedo: { type: Boolean, attribute: 'can-redo' },
    snap: { type: Number },
    follow: { type: Boolean },
    selected: { state: true },
  }
  declare notes: RollNote[]
  declare channel: number
  declare span: number
  declare locked: boolean
  declare canUndo: boolean
  declare canRedo: boolean
  declare snap: number
  declare follow: boolean
  declare private selected: number | null
  private readonly grid = createRef<RollGrid>()
  private cursor = -1

  constructor() {
    super()
    this.notes = []
    this.channel = 1
    this.span = 16
    this.locked = this.canUndo = this.canRedo = false
    this.snap = 1
    this.follow = true
    this.selected = null
  }

  // Position is the high-frequency input. Keep the toolbar and any active gesture intact.
  set position(value: number) {
    this.cursor = value
    if (this.grid.value) this.grid.value.position = value
  }
  get position() {
    return this.cursor
  }
  fit() {
    this.grid.value?.fit()
  }

  protected override willUpdate(changes: PropertyValues) {
    if (
      this.locked ||
      changes.has('channel') ||
      changes.has('span') ||
      (this.selected !== null && !this.notes.some(n => n.id === this.selected && n.at < this.span))
    ) {
      this.selected = null
    }
  }

  private historyButton(action: 'undo' | 'redo', enabled: boolean) {
    const label = action === 'undo' ? 'Undo' : 'Redo'
    return html`<button type="button" aria-label=${label} title=${label} ?disabled=${this.locked || !enabled}
      @click=${() => emit(this, 'roll-' + action, undefined)}>${icon(action, 16)}</button>`
  }

  protected override render() {
    const note = this.selected === null ? undefined : this.notes.find(n => n.id === this.selected)
    return html`
      <header>
        <slot name="source"></slot>
        <div class="tools">
          <label>Snap ${selectField(
            { label: 'Snap' },
            [4, 2, 1, 0].map(
              step =>
                html`<option value=${step} .selected=${this.snap === step}>${step ? `1/${16 / step}` : 'Off'}</option>`,
            ),
            value => {
              this.snap = Number(value)
            },
          )}</label>
          ${toggleButton({ text: 'Follow', pressed: this.follow }, () => {
            this.follow = !this.follow
          })}
          <button type="button" @click=${this.fit}>Fit</button>
          ${this.historyButton('undo', this.canUndo)}
          ${this.historyButton('redo', this.canRedo)}
        </div>
      </header>
      <slot name="message"></slot>
      <roll-grid ${ref(this.grid)} .channel=${this.channel} .notes=${this.notes}
        .span=${this.span} .snap=${this.snap} .locked=${this.locked}
        .follow=${this.follow} .position=${live(this.position)}
        @roll-follow=${(e: CustomEvent<boolean>) => {
          this.follow = e.detail
        }}
        @roll-select=${(e: CustomEvent<RollNote | null>) => {
          this.selected = e.detail?.id ?? null
        }}>
      </roll-grid>
      <footer>
        <slot name="status"></slot>
        <strong>${note ? midiPitch(note.note) : '—'}</strong>
        ${keyed(
          note?.id ?? null,
          html`
          <midi-velocity .value=${note?.velocity ?? null}
            @velocity-change=${(e: CustomEvent<number>) => {
              if (!this.locked && note && note.id === this.selected) {
                const notes = changeNote(this.notes, note.id, { velocity: e.detail }, this.span)
                if (notes !== this.notes) emit(this, 'roll-edit', notes)
              }
            }}></midi-velocity>`,
        )}
        <button type="button" ?disabled=${!note} @click=${() => {
          if (!this.locked && note && note.id === this.selected)
            emit(this, 'roll-edit', removeNote(this.notes, note.id))
        }}>Delete</button>
      </footer>`
  }

  static override styles = [
    ...noteControlStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        container-type: inline-size;
        height: 100%;
        background: #111a20;
        color: #deeaee;
        color-scheme: dark;
        font: 600 12px/1.2 system-ui, sans-serif;
        font-variant-numeric: tabular-nums;
        --mint: #7ce6cd;
        --amber: #ffca84;
        --rose: #ff8580;
      }
      header, .tools, footer, label { display: flex; align-items: center; gap: 6px; }
      header, footer { flex: none; padding: 7px 9px; background: linear-gradient(#2a3942, #202c33); }
      header { flex-wrap: wrap; justify-content: space-between; border-bottom: 1px solid #070d10; }
      roll-grid { display: block; min-height: 0; min-width: 0; flex: 1; }
      footer {
        padding: 5px 22px 5px 11px;
        border-top: 1px solid #44525a;
        background: #202c33;
        gap: 12px;
      }
      slot[name=status] { display: block; margin-right: auto; }
      label { color: #b8cbd2; }
      strong { min-width: 3ch; text-align: center; color: var(--amber); font: 600 12px/1.2 ui-monospace, monospace; }
      midi-velocity { flex: 0 1 230px; }
      @container (max-width: 590px) {
        header { padding: 6px; }
        .tools { flex: 1 1 100%; gap: 4px; }
        .tools label { flex-grow: 1; }
        footer { padding-inline: 7px 18px; gap: 6px; }
        midi-velocity { flex: 1; }
        footer button { flex: none; }
      }
      @container (max-width: 320px) {
        .tools label { font-size: 0; gap: 0; }
        .tools select { font-size: 12px; }
      }
    `,
  ]
}
customElements.define('midi-note-editor', MidiNoteEditor)
