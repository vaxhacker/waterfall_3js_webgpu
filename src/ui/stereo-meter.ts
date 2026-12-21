import meterStyles from './styles/stereo-meter.css'
import { html, LitElement, nothing } from 'lit'
import type { MeterId, MeterReader } from '../sim/mixer'
import { VisibleMeter } from './visible-meter'

const floor = -60
const channels = [0, 1] as const
const percent = (db: number) => (100 * (db - floor)) / (6 - floor)
const scale = html`<div class="scale" aria-hidden="true">
  ${[-60, -48, -36, -24, -12, 0].map(db =>
    html`<span style=${`left:${percent(db)}%`}>${db}</span>`)}
</div><span class="unit" aria-hidden="true">dBFS</span>`

// A reusable stereo peak meter. Read the live audio graph only while this
// view has a reader. Local animation never requests a settings-panel render.
export class StereoMeter extends LitElement {
  static override properties = {
    bus: {}, label: {}, reader: { attribute: false },
    graduated: { type: Boolean }, vertical: { type: Boolean },
  }
  declare bus: MeterId
  declare label: string
  declare reader?: MeterReader
  declare graduated?: boolean
  declare vertical?: boolean
  private previous = 0
  private levels: [number, number] = [floor, floor]
  private holds: [number, number] = [floor, floor]
  private until: [number, number] = [0, 0]
  private rails: HTMLElement[] = []
  private readout: HTMLElement | null = null

  static override styles = [meterStyles]
  constructor() {
    super()
    new VisibleMeter(this, 33, () => !!this.reader, () => this.tick(performance.now()))
  }
  protected override updated() {
    this.rails = Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.rail'))
    this.readout = this.vertical || this.hasAttribute('compact') ? null : this.renderRoot.querySelector<HTMLElement>('.db')
    this.holds.fill(floor)
    this.previous = 0
    if (!this.reader) this.tick(performance.now())
  }
  private tick(now: number) {
    const first = !this.previous
    const elapsed = first ? 5 : (now - this.previous) / 1000
    this.previous = now
    const signal = this.reader?.(this.bus)
    for (const i of channels) {
      const rail = this.rails[i]
      if (!rail) continue
      const db = Math.min(6, Math.max(floor, 20 * Math.log10(signal?.[i] ?? 0)))
      const level = Math.max(db, this.levels[i] - 38 * elapsed)
      const held = this.holds[i]
      if (level >= held || !signal) {
        this.holds[i] = level
        this.until[i] = now + 850
      } else if (now >= this.until[i]) this.holds[i] = Math.max(level, this.holds[i] - 21 * elapsed)
      // Most desk channels are silent. Skip identical DOM writes between samples.
      if (!first && level === this.levels[i] && held === this.holds[i]) continue
      if (first || held !== this.holds[i]) rail.style.setProperty('--hold', `${100 - percent(this.holds[i])}%`)
      if (!first && level === this.levels[i]) continue
      rail.style.setProperty('--empty', `${100 - percent(level)}%`)
      const value = level.toFixed(1)
      if (first || value !== this.levels[i].toFixed(1) || level === floor || this.levels[i] === floor) {
        rail.setAttribute('aria-valuenow', value)
        rail.setAttribute('aria-valuetext', level <= floor ? 'Silent' : `${value} dBFS`)
      }
      this.levels[i] = level
    }
    const peak = Math.max(this.holds[0], this.holds[1])
    if (this.readout) {
      const text = peak <= floor ? '−∞' : peak.toFixed(1)
      if (this.readout.textContent !== text) this.readout.textContent = text
      this.readout.classList.toggle('hot', peak >= 0)
    }
  }
  protected override render() {
    return html`
      <div class="rows">
        ${['left', 'right'].map(
          (side) => html`
            <div
              class="rail"
              role="meter"
              aria-label=${`${this.label} ${side} peak`}
              aria-valuemin="-60"
              aria-valuemax="6"
              aria-valuenow="-60"
            >
              <span class="hold"></span>
            </div>
          `,
        )}
      </div>
      ${this.vertical ? nothing : html`<span class="db" aria-hidden="true">−∞</span>`}
      ${this.graduated ? scale : nothing}`
  }
}
customElements.define('stereo-meter', StereoMeter)
