import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import styles from '../styles/option-set.css'

export interface Option {
  id: string
  label: string
  hint?: string
}

/** A framed set of round option buttons. One is always chosen. */
export class OptionSet extends LitElement {
  static override styles = [focus, styles]
  static override properties = { label: {}, options: { attribute: false }, value: {}, row: { type: Boolean, reflect: true } }
  declare label: string
  declare options: readonly Option[]
  declare value: string
  /** Buttons side by side instead of one under another. */
  declare row: boolean

  constructor() {
    super()
    this.label = this.value = ''
    this.options = []
    this.row = false
  }
  protected override render() {
    return html`<fieldset>
      <legend>${this.label}</legend>
      ${this.options.map(({ id, label, hint = '' }) => html`<label data-tip=${hint}>
        <input type="radio" name="set" .value=${id} .checked=${id === this.value} aria-description=${hint} data-tip=${hint} @change=${() => emit(this, 'choose', id)} />
        <span>${label}</span>
      </label>`)}
    </fieldset>`
  }
}
customElements.define('option-set', OptionSet)
