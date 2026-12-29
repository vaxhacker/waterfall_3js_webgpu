import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { weatherFrame } from '@waterfallsim/studio/scene/environment'
import { html, LitElement, nothing, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { PatternClocks } from '@waterfallsim/studio/scene/pace-clocks'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { gustAtOrigin, precipitationCount, precipitationDrift, precipitationSpeed, rainStrikes, stormCover } from '@waterfallsim/studio/scene/weather-input'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/forecast-screen.css'

function symbol(s: Settings, count: number, sunny: boolean) {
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
    ${sunny ? svg`<g transform=${bolt || count ? 'translate(33 28) scale(.74)' : 'translate(46 38)'}>
      ${Array.from({ length: 12 }, (_, i) => svg`<path transform=${`rotate(${i * 30})`}
        d="M-2.5 -22L0 -35 2.5 -22Z" fill="#fff199"/>`)}
      <circle r="20" fill="url(#solar)" stroke="#fff69a" stroke-width="1.5"/>
    </g>` : nothing}
    ${count || bolt ? svg`<path d="M23 44a13 13 0 0 1-1-26q4-13 18-9 14-15 26 5 14-3 15 11a10 10 0 0 1-3 19Z"
      fill="url(#cloud)" stroke="#e2f8ff" stroke-width="1.4"/>` : nothing}
    ${count ? [0, 1, 2, 3, 4].map(i => {
      const x = 20 + i * 13, y = 55 + i % 2 * 10
      if (pellets) return snow
        ? svg`<path d=${`M${x} ${y - 5}v10m-4-7.5 8 5m-8 0 8-5`} stroke="white" stroke-width=${1.4 + s.fluff / 75}/>`
        : svg`<circle cx=${x} cy=${y} r="4" fill="#c0ebff" stroke="white"/>`
      const drop = s.weather === 'Drizzle' ? 4 : 10
      return svg`<path d=${`M${x} ${y - 5}l${slant} ${drop}`} stroke="#69edff" stroke-width="4" stroke-linecap="round"/>`
    }) : nothing}
    ${bolt ? svg`<path d="M46 35h17L51 49h9L35 74l8-18h-8Z" fill="#ffd05b" stroke="#fffcaf" stroke-width="1.7"/>` : nothing}
  </svg>`
}

const velocity = (value: number) => `${value > 0 ? '→ ' : value < 0 ? '← ' : ''}${Math.abs(value).toFixed(2)} m/s`
const two = (n: number) => String(n).padStart(2, '0')
const clock = (t: number) => `${t >= 3600 ? Math.floor(t / 3600) + 'h ' : ""}${two(Math.floor(t / 60) % 60)}:${two(Math.floor(t) % 60)}`

// The studio sits over the playing scene. Only the instrument readings
// are needed here, without another scene render or a second weather layer.
class ForecastScreen extends LitElement {
  static override properties = {
    settings: { attribute: false },
    station: {},
    sceneName: {},
    running: { type: Boolean },
    readTime: { attribute: false }, readPaces: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare station?: string
  declare sceneName?: string
  declare running?: boolean
  declare readTime?: () => number
  declare readPaces?: () => PatternClocks
  private time!: HTMLElement
  private wind!: HTMLElement
  private gust!: HTMLElement
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private lastReading = -Infinity
  private readonly meter = new VisibleMeter(this, 125, () => {
    this.draw()
    return !!this.running && !!this.readTime &&
      (!this.reduced.matches || (this.settings.weatherCycle && this.settings.weather !== 'Clear'))
  }, () => {
    // Keep the storm countdown current in reduced motion without sweeping.
    if (this.reduced.matches && performance.now() - this.lastReading < 1000) return
    // During a storm, resample the whole bulletin on this local clock.
    // The editor and its peak controls do not need the same polling rate.
    if (this.settings.weatherCycle && this.settings.weather !== 'Clear') this.requestUpdate()
    else this.draw()
  })
  private readonly refresh = () => this.requestUpdate()

  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.refresh)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    const element = requiredElements(this.renderRoot)
    this.time = element('time')
    this.wind = element('.wind')
    this.gust = element('.gust')
    if (this.meter.shown) this.draw()
  }
  private draw() {
    this.lastReading = performance.now()
    if (!this.time) return
    const time = this.readTime?.() ?? 0
    const s = weatherFrame(this.settings, time)
    const gust = gustAtOrigin(s, time, this.readPaces?.().apart(s, time).gusts)
    const put = (field: HTMLElement, text: string) => {
      if (field.textContent !== text) field.textContent = text
    }
    put(this.wind, velocity(s.wind * gust))
    put(this.gust, `${gust.toFixed(2)}×`)
    put(this.time, clock(time))
  }
  protected override render() {
    const s = this.settings.weatherCycle && this.meter.shown && this.readTime
      ? weatherFrame(this.settings, this.readTime()) : this.settings
    const count = precipitationCount(s)
    const cover = stormCover(s)
    const sunny = !count || cover < .45
    const name = this.station?.split(' · ')[0] ?? s.region
    const place = this.sceneName || s.region
    const type = s.weather === 'Clear' ? 'Clear' : count ? s.weather : 'Dry'
    return html`
      <header>
        <svg class="emblem" viewBox="0 0 92 72" aria-hidden="true">
          <defs>
            <linearGradient id="water" x2="0" y2="1">
              <stop stop-color="#fff"/><stop offset=".52" stop-color="#55dfff"/><stop offset="1" stop-color="#1472ff"/>
            </linearGradient>
            <clipPath id="frame"><rect x="5" y="5" width="82" height="62" rx="10"/></clipPath>
          </defs>
          <g clip-path="url(#frame)">
            <circle cx="58" cy="24" r="14" fill="#ffcf47"/>
            <path d="M-2 33 17 17 33 28 48 24 55 37 68 33 79 20 98 32V70H-2Z" fill="#0c1255"/>
            <path d="M0 27H41Q56 26 56 37T65 48H84L95 68H7V48H19L26 33H0Z" fill="url(#water)"/>
            <path d="M0 30H31C36 37 28 47 25 52L23 64H0ZM41 29Q51 29 51 38T56 52H49T44 46Z" fill="#1f50ca"/>
            <path d="M0 28H36Q43 28 41 42T36 57M45 28Q53 30 53 41T61 52H89M34 32Q34 40 28 50M6 61H68M51 65H86"
              fill="none" stroke="#f2ffff" stroke-width="3" stroke-linecap="round"/>
            <path d="M2 57H15Q17 47 24 54 31 44 38 53 45 48 48 55 54 51 57 57H74" fill="#defbff"/>
          </g>
        </svg>
        <div class="title"><h1>${appTitles.forecast}</h1><div title=${place}>${place}</div></div>
        <div class="clock" data-tip="Elapsed simulation time.">
          <time></time><span>${this.running ? 'Scene' : 'Paused'}</span>
        </div>
      </header>
      <div class="broadcast">
        <div class="bulletin">
          <h2>Current Conditions</h2>
          <div class="weather">
            ${guard([s.weather, !!count, sunny, s.lightning > 0, s.fluff, s.slant], () => symbol(s, count, sunny))}
            <div class="reading">
              <strong>${type}</strong>
              <span class="place" title=${name}>${name}</span>
              <span class="count" data-tip="Number of falling particles across the scene.">${count
                ? `${count.toLocaleString('en-US')} particles` : s.weather === 'Clear' ? 'No precipitation' : 'Intensity 0%'}</span>
            </div>
          </div>
        </div>
        <slot></slot>
      </div>
      <dl>
        <div data-tip="Crosswind at the scene origin, including the current gust."><dt>Wind now</dt><dd class="wind"></dd></div>
        <div data-tip="Gust multiplier at the scene origin."><dt>Gust</dt><dd class="gust"></dd></div>
        <div data-tip="Strength of the storm cloud layer right now. It builds with precipitation and thins as the storm clears.">
          <dt>Clouds</dt><dd>${Math.round(100 * cover)}%</dd>
        </div>
        ${count ? html`
          <div data-tip="Horizontal precipitation speed. Sideways rain and blizzards add 6 m/s to Side drift.">
            <dt>Drift</dt><dd>${velocity(precipitationDrift(s))}</dd>
          </div>
          <div data-tip="Reference falling speed at scene gravity. Individual particles vary.">
            <dt>Fall</dt><dd>${precipitationSpeed(s).toFixed(2)} m/s</dd>
          </div>` : html`
          <div><dt>Mist</dt><dd>${Math.round(s.mist)}%</dd></div>
          <div><dt>Wetness</dt><dd>${Math.round(s.wetness)}%</dd></div>`}
        <div data-tip="Expected pool impacts per second. Snow falls more slowly and lands more softly than rain or hail.">
          <dt>Pool hits</dt><dd>${Number(rainStrikes(s, 1).toFixed(1))}/s</dd>
        </div>
      </dl>`
  }
}
customElements.define('forecast-screen', ForecastScreen)
