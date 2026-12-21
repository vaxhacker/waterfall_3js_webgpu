import { html } from 'lit'
import type { AirMotion } from '../sim/air-motion'
import { forecastKeys, regionalWeather } from '../sim/regional-weather'
import type { Settings } from '../sim/settings'
import { SettingsPanel } from './fields'
import { matchesRecipe } from './preset-picker'
import './forecast-screen'
import styles from './styles/local-forecast.css'

const relevant = [...forecastKeys, 'gravity', 'pi', 'elevation', 'sun', 'region', 'look', 'veil', 'foliage', 'leafFall'] as const
const changed = (a?: Settings, b?: Settings) => relevant.some(key => a?.[key] !== b?.[key])

/** The station is a view of the scene. The preset name and city can always
 * be recovered from the saved controls alone. */
export class LocalForecast extends SettingsPanel {
  static override properties = {
    live: { attribute: false, hasChanged: changed },
    running: { type: Boolean },
    readTime: { attribute: false },
    airMotion: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare live?: Settings
  declare running?: boolean
  declare readTime?: () => number
  declare airMotion?: AirMotion

  protected override render() {
    const scene = this.live ?? this.settings
    const station = regionalWeather.find(recipe => matchesRecipe(this.settings, recipe.patch))
    const clear = scene.weather === 'Clear'
    const off = clear || !(scene.rain || this.settings.routes.rain)
    const leaves = scene.foliage && (scene.leafFall || this.settings.routes.leafFall)
    const snow = scene.weather === 'Snow' || scene.weather === 'Blizzard'
    return html`<div class="station">
      <header>
        <h1>Local Forecast</h1>
        <preset-picker instant compact subject="Weather" .recipes=${regionalWeather} .settings=${this.settings}
          hint="Set precipitation, wind, mist and wetness. Includes fantasy ground haze. Lightning starts off."></preset-picker>
        ${this.control('weather')}
      </header>
      <forecast-screen .settings=${scene} .station=${station?.name} .running=${this.running}
        .readTime=${this.readTime} .airMotion=${this.airMotion}></forecast-screen>
      <div class="desk">
        <section aria-label="Precipitation">
          <h2>Precipitation ${off ? html`<small>Off</small>` : ''}</h2>
          <div ?data-idle=${clear}>${this.slider('rain')}</div>
          <div ?data-idle=${off}>${this.slider('slant')}</div>
          <div ?data-idle=${off && !leaves}>${this.slider('fallSpeed')}</div>
          <div ?data-idle=${off}>${this.slider('flakes')}</div>
          <div ?data-idle=${off || !snow}>${this.slider('fluff', 'Snow fluffiness')}</div>
        </section>
        <section aria-label="Wind and gusts">
          <h2>Wind &amp; gusts</h2>
          ${this.sliders('wind', 'gust', 'gustPeriod', 'breeze', 'mistDrift')}
        </section>
        <section aria-label="Visibility and storms">
          <h2>Visibility &amp; storms</h2>
          ${this.sliders('mist', 'haze', 'wetness')}
          <div class="alert" ?data-active=${scene.lightning > 0}>
            <small>Bright flashes above 0%</small>
            ${this.slider('lightning')}
          </div>
        </section>
      </div>
    </div>`
  }
}
customElements.define('local-forecast', LocalForecast)
