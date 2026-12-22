import { html, LitElement } from 'lit'
import { live } from 'lit/directives/live.js'
import { emit } from '../events'
import focus from '../styles/focus.css'
import styles from '../styles/form-field.css'

/** A sunken line to type in. `type` carries every change. */
export class TextField extends LitElement {
  static override styles = [focus, styles]
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = { label: {}, value: {}, hint: {} }
  declare label: string
  declare value: string
  declare hint: string

  constructor() {
    super()
    this.label = this.value = this.hint = ''
  }
  protected override render() {
    return html`<label><span>${this.label}</span>
      <input
        type="text" autocomplete="off" spellcheck="false" enterkeyhint="search"
        .value=${live(this.value)} aria-description=${this.hint} data-hint=${this.hint}
        @input=${(e: InputEvent) => emit(this, 'type', (e.currentTarget as HTMLInputElement).value)}
      />
    </label>`
  }
}
customElements.define('text-field', TextField)
