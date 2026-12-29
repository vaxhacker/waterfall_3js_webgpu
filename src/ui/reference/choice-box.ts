import { html, LitElement } from 'lit'
import { live } from 'lit/directives/live.js'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import styles from '../styles/form-field.css'
import type { Option } from '@waterfallsim/studio/ui/reference/option-set'

/** A drop-down list with its name above it. */
export class ChoiceBox extends LitElement {
  static override styles = [focus, styles]
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = { label: {}, options: { attribute: false }, value: {}, hint: {} }
  declare label: string
  declare options: readonly Option[]
  declare value: string
  declare hint: string

  constructor() {
    super()
    this.label = this.value = this.hint = ''
    this.options = []
  }
  protected override render() {
    return html`<label><span>${this.label}</span>
      <select .value=${live(this.value)} aria-description=${this.hint} data-tip=${this.hint} @change=${(e: Event) => emit(this, 'choose', (e.currentTarget as HTMLSelectElement).value)}>
        ${this.options.map(({ id, label }) => html`<option value=${id} ?selected=${id === this.value}>${label}</option>`)}
      </select>
    </label>`
  }
}
customElements.define('choice-box', ChoiceBox)
