import { html, LitElement } from 'lit'
import styles from './styles/tape-label.css'

export class TapeLabel extends LitElement {
  static override styles = styles
  static override properties = { text: {}, seed: {} }
  declare text: string
  declare seed?: string
  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('aria-hidden', 'true')
  }
  protected override render() {
    return html`${this.text}`
  }
}
customElements.define('tape-label', TapeLabel)
