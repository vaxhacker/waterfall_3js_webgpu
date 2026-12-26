import { html, svg } from 'lit'
import { forecastAt, forecastDials } from '../../../simulation/air/weather/forecast-cycle'
import type { Settings } from '../../../simulation/settings/settings'
import { SettingsPanel } from '../../settings/fields'
import { requiredElements } from '../../controls/required-element'
import { VisibleMeter } from '../../controls/visible-meter'
import styles from './forecast-timeline.css'

const keys = [...forecastDials, 'weatherCycle', 'weather'] as const
const changed = (a?: Settings, b?: Settings) => keys.some(k => a?.[k] !== b?.[k])
const duration = (seconds: number) => {
  const s = Math.ceil(seconds)
  const pad = (n: number) => String(n).padStart(2, '0')
  return s >= 3600
    ? `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
    : `${Math.floor(s / 60)}:${pad(s % 60)}`
}

// Both a scrub and a newly chosen cycle put the playhead at a specific
// position without moving scene time. Save the shift on the dial's grid.
export function stormOffset(time: number, period: number, position: number) {
  const now = ((time % period) / period) * 100
  const offset = (Math.min(position, 99.9) - now + 100) % 100
  return Math.round(offset * 10) / 10
}

// A single input seeks the schedule. Its thumb shows scene time within
// the cycle. The saved control is the phase shift relative to scene time.
export class ForecastTimeline extends SettingsPanel {
  static override properties = {
    live: { attribute: false, hasChanged: changed },
    readTime: { attribute: false },
    running: { type: Boolean },
  }
  static override styles = [...super.styles, styles]
  declare live: Settings
  declare readTime?: () => number
  declare running?: boolean
  private seek!: HTMLInputElement
  private phase!: HTMLElement
  private next!: HTMLElement
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly refresh = () => this.requestUpdate()
  private lastReading = -Infinity
  private readonly meter = new VisibleMeter(this, 100, () => {
    this.draw()
    return !!this.running && !!this.readTime && this.active
  }, () => {
    // Keep the storm countdown current in reduced motion without sweeping.
    if (!this.motion.matches || performance.now() - this.lastReading >= 1000) this.draw()
  })
  private get active() {
    return this.live.weatherCycle && this.live.weather !== 'Clear'
  }
  override connectedCallback() {
    super.connectedCallback()
    this.motion.addEventListener('change', this.refresh)
  }
  override disconnectedCallback() {
    this.motion.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    const get = requiredElements(this.renderRoot)
    this.seek = get('input')
    this.phase = get('.phase')
    this.next = get('.next')
    if (this.meter.shown) this.draw()
  }
  private scrub() {
    let stormPhase = this.seek.valueAsNumber
    if (this.active) {
      const time = this.readTime?.() ?? 0
      const { period } = forecastAt(this.live, time)
      stormPhase = stormOffset(time, period, stormPhase)
    }
    this.tune({ stormPhase })
  }
  private draw() {
    this.lastReading = performance.now()
    if (!this.seek) return
    const f = forecastAt(this.live, this.active ? this.readTime?.() ?? 0 : 0)
    const phase = this.active
      ? `${f.phase} · ${duration(f.remaining)} left · ${Math.round(f.intensity * 100)}%`
      : this.live.weatherCycle ? 'Clear · cycle idle' : 'Steady'
    const next = this.active ? `Next in ${duration(f.next)}` : `Cycle ${duration(f.period)}`
    if (this.phase.textContent !== phase) this.phase.textContent = phase
    if (this.next.textContent !== next) this.next.textContent = next
    const position = this.active ? (100 * f.elapsed / f.period).toFixed(1) : String(this.live.stormPhase)
    if (Number(this.seek.value) !== Number(position)) this.seek.value = position
    const value = this.active ? `${duration(f.elapsed)} of ${duration(f.period)}, ${phase}` : `${position}% offset`
    if (this.seek.getAttribute('aria-valuetext') !== value) this.seek.setAttribute('aria-valuetext', value)
  }
  protected override render() {
    const s = this.live
    const { period } = forecastAt(s, 0)
    const unit = 1000 / period
    const rise = s.stormRise * unit, fall = s.stormClear * unit
    const high = rise + s.stormHold * unit
    const end = high + fall
    // Cubic Bezier with equally spaced x points is the simulation's
    // smoothstep. It preserves even a 1-second rise in a multi-hour cycle.
    const path = `M0 43 C${rise / 3} 43 ${2 * rise / 3} 5 ${rise} 5 H${high}
      C${high + fall / 3} 5 ${end - fall / 3} 43 ${end} 43 H1000`
    return html`
      <div class="head">
        <strong class="phase"></strong>
        <span class="next"></span>
        <span class="offset">Offset
          <precise-value .param=${'stormPhase'} .label=${'Cycle offset'} .value=${this.settings.stormPhase}
            .text=${this.settings.stormPhase.toFixed(1) + '%'}></precise-value>
          ${this.routing('stormPhase')}
        </span>
      </div>
      <div class="plot" ?data-idle-cycle=${!this.active}>
        <svg viewBox="0 0 1000 48" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="intensity" x2="0" y2="1">
              <stop stop-color="#ffb347"/><stop offset=".24" stop-color="#e5d851"/>
              <stop offset=".55" stop-color="#60c479"/><stop offset="1" stop-color="#1492bf"/>
            </linearGradient>
          </defs>
          <path d=${path} fill="url(#intensity)" fill-opacity=".76" stroke="#e4fbff" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
          ${[rise, high, end].map(x => svg`<line x1=${x} x2=${x} y1="0" y2="48" stroke="#fff9" stroke-dasharray="2 3" vector-effect="non-scaling-stroke"/>`)}
        </svg>
        <input type="range" aria-label="Storm position" min="0" max="100" step="0.1" data-setting="stormPhase"
          data-tip="Drag to change the cycle offset. Height shows the fraction of peak intensity."
          @input=${this.scrub}>
      </div>
      <div class="axis" aria-hidden="true">${[0,.25,.5,.75,1].map(x => html`<span>${duration(x * period)}</span>`)}</div>`
  }
}
customElements.define('forecast-timeline', ForecastTimeline)
