import { html, LitElement } from 'lit'
import styles from './styles/numeral-wheel.css'

const faces = html`${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => html`<i>${n}</i>`)}`

/** Positions of a row of counter wheels, highest first. The last one rolls
 * with the value. Each other wheel turns only while the wheel to its right
 * passes from nine to zero, as in a mechanical counter. */
export function wheelPositions(value: number, digits: number, decimals: number) {
  const units = Math.min(Math.abs(value), 10 ** digits - 10 ** -decimals) * 10 ** decimals
  let carry = units % 1
  return Array.from({ length: digits + decimals }, (_, i) => {
    const digit = Math.floor(units / 10 ** i) % 10
    const position = digit + carry
    carry = digit === 9 ? carry : 0
    return position
  }).reverse()
}

/** A number on rolling wheels. It moves only because its value moved. */
export class NumeralWheel extends LitElement {
  static override properties = {
    value: { type: Number }, digits: { type: Number }, decimals: { type: Number }, label: {}, unit: {},
  }
  static override styles = styles
  declare value: number
  /** Wheels before and after the point. */
  declare digits: number
  declare decimals: number
  declare label: string
  declare unit: string
  constructor() {
    super()
    this.value = 0
    this.digits = 3
    this.decimals = 2
    this.label = this.unit = ''
  }
  protected override render() {
    const { value, digits, decimals } = this
    const wheels = wheelPositions(value, digits, decimals)
    const text = `${value < 0 ? '−' : ''}${Math.abs(value).toFixed(decimals)}${this.unit ? ' ' + this.unit : ''}`
    return html`<div class="case" role="img" aria-label=${this.label ? `${this.label} ${text}` : text}>
      <span class="sign">${value < 0 ? '−' : '+'}</span>
      ${wheels.map((position, i) => html`${i === digits ? html`<b></b>` : ''}<span class="wheel" ?data-part=${i >= digits}>
        <span class="strip" style=${`transform:translateY(${(-position / 11 * 100).toFixed(2)}%)`}>${faces}</span>
      </span>`)}
    </div>`
  }
}
customElements.define('numeral-wheel', NumeralWheel)
