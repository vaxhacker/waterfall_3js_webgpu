import meterStyles from './styles/stereo-meter.css'
import bridgeStyles from './styles/peak-dial.css'
import { peakAngle, peakDial } from './peak-dial'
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
  private needle: SVGPathElement | null = null
  private previous = 0
  private levels: [number, number] = [floor, floor]
  private holds: [number, number] = [floor, floor]
  private until: [number, number] = [0, 0]
  private rails: HTMLElement[] = []
  private readout: HTMLElement | null = null

  static override styles = [meterStyles, bridgeStyles]
  constructor() {
    super()
    new VisibleMeter(this, 33, () => !!this.reader, () => this.tick(performance.now()))
  }
  protected override updated() {
    this.rails = Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.rail'))
    this.readout = this.vertical ? null : this.renderRoot.querySelector<HTMLElement>('.db')
    this.needle = this.renderRoot.querySelector<SVGPathElement>('.needle')
    this.holds.fill(floor)
    this.previous = 0
    if (!this.reader) this.tick(performance.now())
  }
  private tick(now: number) {
    const first = !this.previous
    const elapsed = first ? 5 : (now - this.previous) / 1000
    this.previous = now
    const signal = this.reader?.(this.bus)
    const last = Math.max(this.levels[0], this.levels[1])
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
      rail.style.setProperty('--empty', `${100 - percent(level)}%`)
      rail.style.setProperty('--hold', `${100 - percent(this.holds[i])}%`)
      rail.setAttribute('aria-valuenow', level.toFixed(1))
      rail.setAttribute('aria-valuetext', level <= floor ? 'Silent' : `${level.toFixed(1)} dBFS`)
      this.levels[i] = level
    }
    const level = Math.max(this.levels[0], this.levels[1])
    if (this.needle && (first || level !== last))
      this.needle.style.transform = `rotate(${peakAngle(level)}deg)`
    const peak = Math.max(this.holds[0], this.holds[1])
    if (this.readout) {
      const text = peak <= floor ? '−∞' : peak.toFixed(1)
      if (this.readout.textContent !== text) this.readout.textContent = text
      this.readout.classList.toggle('hot', peak >= 0)
    }
  }
  protected override render() {
    return html`${this.vertical ? html`<div class="dial" ?data-lit=${!!this.reader}>${peakDial}</div>` : nothing}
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
      <span class="db" aria-hidden="true">−∞</span>
      ${this.graduated ? scale : nothing}`
  }
}
customElements.define('stereo-meter', StereoMeter)
