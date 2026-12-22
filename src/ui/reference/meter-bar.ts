import { html, LitElement } from 'lit'
import styles from '../styles/meter-bar.css'

/** A value against a limit, filled in blocks like a copy in progress. */
export class MeterBar extends LitElement {
  static override styles = styles
  static override properties = {
    label: {}, value: { type: Number }, min: { type: Number }, max: { type: Number }, limit: { type: Number }, text: {}, limitName: { attribute: 'limit-name' },
  }
  declare label: string
  declare value: number
  declare min: number
  declare max: number
  declare limit?: number
  declare text: string
  declare limitName: string

  constructor() {
    super()
    this.min = 0
    this.max = 1
    this.value = 0
    this.label = this.text = this.limitName = ''
  }
  protected override render() {
    const at = (value: number) => Math.min(1, Math.max(0, (value - this.min) / (this.max - this.min)))
    const over = this.limit !== undefined && this.value >= this.limit
    return html`<span class="name">${this.label}</span><span class="text" aria-hidden="true">${this.text}</span>
      <div
        class="bar" role="meter" aria-label=${this.label} aria-valuemin=${this.min} aria-valuemax=${this.max}
        aria-valuenow=${Math.min(this.max, Math.max(this.min, this.value))} aria-valuetext=${this.text}
      ><i class=${over ? 'over' : ''} style=${`width:${100 * at(this.value)}%`}></i>${this.limit === undefined ? '' : html`<u style=${`left:${100 * at(this.limit)}%`}></u>`}</div>
      ${this.limit === undefined ? '' : html`<span class="limit"><u></u>${this.limitName}</span>`}`
  }
}
customElements.define('meter-bar', MeterBar)
