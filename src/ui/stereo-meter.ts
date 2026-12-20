import meterStyles from './styles/stereo-meter.css'
import { html, LitElement } from 'lit'
import type { MeterId, MeterReader } from '../sim/mixer'

const floor = -60
const percent = (db: number) => (100 * (db - floor)) / (6 - floor)

// A reusable stereo peak meter. Read the live audio graph only while this
// view has a reader. Local animation never requests a settings-panel render.
export class StereoMeter extends LitElement {
  static override properties = { bus: {}, label: {}, reader: { attribute: false } }
  declare bus: MeterId
  declare label: string
  declare reader?: MeterReader
  private frame = 0
  private previous = 0
  private levels = [floor, floor]
  private holds = [floor, floor]
  private until = [0, 0]
  private rails: HTMLElement[] = []
  private readout?: HTMLElement

  static override styles = meterStyles
  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    cancelAnimationFrame(this.frame)
    super.disconnectedCallback()
  }
  protected override updated() {
    cancelAnimationFrame(this.frame)
    this.rails = Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.rail'))
    this.readout = this.renderRoot.querySelector<HTMLElement>('.db')!
    this.previous = 0
    if (this.isConnected) this.tick(performance.now())
  }
  private tick = (now: number) => {
    if (!this.isConnected) return
    if (this.reader) this.frame = requestAnimationFrame(this.tick)
    if (this.previous && now - this.previous < 30) return
    const elapsed = this.previous ? (now - this.previous) / 1000 : 5
    this.previous = now
    const signal = this.reader?.(this.bus)
    for (let i = 0; i < 2; i++) {
      const db = Math.min(6, Math.max(floor, 20 * Math.log10(signal?.[i] ?? 0)))
      const level = Math.max(db, this.levels[i]! - 38 * elapsed)
      if (level >= this.holds[i]! || !signal) {
        this.holds[i] = level
        this.until[i] = now + 850
      } else if (now >= this.until[i]!) this.holds[i] = Math.max(level, this.holds[i]! - 21 * elapsed)
      const rail = this.rails[i]!
      rail.style.setProperty('--empty', 100 - percent(level) + '%')
      rail.style.setProperty('--hold', 100 - percent(this.holds[i]!) + '%')
      rail.setAttribute('aria-valuenow', level.toFixed(1))
      rail.setAttribute('aria-valuetext', level <= floor ? 'Silent' : level.toFixed(1) + ' dBFS')
      this.levels[i] = level
    }
    const peak = Math.max(this.holds[0]!, this.holds[1]!)
    if (this.readout) {
      const text = peak <= floor ? '−∞' : peak.toFixed(1)
      if (this.readout.textContent !== text) this.readout.textContent = text
      this.readout.classList.toggle('hot', peak >= 0)
    }
  }
  protected override render() {
    return html`<div class="rows">
        ${['left', 'right'].map(
          (side) => html`
            <div
              class="rail"
              role="meter"
              aria-label=${this.label + ' ' + side + ' peak'}
              aria-valuemin="-60"
              aria-valuemax="6"
              aria-valuenow="-60"
            >
              <span class="hold"></span>
            </div>
          `,
        )}
      </div>
      <span class="db" aria-hidden="true">−∞</span>`
  }
}
customElements.define('stereo-meter', StereoMeter)
