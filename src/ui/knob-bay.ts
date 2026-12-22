import { LitElement, html } from 'lit'
import { foundation } from './foundation'
import styles from './styles/knob-bay.css'

/** A titled group of controls on a faceplate. `tools` sits beside the title. */
export class KnobBay extends LitElement {
  static override properties = { heading: {} }
  static override styles = [...foundation, styles]
  declare heading: string
  protected override render() {
    return html`<section aria-labelledby="title">
      <header><h3 id="title">${this.heading}</h3><slot name="tools"></slot></header>
      <div class="controls"><slot></slot></div>
    </section>`
  }
}
customElements.define('knob-bay', KnobBay)
