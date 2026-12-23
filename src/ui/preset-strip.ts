import { html, LitElement, nothing, type PropertyValues } from 'lit'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { matchesRecipe } from './preset-picker'
import styles from './styles/preset-strip.css'

export interface StripPreset {
  name: string
  /** The number printed on the card. */
  number: number
  patch: Partial<Settings>
}
/** Draws one preset at the size of the canvas. */
export type PresetPainter = (canvas: HTMLCanvasElement, patch: Partial<Settings>) => void

/** Presets as a row of small prints. Pressing one applies it at once, like an
 * instant preset picker, and it can be undone like any other edit.
 *
 * @fires tune
 * @fires recipe-applied with the name */
export class PresetStrip extends LitElement {
  static override styles = styles
  static override properties = {
    presets: { attribute: false }, settings: { attribute: false }, paint: { attribute: false }, revision: { type: Number }, label: {},
  }
  declare presets: readonly StripPreset[]
  declare settings: Settings
  declare paint?: PresetPainter | undefined
  /** Raise it when the prints should be drawn again. */
  declare revision: number
  declare label: string

  constructor() {
    super()
    this.presets = []
    this.revision = 0
    this.label = 'Presets'
  }
  protected override updated(changed: PropertyValues<this>) {
    if (!changed.has('presets') && !changed.has('paint') && !changed.has('revision')) return
    for (const [i, canvas] of this.renderRoot.querySelectorAll('canvas').entries()) {
      const preset = this.presets[i]
      if (preset) this.paint?.(canvas, preset.patch)
    }
  }
  private apply({ name, patch }: StripPreset) {
    emit(this, 'tune', { ...patch })
    emit(this, 'recipe-applied', name)
  }
  protected override render() {
    return html`<div role="group" aria-label=${this.label}>${this.presets.map(preset => html`<button type="button" part=${!!this.settings && matchesRecipe(this.settings, preset.patch) ? 'print chosen' : 'print'}
      aria-label=${`${preset.name} preset`} aria-pressed=${!!this.settings && matchesRecipe(this.settings, preset.patch)}
      @click=${() => this.apply(preset)}>${this.paint ? html`<canvas part="picture" width="156" height="106" aria-hidden="true"></canvas>` : nothing}
      <span><small part="number">${String(preset.number).padStart(2, '0')}</small>${preset.name}</span></button>`)}</div>`
  }
}
customElements.define('preset-strip', PresetStrip)
