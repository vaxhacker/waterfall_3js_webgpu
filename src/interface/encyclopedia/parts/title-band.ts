import { html, LitElement } from 'lit'
import styles from '../styles/title-band.css'

/** A page title and its optional subject. */
export class TitleBand extends LitElement {
  static override styles = styles
  static override properties = { kicker: {}, heading: {} }
  declare kicker: string
  declare heading: string

  constructor() {
    super()
    this.kicker = this.heading = ''
  }
  /** Take the reader to the top of a page they have just opened. */
  override focus() {
    this.renderRoot.querySelector('h2')?.focus({ preventScroll: true })
  }
  protected override render() {
    return html`<header>
      <div>${this.kicker ? html`<span>${this.kicker}</span>` : ''}<h2 tabindex="-1">${this.heading}</h2></div>
    </header>`
  }
}
customElements.define('title-band', TitleBand)
