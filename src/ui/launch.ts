import { LitElement, html, nothing } from 'lit'
import { foundation } from './foundation'
import { icon } from './icons'
import './identity'
import './progress'
import './waterfall-spinner'
import launch from './styles/launch.css'

export class LaunchStatus extends LitElement {
  static override styles = [...foundation, launch]
  static override properties = {
    failure: { type: String },
    label: { type: String },
    step: { type: Number },
  }
  declare failure?: string
  declare label: string
  declare step: number
  constructor() {
    super()
    this.step = 1
    this.label = 'Connecting to WebGPU'
  }
  protected override render() {
    if (this.failure)
      return html`<brand-lockup></brand-lockup><div role="alert">
        <strong>${icon('droplet', 18)}Preview only</strong>
        <p>${this.failure.replace(/^Error: /, '')}</p>
        <button @click=${() => location.reload()}>Try again</button>
      </div>`
    return html`<brand-lockup></brand-lockup><div role="status" aria-atomic="true">
        <strong><waterfall-spinner></waterfall-spinner>${this.label}<span>${this.step} / 6</span></strong>
      </div>
      <flow-progress
        busy
        .value=${this.step - 1}
        max="6"
        label="Loading simulation"
        .description=${`Step ${this.step} of 6, ${this.label}`}
      ></flow-progress>
      ${this.step === 6 ? html`<small>The first frame can take a moment.</small>` : nothing}`
  }
}
customElements.define('launch-status', LaunchStatus)
