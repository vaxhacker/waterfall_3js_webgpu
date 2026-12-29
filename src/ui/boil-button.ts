import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { controlStyles } from '@waterfallsim/studio/ui/control-styles'
import { boilWord } from '@waterfallsim/studio/ui/mudd-letters'
import styles from './styles/boil-button.css'

/** One big round button that goes down under the hand. It glows with the heat
 * of the bath, and ice closes in around it. Reports `boil` when it is pressed.
 * @cssprop --boil-size how wide it is
 * @cssprop --boil-ink the lettering */
export class BoilButton extends LitElement {
  static override styles = [...controlStyles, styles]
  static override properties = { label: {}, description: {}, heat: { type: Number }, ice: { type: Number } }
  declare label: string
  /** What a press changes, for screen readers. The window says it beside the button. */
  declare description: string
  /** How hard it boils, from 0 to 1. */
  declare heat: number
  /** How much is frozen, from 0 to 1. */
  declare ice: number

  constructor() {
    super()
    this.label = 'Bring to boil'
    this.description = ''
    this.heat = this.ice = 0
  }
  protected override render() {
    return html`<button type="button" aria-label=${this.label} aria-description=${this.description}
      style=${`--heat:${this.heat.toFixed(3)};--ice:${this.ice.toFixed(3)}`} @click=${() => emit(this, 'boil', undefined)}>
      <svg class="frost" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45.5" pathLength="1"/></svg>
      <span class="cap">${boilWord}</span></button>`
  }
}
customElements.define('boil-button', BoilButton)
