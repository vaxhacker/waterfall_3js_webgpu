import { html, LitElement, svg } from 'lit'
import styles from './styles/brass-gauge.css'

const sweep = 62
const rad = Math.PI / 180
const spot = (r: number, degrees: number) => `${(r * Math.sin(degrees * rad)).toFixed(2)} ${(-r * Math.cos(degrees * rad)).toFixed(2)}`
const divisions = Array.from({ length: 21 }, (_, i) => (i / 10 - 1) * sweep)
const ticks = divisions.map((a, i) => `M${spot(66, a)}L${spot(i % 5 ? 61 : 57, a)}`).join('')

/** A small enamel sector with one hand. The hand shows a real reading, and
 * the exact number stays beside it. The owner decides when it changes. */
export class BrassGauge extends LitElement {
  static override properties = {
    value: { type: Number }, min: { type: Number }, max: { type: Number }, label: {}, text: {},
  }
  static override styles = styles
  declare value: number
  declare min: number
  declare max: number
  declare label: string
  /** The reading with its unit. */
  declare text: string
  constructor() {
    super()
    this.value = this.min = 0
    this.max = 1
    this.label = this.text = ''
  }
  protected override render() {
    const { min, max, value } = this
    const share = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0
    const mark = (n: number) => String(Number(n.toPrecision(3))).replace('-', '−')
    return html`<div role="meter" aria-label=${this.label} aria-valuemin=${min} aria-valuemax=${max}
      aria-valuenow=${Math.min(max, Math.max(min, value))} aria-valuetext=${this.text}>
      <svg viewBox="-72 -76 144 66" aria-hidden="true">
        <defs><linearGradient id="rim" x2="1" y2="1">
          <stop stop-color="#f4dfa8"/><stop offset=".35" stop-color="#8d6430"/><stop offset=".62" stop-color="#e6c883"/><stop offset="1" stop-color="#6c481f"/>
        </linearGradient></defs>
        <path d=${`M${spot(73, -sweep - 7)}A73 73 0 0 1 ${spot(73, sweep + 7)}L${spot(29, sweep + 7)}A29 29 0 0 0 ${spot(29, -sweep - 7)}Z`}
          fill="#efe4cb" stroke="url(#rim)" stroke-width="2.6" stroke-linejoin="round"/>
        <path d=${`M${spot(66, -sweep)}A66 66 0 0 1 ${spot(66, sweep)}`} fill="none" stroke="#2a211a" stroke-width=".7"/>
        <path d=${ticks} stroke="#2a211a" stroke-width=".9"/>
        ${[min, (min + max) / 2, max].map((n, i) => svg`<text transform=${`translate(${spot(49, (i - 1) * (sweep - 5))})`} y="3">${mark(n)}</text>`)}
        <g transform=${`rotate(${((share * 2 - 1) * sweep).toFixed(2)})`}>
          <path d="M-1.5-20L-.4-65H.4L1.5-20Z" fill="#26456f" stroke="#101c30" stroke-width=".4"/>
        </g>
        <circle r="24" cy="0" fill="#17110d" stroke="url(#rim)" stroke-width="1.6"/>
      </svg>
      <span>${this.label}</span><strong>${this.text}</strong>
    </div>`
  }
}
customElements.define('brass-gauge', BrassGauge)
