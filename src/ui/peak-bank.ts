import { html, LitElement } from 'lit'
import '@waterfallsim/studio/ui/level-gauge'
import styles from './styles/peak-bank.css'

export interface PeakChannel {
  name: string
  label: string
  /** Absolute linear peak. Missing channels read as silence. */
  level: number | undefined
}

const floor = -48, top = 18
const marks = [-48, -36, -24, -12, 0, 12]
const percent = (value: number) => 100 * (value - floor) / (top - floor)

/** Any number of peak bars on the same scale. Accepts linear amplitudes
 * and an optional marker in dB. The source controls refresh and peak hold. */
export class PeakBank extends LitElement {
  static override styles = styles
  static override properties = {
    channels: { attribute: false }, marker: { type: Number }, unit: {},
  }
  declare channels: readonly PeakChannel[]
  declare marker?: number
  declare unit: string

  private peak({ name, label, level = 0 }: PeakChannel) {
    const raw = 20 * Math.log10(level)
    const db = level > 0 ? Math.min(top, Math.max(floor, raw)) : floor
    const text = level > 0 ? raw.toFixed(1) : '−∞'
    return html`<div class="row">
      <span aria-hidden="true">${name}</span>
      <level-gauge digits="1" class="bar" part="bar" .label=${label} .min=${floor} .max=${top}
        .value=${db} .marker=${this.marker} .text=${text + ' ' + this.unit}></level-gauge>
      <span aria-hidden="true" part="readout">${text}</span>
    </div>`
  }
  protected override render() {
    return html`<div class="row scale" aria-hidden="true">
      <span>${this.unit}</span>
      <div>${marks.map(v => html`<b style=${`left:${percent(v)}%`}>${v > 0 ? `+${v}` : v}</b>`)}</div>
    </div>${this.channels?.map(channel => this.peak(channel))}`
  }
}
customElements.define('peak-bank', PeakBank)
