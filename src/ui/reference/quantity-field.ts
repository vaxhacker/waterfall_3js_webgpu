import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import styles from '../styles/quantity-field.css'

/** A unit stays beside an editable quantity. Empty or invalid input is
 * reported as NaN so its owner can suspend dependent readings. */
export class QuantityField extends LitElement {
  static override styles = [focus, styles]
  static override properties = { label: {}, unit: {}, value: { type: Number }, min: { type: Number }, max: { type: Number } }
  declare label: string
  declare unit: string
  declare value: number
  declare min: number
  declare max: number

  protected override render() {
    return html`<label>
      <span>${this.label}</span>
      <input type="number" required step="any" inputmode="decimal" .min=${String(this.min)} .max=${String(this.max)}
        .value=${Number.isFinite(this.value) ? String(this.value) : ''}
        @input=${(event: Event) => emit(this, 'adjust', (event.currentTarget as HTMLInputElement).valueAsNumber)}>
      <span>${this.unit}</span>
    </label>`
  }
}
customElements.define('quantity-field', QuantityField)
