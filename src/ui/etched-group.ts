import { html, LitElement } from 'lit'
import styles from './styles/etched-group.css'

/** A group of controls in an etched line with its heading on the line. The
 * content scrolls inside when the group has a height. */
export class EtchedGroup extends LitElement {
  static override properties = { heading: {} }
  static override styles = styles
  declare heading: string

  constructor() {
    super()
    this.heading = ''
  }
  protected override render() {
    return html`<section aria-label=${this.heading}><h3 aria-hidden="true">${this.heading}</h3><div><slot></slot></div></section>`
  }
}
customElements.define('etched-group', EtchedGroup)
