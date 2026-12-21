import { html } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { fixtures, type lampParts } from '../sim/lighting'
import type { Lamp } from '../sim/light-edit'
import type { Parameter, Settings } from '../sim/settings'
import { SettingsPanel, type Field } from './fields'
import { beamAliases, beamKeys, beamPrograms, fluorescentBank, mistKeys, skyKeys, waterKeys } from './lighting'
import { revealSetting } from './reveal'
import { lampColor, type BeamClock } from './beam-stage'
import './light-placement'
import './studio-tabs'
import './preset-picker'
import styles from './styles/beamz.css'

const tabs = [
  { id: 'Fixtures', help: 'Place, color and focus the selected light. Extend a point source into a strip.' },
  { id: 'Air & water', help: 'Scatter beams in mist and through falling water. Set sky fill, shadows and lamp flare.' },
  { id: 'Circuit', help: fluorescentBank.help },
] as const
type Tab = typeof tabs[number]['id']
const ambience: readonly Field[] = [...mistKeys, ...waterKeys, ...skyKeys]
const names = { key: 'Key', fill: 'Fill', rim: 'Rim' }
const relevant = [...beamKeys, 'shadows', 'sunlight', 'sun', 'elevation', 'moon', 'moonX', 'moonY', 'moonPhase', 'moonSpeed',
  'moonLight', 'worldSunHeight', 'stars', 'flow', 'freeze', 'lip', 'riverEnabled', 'orreryEnabled'] as const
const changed = (a?: Settings, b?: Settings) => {
  if (!a || !b || a.orreryEnabled || b.orreryEnabled || a.riverEnabled || b.riverEnabled) return true
  return relevant.some(key => a[key] !== b[key])
}

export class Beamz extends SettingsPanel {
  static override properties = {
    lamp: { state: true }, tab: { state: true },
    live: { attribute: false, hasChanged: changed }, running: { type: Boolean },
    readTime: { attribute: false }, readClock: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare live?: Settings
  declare running?: boolean
  declare readTime?: () => number
  declare readClock?: BeamClock
  declare private lamp: Lamp
  declare private tab: Tab
  constructor() {
    super()
    this.lamp = 'key'
    this.tab = 'Fixtures'
    this.compactSliders = true
  }

  async reveal(field: Field) {
    if (!beamAliases.has(field)) return false
    const lamp = fixtures.find(id => field.startsWith(id))
    if (lamp) this.lamp = lamp
    if (field !== 'shafts' && field !== 'moonShafts')
      this.tab = lamp ? 'Fixtures' : ambience.includes(field) ? 'Air & water' : 'Circuit'
    await this.updateComplete
    return revealSetting(this, field)
  }

  private preset(e: CustomEvent<string>) {
    const patch = beamPrograms.find(recipe => recipe.name === e.detail)?.patch
    // A strip for another circuit should put its actual handles in hand.
    const lamp = fixtures.find(id => patch?.[`${id}Power`])
    if (lamp) this.lamp = lamp
  }

  private strip(title: string, keys: readonly Parameter[], inactive = false) {
    const short = (key: Parameter) => key.endsWith('Kelvin') ? 'Kelvin' : key.endsWith('Ballast') ? 'Circuit mix' :
      key.endsWith('Cone') ? 'Half-angle' : undefined
    return html`<section aria-label=${title} ?data-idle=${inactive}>
      <h2>${title}</h2>${repeat(keys, k => k, k => this.slider(k, short(k)))}
    </section>`
  }
  private fixtures() {
    const key = (part: typeof lampParts[number]) => `${this.lamp}${part}` as const
    return html`<div class="strips fixtures">
      ${this.strip('Position', [key('X'), key('Z'), key('Y'), key('Radius')])}
      ${this.strip('Beam & aim', [key('Cone'), key('Azimuth'), key('Tilt'), key('Softness')])}
      ${this.strip('Color', [key('Hue'), key('Color'), key('Kelvin'), key('Tint')])}
      ${this.strip('Strip light', [key('Bar'), key('BarRoll'), key('Housing'), key('Ballast')])}
    </div>`
  }
  private atmosphere() {
    const s = this.live ?? this.settings
    const dark = !(s.keyPower || s.fillPower || s.rimPower)
    return html`<div class="strips">
      ${this.strip('Light in mist', mistKeys, dark)}
      ${this.strip('Backlit water', waterKeys, dark)}
      <section aria-label="Celestial light"><h2>Celestial light</h2>
        ${this.sliders('ambient', 'starlight')}
        <div ?data-idle=${!s.shadows}>${this.sliders('shadowFloor', 'penumbra')}</div>
        ${!s.shadows ? html`<small>Sun shadows off</small>` : ''}
      </section>
    </div>`
  }
  private circuit() {
    return html`<div class="strips">
      ${this.strip('Fluorescent circuits', fluorescentBank.fields)}
      ${this.strip('Outage & restart', fluorescentBank.groups[0].fields)}
      <section aria-label="Timing by row"><h2>Timing by row</h2>
        ${this.sliders('tubeSync', 'tubeDelay')}
        <preset-picker instant compact subject="Circuit" .recipes=${fluorescentBank.recipes}
          .settings=${this.settings} hint=${fluorescentBank.help}></preset-picker>
      </section>
    </div>`
  }
  protected override render() {
    const s = this.live ?? this.settings
    const id = this.lamp
    return html`<div class="console" style=${`--lamp:${lampColor(this.settings, id)}`}>
      <header>
        <h1><svg viewBox="0 0 56 34" aria-hidden="true">
          <path stroke="#ffe796" d="M1 17H17L25 13 54 4"/>
          <path stroke="#ff9eac" d="M23 15l31-4"/>
          <path stroke="#be9bff" d="M22 16l32 4"/>
          <path stroke="#60e5ff" d="M22 17l32 12"/>
          <path stroke="white" stroke-width="1.7" d="M10 29L25 3l15 26Z"/>
        </svg>Beamz</h1>
        <preset-picker instant compact subject="Lighting" .recipes=${beamPrograms} .settings=${this.settings}
          @recipe-applied=${this.preset}></preset-picker>
        <div class="selector" role="group" aria-label="Fixture">
          ${fixtures.map(lamp => html`<button type="button" style=${`--led:${lampColor(s, lamp)}`}
            aria-pressed=${lamp === id} aria-label=${`${names[lamp]} light`}
            aria-description=${s[`${lamp}Power`] ? `Power ${s[`${lamp}Power`].toFixed(1)}` : 'Power off'}
            @click=${() => { this.lamp = lamp }}>
            <i ?data-lit=${s[`${lamp}Power`] > 0}></i>${names[lamp]}</button>`)}
        </div>
      </header>
      <div class="workbench">
        <div class="sky">
          <beam-stage .settings=${s} .base=${this.settings} .lamp=${id} .running=${this.running}
            .readTime=${this.readTime} .readClock=${this.readClock}></beam-stage>
          <div class="shafts">
            ${this.slider('shafts', 'Sun beams')}
            ${this.slider('moonShafts')}
          </div>
        </div>
        <div class="focus">
          <light-placement .settings=${this.settings} .lamp=${id}></light-placement>
          ${this.slider(`${id}Power`, `${names[id]} power`)}
        </div>
      </div>
      <studio-tabs label="Lighting controls" .tabs=${tabs} .selected=${this.tab}
        @change-view=${(e: CustomEvent<Tab>) => { this.tab = e.detail }}>
        ${this.tab === 'Fixtures' ? this.fixtures() : this.tab === 'Air & water' ? this.atmosphere() : this.circuit()}
      </studio-tabs>
    </div>`
  }
}
customElements.define('beamz-studio', Beamz)
