import { LitElement, html } from 'lit'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/choice-rail.css'

/** A short row of positions, one of them set. For a setting with two to four
 * named states. Reports the new index in a `choose` event. */
export class ChoiceRail extends LitElement {
  static override properties = {
    options: { attribute: false }, value: { type: Number }, label: {}, hint: {},
  }
  static override styles = [...foundation, styles]
  declare options: readonly string[]
  declare value: number
  declare label: string
  declare hint?: string

  protected override willUpdate() {
    this.role = 'group'
    this.ariaLabel = this.label
    this.setAttribute('aria-description', this.hint ?? '')
  }
  protected override render() {
    return html`<div data-tip=${this.hint ?? ''}>
      ${this.options.map((name, i) => html`<button type="button" aria-pressed=${i === this.value}
        @click=${() => { if (i !== this.value) emit(this, 'choose', i) }}>${name}</button>`)}
    </div>`
  }
}
customElements.define('choice-rail', ChoiceRail)
