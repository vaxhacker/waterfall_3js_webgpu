import { html, LitElement } from 'lit'
import spinner from './styles/waterfall-spinner.css'

/** A four-sided spring. CSS keeps the current moving while WebGPU compiles. */
export class WaterfallSpinner extends LitElement {
  static override styles = spinner
  protected override render() {
    return html`<div class="turn" aria-hidden="true">
      <div class="lake"></div>
      <div class="spring"></div>
      ${[0, 1, 2, 3].map(() => html`<i><b></b></i>`)}
    </div>`
  }
}
customElements.define('waterfall-spinner', WaterfallSpinner)
