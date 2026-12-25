import { html, LitElement, nothing } from 'lit'
import styles from './styles/ink-button.css'

/** The flat black button of Stacks. It turns white under the pointer, with
 * the keyboard on it, and while what it opened is open.
 * @cssprop --ink-height how tall it is, 38 pixels unless set */
export class InkButton extends LitElement {
  static override styles = styles
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = { label: {}, hint: {}, expanded: { type: Boolean }, pressed: { type: Boolean } }
  declare label: string
  /** What it does, for whoever asks. */
  declare hint: string
  /** Set for a button that opens something. */
  declare expanded?: boolean
  /** Set for a button that stays on. */
  declare pressed?: boolean

  protected override render() {
    return html`<button type="button" data-entry aria-label=${this.label} aria-expanded=${this.expanded ?? nothing} aria-pressed=${this.pressed ?? nothing}
      aria-description=${this.hint}>${this.label}</button>`
  }
}
customElements.define('ink-button', InkButton)
