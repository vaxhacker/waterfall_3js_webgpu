import { html, LitElement, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import styles from './styles/level-gauge.css'

/** A passive strip of lamps. Values, scale divisions and the optional
 * reference line share one linear domain. The owner supplies already
 * metered samples and decides how long to hold a peak. No private clock.
 *
 * Use marks for a printed scale or leave them off for a single narrow bar.
 * Set --gauge-color for one colour or --gauge-fill for calibrated zones.
 * A gradient can use var(--axis) to run in the direction of the scale.
 */
export class LevelGauge extends LitElement {
  static override properties = {
    min: { type: Number }, max: { type: Number }, value: { type: Number },
    marker: { type: Number }, digits: { type: Number }, marks: { attribute: false },
    label: {}, unit: {}, text: {}, vertical: { type: Boolean, reflect: true },
  }
  static override styles = styles
  declare min: number
  declare max: number
  declare value: number
  declare digits?: number
  declare marker: number | undefined
  declare marks: readonly number[] | undefined
  declare label: string
  declare unit: string | undefined
  declare text: string | undefined
  declare vertical: boolean

  constructor() {
    super()
    this.min = this.value = 0
    this.max = 1
    this.label = 'Level'
    this.vertical = false
  }

  protected override render() {
    const min = Number.isFinite(this.min) ? this.min : 0
    const max = Number.isFinite(this.max) && this.max > min ? this.max : min + 1
    const limit = (n: number) => Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min
    const percent = (n: number) => (limit(n) - min) * 100 / (max - min)
    const value = limit(this.value)
    const reading = this.digits === undefined ? value : value.toFixed(Math.max(0, Math.min(20, this.digits)))
    const { marks, marker } = this
    return html`<div class="meter" role="meter" aria-label=${this.label}
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${reading}
      aria-valuetext=${this.text ?? (this.unit ? `${reading} ${this.unit}` : nothing)} ?data-scale=${!!marks?.length}>
      <div class="rail" part="rail" aria-hidden="true">
        <div class="fill" part="fill" style=${`--level:${percent(value)}%`}></div>
        ${marker !== undefined && Number.isFinite(marker)
          ? html`<i part="marker" style=${`--at:${percent(marker)}%`}></i>` : nothing}
      </div>
      ${guard([marks, min, max], () => marks?.length ? html`<div class="scale" part="scale" aria-hidden="true">
        ${marks.map(n => n >= min && n <= max ? html`<b style=${`--at:${percent(n)}%`}>${n}</b>` : nothing)}
      </div>` : nothing)}
    </div>`
  }
}
customElements.define('level-gauge', LevelGauge)
