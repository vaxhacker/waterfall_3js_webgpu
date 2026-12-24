import { html, LitElement } from 'lit'
import styles from './styles/scale-bar.css'

/** The longest of 1, 2 and 5 in any step of ten that still fits. */
export function roundLength(room: number) {
  const ten = 10 ** Math.floor(Math.log10(room) + 1e-9), fits = [5, 2, 1].find(n => n * ten <= room * (1 + 1e-9)) ?? 1
  return Number((fits * ten).toPrecision(1))
}
const units = [[1000, 'km', 'kilometer'], [1, 'm', 'meter'], [.01, 'cm', 'centimeter'], [.001, 'mm', 'millimeter'], [1e-6, 'µm', 'micrometer']] as const
/** Meters in the unit people would use for them. */
export function lengthText(meters: number, spoken = false) {
  const [size, short, long] = units.find(([size]) => meters >= size * (1 - 1e-9)) ?? units[4]
  const count = Number((meters / size).toPrecision(3))
  return spoken ? `${count} ${long}${count === 1 ? '' : 's'}` : `${count} ${short}`
}

/** A round length drawn to scale under a picture. `across` is the width of
 * the picture in meters, and the bar takes up at most `room` of it. */
export class ScaleBar extends LitElement {
  static override properties = { across: { type: Number }, room: { type: Number } }
  static override styles = styles
  declare across: number
  declare room: number
  constructor() {
    super()
    this.across = 1
    this.room = .28
  }
  protected override render() {
    const length = roundLength(this.across * this.room)
    return html`<div role="img" aria-label=${`This wide: ${lengthText(length, true)}`} style=${`width:${(length / this.across * 100).toFixed(2)}%`}
      ><b aria-hidden="true">${lengthText(length)}</b></div>`
  }
}
customElements.define('scale-bar', ScaleBar)
