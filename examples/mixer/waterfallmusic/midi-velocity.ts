import { css, html, LitElement, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import { emit } from '@waterfallsim/studio/ui/events'

/** A controlled note-on velocity slider. Null means there is no selected note.
 * The native input previews locally. Only a completed change creates an edit. */
export class MidiVelocity extends LitElement {
  static override properties = {
    value: { type: Number },
    label: { type: String },
    preview: { state: true },
  }
  declare value: number | null
  declare label: string
  declare private preview: number | null

  constructor() {
    super()
    this.value = null
    this.label = 'Velocity'
    this.preview = null
  }

  protected override willUpdate(changes: PropertyValues) {
    if (changes.has('value')) this.preview = null
  }

  protected override render() {
    const value = this.preview ?? this.value
    return html`<label>Vel
      <input type="range" aria-label=${this.label} min="1" max="127" step="1" ?disabled=${this.value === null}
        .value=${live(String(value ?? 100))}
        @input=${(e: Event) => {
          if (this.value !== null) this.preview = (e.currentTarget as HTMLInputElement).valueAsNumber
        }}
        @pointercancel=${() => {
          this.preview = null
        }}
        @change=${(e: Event) => {
          const next = (e.currentTarget as HTMLInputElement).valueAsNumber
          this.preview = null
          if (this.value !== null && next !== this.value) emit(this, 'velocity-change', next)
        }}>
      <output>${value ?? '—'}</output>
    </label>`
  }

  static override styles = css`
    :host { display: block; min-width: 0; }
    label { display: flex; align-items: center; gap: 6px; color: #b8cbd2; }
    input { min-width: 0; width: 100%; height: 28px; margin: 0; accent-color: var(--amber, #ffca84); }
    input:disabled { opacity: 0.45; }
    input:focus-visible { box-shadow: inset 0 0 0 2px var(--amber, #ffca84); }
    output { min-width: 3ch; text-align: center; color: var(--amber, #ffca84); font: 600 12px/1.2 ui-monospace, monospace; }
    @media (pointer: coarse) { input { min-height: 44px; } }
  `
}
customElements.define('midi-velocity', MidiVelocity)
