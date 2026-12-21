import { html, LitElement, nothing, svg } from 'lit'
import type { AirMotion } from '../sim/air-motion'
import type { Settings } from '../sim/settings'
import { gustAtOrigin, precipitationCount, precipitationDrift, precipitationSpeed, rainStrikes } from '../sim/weather-input'
import { requiredElements } from './required-element'
import { ForecastSky } from './forecast-sky'
import { foundation } from './foundation'
import { VisibleMeter } from './visible-meter'
import styles from './styles/forecast-screen.css'

function symbol(s: Settings, count: number) {
  const snow = s.weather === 'Snow' || s.weather === 'Blizzard'
  const pellets = snow || s.weather === 'Hail'
  const slant = Math.min(9, Math.max(-9, precipitationDrift(s)))
  const bolt = s.lightning > 0
  return html`<svg class="symbol" aria-hidden="true" viewBox="0 0 95 76">
    <defs>
      <radialGradient id="solar" cx=".38" cy=".32" r=".7">
        <stop stop-color="#ffffdc"/><stop offset=".55" stop-color="#ffe573"/><stop offset="1" stop-color="#ff8551"/>
      </radialGradient>
      <linearGradient id="cloud" x2="0" y2="1">
        <stop stop-color="white"/><stop offset=".42" stop-color="#c1e7ff"/><stop offset="1" stop-color="#5c81ca"/>
      </linearGradient>
    </defs>
    ${!count || s.weather === 'Drizzle' ? svg`<g transform=${bolt || count ? 'translate(33 28) scale(.74)' : 'translate(46 38)'}>
      ${Array.from({ length: 12 }, (_, i) => svg`<path transform=${`rotate(${i * 30})`}
        d="M-2.5 -22L0 -35 2.5 -22Z" fill="#fff199"/>`)}
      <circle r="20" fill="url(#solar)" stroke="#fff69a" stroke-width="1.5"/>
    </g>` : nothing}
    ${count || bolt ? svg`<path d="M23 44a13 13 0 0 1-1-26q4-13 18-9 14-15 26 5 14-3 15 11a10 10 0 0 1-3 19Z"
      fill="url(#cloud)" stroke="#e2f8ff" stroke-width="1.4"/>` : nothing}
    ${count ? [0, 1, 2, 3, 4].map(i => {
      const x = 20 + i * 13, y = 55 + i % 2 * 10
      if (pellets) return snow
        ? svg`<path d=${`M${x} ${y - 5}v10m-4-7.5 8 5m-8 0 8-5`} stroke="white" stroke-width="2"/>`
        : svg`<circle cx=${x} cy=${y} r="4" fill="#c0ebff" stroke="white"/>`
      const drop = s.weather === 'Drizzle' ? 4 : 10
      return svg`<path d=${`M${x} ${y - 5}l${slant} ${drop}`} stroke="#69edff" stroke-width="4" stroke-linecap="round"/>`
    }) : nothing}
    ${bolt ? svg`<path d="M46 35h17L51 49h9L35 74l8-18h-8Z" fill="#ffd05b" stroke="#fffcaf" stroke-width="1.7"/>` : nothing}
  </svg>`
}

const velocity = (value: number) => `${value > 0 ? '→ ' : value < 0 ? '← ' : ''}${Math.abs(value).toFixed(2)} m/s`
const two = (n: number) => String(n).padStart(2, '0')
const clock = (t: number) => `${two(Math.floor(t / 60))}:${two(Math.floor(t) % 60)}`

/** A station graphic on the simulation clock. All motion and meter updates
 * live here so the controls never move or rerender on a gust. */
class ForecastScreen extends LitElement {
  static override properties = {
    settings: { attribute: false },
    station: {},
    running: { type: Boolean },
    readTime: { attribute: false },
    airMotion: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare station?: string
  declare running?: boolean
  declare readTime?: () => number
  declare airMotion?: AirMotion
  private dirty = true
  private sky!: ForecastSky
  private time!: HTMLElement
  private wind!: HTMLElement
  private gust!: HTMLElement
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly resize = new ResizeObserver(() => this.refresh())
  private readonly meter = new VisibleMeter(this, 40, () => {
    if (this.dirty) this.draw()
    return !!this.running && !!this.readTime && !this.reduced.matches
  }, () => this.draw())

  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
    this.reduced.addEventListener('change', this.refresh)
    this.dirty = true
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.resize.disconnect()
    this.reduced.removeEventListener('change', this.refresh)
  }
  protected override willUpdate() {
    this.dirty = true
  }
  protected override firstUpdated() {
    const element = requiredElements(this.renderRoot)
    this.sky = new ForecastSky(element('canvas'))
    this.time = element('time')
    this.wind = element('.wind')
    this.gust = element('.gust')
  }
  private readonly refresh = () => {
    this.dirty = true
    if (this.meter.shown) this.requestUpdate()
  }
  private draw() {
    if (!this.sky) return
    this.dirty = false
    const s = this.settings, time = this.readTime?.() ?? 0
    const gust = gustAtOrigin(s, time)
    const wind = s.wind * gust
    const put = (field: HTMLElement, text: string) => {
      if (field.textContent !== text) field.textContent = text
    }
    put(this.wind, velocity(wind))
    put(this.gust, `${gust.toFixed(2)}×`)
    put(this.time, clock(time))
    this.sky.draw(s, time, wind, this.airMotion, this.reduced.matches)
  }
  protected override render() {
    const s = this.settings, count = precipitationCount(s)
    const name = this.station?.split(' · ')[0] ?? s.region
    const type = s.weather === 'Clear' ? 'Clear' : count ? s.weather : 'Dry'
    return html`
      <div class="broadcast">
        <div class="bulletin">
          <h2>Current Conditions</h2>
          <div class="place" title=${name}>${name}</div>
          <div class="weather">
            ${symbol(s, count)}
            <div><strong>${type}</strong>
              <span data-tip="Number of falling particles across the full scene.">${count
                ? `${count.toLocaleString('en-US')} particles` : s.weather === 'Clear' ? 'No precipitation' : 'Intensity 0%'}</span>
            </div>
          </div>
        </div>
        <div class="panorama">
          <canvas role="img" aria-label=${`${name}, ${type}. Windsock shows crosswind.${s.lightning ? ' Lightning enabled.' : ''}`}></canvas>
          <span class="clock" data-tip="Elapsed simulation time in minutes and seconds.">
            ${this.running ? 'Scene' : 'Paused'} <time></time>
          </span>
        </div>
      </div>
      <dl>
        <div data-tip="Crosswind at the scene origin, including the current gust."><dt>Wind now</dt><dd class="wind"></dd></div>
        <div data-tip="Gust multiplier at the scene origin."><dt>Gust</dt><dd class="gust"></dd></div>
        ${count ? html`
          <div data-tip="Horizontal precipitation speed. Sideways rain and blizzards add 6 m/s to Side drift.">
            <dt>Drift</dt><dd>${velocity(precipitationDrift(s))}</dd>
          </div>
          <div data-tip="Reference falling speed at scene gravity. Individual particles vary.">
            <dt>Fall</dt><dd>${precipitationSpeed(s).toFixed(2)} m/s</dd>
          </div>` : html`
          <div><dt>Mist</dt><dd>${Math.round(s.mist)}%</dd></div>
          <div><dt>Wetness</dt><dd>${Math.round(s.wetness)}%</dd></div>`}
        <div data-tip="Expected impacts per second from rain or hail, using the pool simulation.">
          <dt>Pool hits</dt><dd>${Number(rainStrikes(s, 1).toFixed(1))}/s</dd>
        </div>
      </dl>`
  }
}
customElements.define('forecast-screen', ForecastScreen)
