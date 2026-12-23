import { html, LitElement } from 'lit'
import { emit } from './events'
import styles from './styles/water-slider.css'

/** A groove cut in stone that fills with water up to a yellow pebble.
 * @fires slide with the new value */
export class WaterSlider extends LitElement {
  static override styles = styles
  static override properties = { label: {}, value: { type: Number }, range: { attribute: false }, unit: {}, digits: { type: Number }, disabled: { type: Boolean }, lowest: {} }
  declare label: string
  declare value: number
  declare range: readonly [low: number, high: number, step: number]
  declare unit: string
  declare digits: number
  declare disabled: boolean
  /** What the low end is called when it is not an amount. */
  declare lowest?: string
  constructor() {
    super()
    this.label = this.unit = ''
    this.value = 0
    this.range = [0, 1, .05]
    this.digits = 2
    this.disabled = false
  }
  protected override render() {
    const { value, digits } = this, [low, high, step] = this.range
    const words = value === low && this.lowest ? this.lowest : (value < 0 ? '−' : '') + Math.abs(value).toFixed(digits) + this.unit
    return html`<label><span>${this.label}</span><output>${this.disabled ? '' : words}</output>
      <input type="range" min=${low} max=${high} step=${step} .value=${String(value)} ?disabled=${this.disabled} aria-label=${this.label} aria-valuetext=${words}
        style=${`--full:${(value - low) / (high - low)}`}
        @input=${(e: Event) => emit(this, 'slide', Number((e.target as HTMLInputElement).value))}></label>`
  }
}
customElements.define('water-slider', WaterSlider)
