import { html, svg, nothing } from 'lit'
import { icePrograms, skyboxEntry, sunlightPrograms } from '../sim/skybox-programs'
import { controls, skies, type Settings, type Parameter } from '../sim/settings'
import { SettingsPanel } from './fields'
import './preset-picker'
import './suno-sky'
import styles from './styles/suno.css'

const sunshine = svg`<svg viewBox="0 0 104 76" aria-hidden="true">
  <g transform="translate(36 38)">
    <g fill="#ef6226">
      ${Array.from({ length: 14 }, (_, i) => svg`<path transform=${'rotate(' + (i * 360 / 14) + ')'}
        d="M-5-23Q-3-28 0-35Q4-29 5-23Z"/>`)}
    </g>
    <circle r="23" fill="#ffbd37" stroke="#ef6226" stroke-width="2"/>
    <path d="M-15-11Q-10-18-4-18" stroke="#fff2ad" stroke-width="3" stroke-linecap="round" fill="none"/>
    <g fill="#311b23">
      <ellipse rx="3.1" ry="4.5" cx="-9" cy="-2"/>
      <ellipse rx="3.1" ry="4.5" cx="9" cy="-2"/>
      <circle r="1.2" fill="#fff" cx="-9.6" cy="-3.5"/>
      <circle r="1.2" fill="#fff" cx="8.4" cy="-3.5"/>
      <path d="M-6 5Q0 7 6 5Q5 13 0 13T-6 5"/>
      <path d="M-4 10Q0 7 4 10Q0 15-4 10" fill="#ff8770"/>
    </g>
    <g fill="#fb7740">
      <ellipse rx="4.3" ry="2.9" cx="-14" cy="5"/>
      <ellipse rx="4.3" ry="2.9" cx="14" cy="5"/>
    </g>
    <g stroke-width="6.1" stroke-linecap="round" fill="none">
      <path d="M35-19Q50 0 35 19" stroke="#e95127"/>
      <path d="M43-25Q63 0 43 25" stroke="#b4332d"/>
      <path d="M51-31Q77 0 51 31" stroke="#202d34"/>
    </g>
  </g>
</svg>`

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
        <h2 aria-label="SunO)))">Sun${sunshine}</h2>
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
