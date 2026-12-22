import { html, nothing, type PropertyValues } from 'lit'
import { icePrograms, skyboxEntry, sunlightPrograms, sunoKeys } from '../sim/skybox-programs'
import { controls, skies, type Settings, type Parameter } from '../sim/settings'
import { SettingsPanel } from './fields'
import { orreryKeys } from './sky-bodies'
import './preset-picker'
import './suno-sky'
import './suno-mark'
import styles from './styles/suno.css'

// Orrery owns manual placement, companion suns and the eclipse geometry.
const skyFields = [...sunoKeys, ...orreryKeys]

class SunoStudio extends SettingsPanel {
  static override properties = {
    live: { attribute: false }, running: { type: Boolean }, readTime: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare live?: Settings
  declare running?: boolean
  declare readTime?: () => number

  constructor() {
    super()
    this.compactSliders = true
  }

  protected override shouldUpdate(changes: PropertyValues<this>) {
    if (!super.shouldUpdate(changes)) return false
    const previous = changes.get('live'), live = this.live
    if (!previous || !live || changes.size !== 1) return true
    // A manual step can advance the sky while its playback timer is stopped.
    if (!this.running && live.orreryEnabled && live.orreryRate) return true
    return skyFields.some(key => previous[key] !== live[key])
  }

  private field(key: Parameter, label: string = controls[key][0], dial = false) {
    const s = this.live ?? this.settings
    const tip = skyboxEntry(key, s)?.hint
    const mapped = this.settings.routes[key] || s[key] !== this.settings[key]
    const value = Number(s[key].toFixed(4)) + controls[key][4]
    return html`<div class=${dial ? 'dial' : 'rail'} ?data-idle=${!!tip} data-tip=${tip ?? nothing}>
      ${this.slider(key, label, undefined, dial)}
      <output aria-live="off" data-tip=${mapped ? label + ' · live ' + value : nothing}>${mapped ? '→ ' + value : ''}</output>
    </div>`
  }

  protected override render() {
    const s = this.live ?? this.settings
    return html`<article>
      <header>
        <h2 aria-label="SunO)))"><suno-mark faceplate></suno-mark></h2>
        <preset-picker instant compact subject="Sunlight" .settings=${this.settings} .recipes=${sunlightPrograms}
          hint="Set the sky lighting, intensity and corona. Position and size stay with Orrery."></preset-picker>
        <preset-picker instant compact subject="Ice" .settings=${this.settings} .recipes=${icePrograms}
          hint="Shape the halo rings, sundogs and pillars formed by ice crystals in the air."></preset-picker>
      </header>
      <div class="desk">
        <section class="light" aria-label="Sunlight">
          <h3>Sunlight</h3>
          <div class="pair">
            ${this.field('sunlight', 'Sunlight', true)}
            ${this.field('sunHalo', 'Sun halo', true)}
          </div>
          ${this.field('shafts', 'Sunbeams')}
          ${this.field('ambient')}
          ${this.field('starlight')}
          ${this.control('shadows')}
          ${this.field('penumbra', 'Softness')}
          ${this.field('shadowFloor', 'Shadow lift')}
        </section>
        <main>
          <suno-sky .settings=${s} .running=${this.running} .readTime=${this.readTime}></suno-sky>
          ${this.select('Lighting', 'sky', skies, true)}
        </main>
        <section class="ice" aria-label="Ice crystals">
          <h3>Ice crystals</h3>
          <div class="pair">
            ${this.field('halo', 'Ice halo', true)}
            ${this.field('sundogs', 'Sundogs', true)}
          </div>
          ${this.field('haloRadius')}
          ${this.field('haloWidth')}
          ${this.field('dispersion')}
          ${this.field('parhelion')}
          ${this.field('outerArc')}
          ${this.field('pillar')}
        </section>
      </div>
    </article>`
  }
}
customElements.define('suno-studio', SunoStudio)
