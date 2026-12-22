import { html, LitElement } from 'lit'
import styles from '../styles/title-band.css'
import type { IconName } from './pixel-icon'
import './pixel-icon'

/** The title of a page on its colored band, with a small line above it. */
export class TitleBand extends LitElement {
  static override styles = styles
  static override properties = { icon: {}, kicker: {}, heading: {} }
  declare icon?: IconName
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
      ${this.icon ? html`<pixel-icon .name=${this.icon}></pixel-icon>` : ''}
      <div>${this.kicker ? html`<span>${this.kicker}</span>` : ''}<h2 tabindex="-1">${this.heading}</h2></div>
    </header>`
  }
}
customElements.define('title-band', TitleBand)
