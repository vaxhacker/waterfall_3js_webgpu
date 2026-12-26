import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { forecastAt, forecastDials, forecastPatterns } from '../../../simulation/air/weather/forecast-cycle'
import { forecastKeys, regionalWeather } from '../../../simulation/air/weather/regional-weather'
import type { PatternClocks } from '../../../simulation/core/pace-clocks'
import type { Settings } from '../../../simulation/settings/settings'
import { SettingsPanel } from '../../settings/fields'
import { matchesRecipe } from '../../settings/preset-picker'
import './forecast-screen'
import { stormOffset } from './forecast-timeline'
import styles from './local-forecast.css'

// Air temperature is also editable here, but Icicle owns its search result.
const relevant = [...forecastKeys, 'gravity', 'region', 'airTemp'] as const
const changed = (a?: Settings, b?: Settings) => relevant.some(key => a?.[key] !== b?.[key])
const durations = forecastDials.filter(key => key !== 'stormPhase')

export class LocalForecast extends SettingsPanel {
  // Choosing a cycle halfway through a show should still reveal the storm.
  // Its name follows the weather and durations, even after seeking.
  private readonly recipes = [
    ...Object.entries(forecastPatterns).map(([name, pattern]) => {
      const { stormPhase, ...patch } = pattern
      const { period } = forecastAt(pattern, 0)
      return {
        group: 'Weather cycles', name, patch,
        resolve: () => ({ ...patch, stormPhase: stormOffset(this.readTime?.() ?? 0, period, stormPhase) }),
      }
    }),
    ...regionalWeather,
  ]

  static override properties = {
    live: { attribute: false, hasChanged: changed },
    running: { type: Boolean },
    sceneName: {},
    readTime: { attribute: false }, readPaces: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare live?: Settings
  declare running?: boolean
  declare sceneName?: string
  declare readTime?: () => number
  declare readPaces?: () => PatternClocks

  protected override render() {
    const s = this.settings
    const station = regionalWeather.find(recipe => matchesRecipe(s, recipe.patch))
    return html`<div class="station">
      <forecast-screen .settings=${this.live ?? s} .station=${station?.name} .running=${this.running}
        .readTime=${this.readTime} .readPaces=${this.readPaces} .sceneName=${this.sceneName}>
        <forecast-timeline .settings=${s} .live=${this.live ?? s} .running=${this.running}
          .readTime=${this.readTime} .pins=${this.pins}></forecast-timeline>
      </forecast-screen>
      ${guard([this.settings, this.pins], () => this.controls())}
    </div>`
  }

  // Scene automation changes the live readings continuously. The controls
  // and the recipe selector edit the saved peak values only.
  private controls() {
    const s = this.settings
    const clear = s.weather === 'Clear'
    const off = clear || !(s.rain || s.routes.rain)
    const leaves = s.foliage && (s.leafFall || s.routes.leafFall)
    const snow = s.weather === 'Snow' || s.weather === 'Blizzard'
    return html`
      <div class="sources">
        <preset-picker instant compact subject="Weather" .recipes=${this.recipes} .settings=${s}
          hint="Choose a timed weather cycle or regional conditions."></preset-picker>
        ${this.control('weather')}
        ${this.control('weatherCycle')}
      </div>
      <div class="schedule" ?data-steady=${!s.weatherCycle}>
        <div class="durations">${this.sliders(...durations)}</div>
      </div>
      <div class="desk">
        <section aria-label="Precipitation">
          <h2>Precipitation ${off ? html`<small>Off</small>` : ''}</h2>
          <div ?data-idle=${clear}>${this.slider('rain')}</div>
          <div ?data-idle=${off}>${this.slider('slant')}</div>
          <div ?data-idle=${off && !leaves}>${this.slider('fallSpeed')}</div>
          <div ?data-idle=${off}>${this.slider('flakes')}</div>
        </section>
        <section aria-label="Wind and gusts">
          <h2>Wind &amp; gusts</h2>
          ${this.sliders('wind', 'gust', 'gustPeriod', 'breeze')}
        </section>
        <section aria-label="Visibility and storms">
          <h2>Visibility</h2>
          ${this.sliders('stormClouds', 'mist', 'mistDrift', 'haze', 'wetness')}
        </section>
        <section class="surface" aria-label="Snow and lightning">
          <h2>Snow &amp; lightning</h2>
          ${this.slider('airTemp', 'Air temp.')}
          <div ?data-idle=${off || !snow}>${this.slider('fluff', 'Snow fluffiness')}</div>
          <div ?data-idle=${!snow}>${this.slider('snowCover')}</div>
          <div class="alert" ?data-active=${s.lightning > 0}>
            <small>Bright flashes above 0%</small>
            ${this.slider('lightning')}
          </div>
        </section>
      </div>`
  }
}
customElements.define('local-forecast', LocalForecast)
