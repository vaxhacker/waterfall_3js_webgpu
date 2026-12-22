import { html, LitElement } from 'lit'
import { foundation } from './foundation'
import styles from './styles/text-pane.css'

/** A pane with a double line around it and its heading on the line. The
 * content scrolls inside the frame when the pane has a height. */
export class TextPane extends LitElement {
  static override properties = { heading: {} }
  static override styles = [...foundation, styles]
  declare heading: string

  constructor() {
    super()
    this.heading = ''
  }
  protected override render() {
    return html`<section aria-label=${this.heading}><h3 aria-hidden="true">${this.heading}</h3>
      <div><slot></slot></div></section>`
  }
}
customElements.define('text-pane', TextPane)
