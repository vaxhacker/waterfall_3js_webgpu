import { appBanks, extraBanks } from '@waterfallsim/studio/ui/app-banks'
import { html } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { DesignTransit } from '@waterfallsim/studio/scene/designer-flow'
import { designerKeys } from '@waterfallsim/studio/ui/designer-programs'
import { fixtures, type lampParts } from '@waterfallsim/studio/scene/lighting'
import type { Lamp } from '@waterfallsim/studio/scene/light-edit'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import { beamAliases, beamKeys, beamPrograms, fluorescentBank, mistKeys, waterKeys } from '@waterfallsim/studio/ui/lighting'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import { lampColor, type BeamClock } from '@waterfallsim/studio/ui/beam-stage'
import '@waterfallsim/studio/ui/beam-color'
import '@waterfallsim/studio/ui/light-placement'
import '@waterfallsim/studio/ui/studio-tabs'
import '@waterfallsim/studio/ui/preset-picker'
import styles from './styles/beamz.css'

const tabs = [
  { id: 'Fixtures', help: 'Place, color and focus the selected light. Extend a point source into a strip.' },
  { id: 'Air & water', help: 'Scatter the installed lights through spray and falling water.' },
  { id: 'Circuit', help: fluorescentBank.help },
] as const
type Tab = typeof tabs[number]['id']
const ambience: readonly Field[] = [...mistKeys, ...waterKeys]
const names = { key: 'Key', fill: 'Fill', rim: 'Rim' }
const relevant = [...beamKeys, 'ambient', 'shafts', 'moonShafts', 'sunlight', 'sun', 'elevation', 'moon', 'moonX', 'moonY', 'moonPhase', 'moonSpeed',
  'moonLight', 'worldSunHeight', 'stars', ...designerKeys, 'freeze', 'riverEnabled', 'region', 'sideJets', 'wind', 'gravity', 'orreryEnabled'] as const
const changed = (a?: Settings, b?: Settings) => {
  if (!a || !b || a.orreryEnabled || b.orreryEnabled || a.riverEnabled || b.riverEnabled) return true
  return relevant.some(key => a[key] !== b[key])
}

export class Beamz extends SettingsPanel {
  static override properties = {
    rig: { attribute: false }, watchVideo: { attribute: false }, readTransit: { attribute: false },
    lamp: { state: true }, tab: { state: true },
    live: { attribute: false, hasChanged: changed }, running: { type: Boolean },
    readTime: { attribute: false }, readClock: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare rig?: CameraRig
  declare readTransit?: () => DesignTransit
  declare watchVideo?: VideoFeed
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
    if (field !== 'sheetBeam' && !field.endsWith('Kelvin') && !field.endsWith('Power'))
      this.tab = lamp ? 'Fixtures' : ambience.includes(field) ? 'Air & water' : 'Circuit'
    await this.updateComplete
    return revealSetting(this, field)
  }

  private selectLamp(event: CustomEvent<Lamp>) {
    this.lamp = event.detail
  }
  private preset(e: CustomEvent<string>) {
    const patch = beamPrograms.find(recipe => recipe.name === e.detail)?.patch
    // A strip for another circuit should put its actual handles in hand.
    const lamp = fixtures.find(id => patch?.[`${id}Power`])
    if (lamp) this.lamp = lamp
  }

  private strip(title: string, keys: readonly Parameter[], inactive = false) {
    const short = (key: Parameter) => key.endsWith('Ballast') ? 'Circuit mix' :
      key.endsWith('Cone') ? 'Half-angle' : undefined
    return html`<section aria-label=${title} ?data-idle=${inactive}>
      <h2>${title}</h2>${repeat(keys, k => k, k => this.slider(k, short(k)))}
    </section>`
  }
  private fixtures() {
    const key = (part: typeof lampParts[number]) => `${this.lamp}${part}` as const
    return html`<div class="strips fixtures">
      ${this.strip(names[this.lamp] + ' color', [key('Hue'), key('Color'), key('Tint')])}
      ${this.strip('Position', [key('X'), key('Z'), key('Y'), key('Radius')])}
      ${this.strip('Beam & aim', [key('Cone'), key('Azimuth'), key('Tilt'), key('Softness')])}
      ${this.strip('Strip light', [key('Bar'), key('BarRoll'), key('Housing'), key('Ballast')])}
    </div>`
  }
  private atmosphere() {
    const s = this.live ?? this.settings
    const dark = !(s.keyPower || s.fillPower || s.rimPower)
    return html`<div class="strips atmosphere">
      ${this.strip('Light in mist', mistKeys, dark)}
      ${this.strip('Waterfall transmission', waterKeys.slice(1), dark || !s.sheetBeam)}
      <small>${dark ? 'All three dimmers are down.' : !s.sheetBeam ? 'Transmission off' : 'Shared by all three lamps'}</small>
    </div>`
  }
  private circuit() {
    return html`<div class="strips">
      ${this.strip('Fluorescent circuits', fluorescentBank.fields)}
      ${this.strip('Outage & restart', fluorescentBank.groups[0].fields)}
      <section aria-label="Timing by row"><h2>Timing by row</h2>
        ${this.sliders('tubeSync', 'tubeDelay')}
        <preset-picker instant compact subject="Circuit" .bank=${extraBanks.beamz[0]}
          .settings=${this.settings} hint=${fluorescentBank.help}></preset-picker>
      </section>
    </div>`
  }
  protected override render() {
    const s = this.live ?? this.settings
    const id = this.lamp
    return html`<div class="console" style=${`--lamp:${lampColor(s, id)}`}>
      <header>
        <h1><svg viewBox="0 0 56 34" aria-hidden="true">
          <path stroke="#ffe796" d="M1 17H17L25 13 54 4"/>
          <path stroke="#ff9eac" d="M23 15l31-4"/>
          <path stroke="#be9bff" d="M22 16l32 4"/>
          <path stroke="#60e5ff" d="M22 17l32 12"/>
          <path stroke="white" stroke-width="1.7" d="M10 29L25 3l15 26Z"/>
        </svg>${appTitles.beamz}</h1>
        <preset-picker instant compact subject="Lighting" .bank=${appBanks.beamz} .settings=${this.settings}
          @recipe-applied=${this.preset}></preset-picker>
        <div class="selector" role="group" aria-label="Fixture">
          ${fixtures.map(lamp => html`<button type="button" style=${`--led:${lampColor(s, lamp)}`}
            aria-pressed=${lamp === id} aria-label=${`${names[lamp]} light`}
            aria-description=${s[`${lamp}Power`] ? `Power ${s[`${lamp}Power`].toFixed(1)}` : 'Power off'}
            @click=${() => { this.lamp = lamp }}>
            <i ?data-lit=${s[`${lamp}Power`] > 0}></i>${names[lamp]}</button>`)}
        </div>
      </header>
      <div class="workbench" @select-fixture=${this.selectLamp}>
        <beam-color .settings=${this.settings} .lamp=${id}></beam-color>
        <beam-stage .settings=${s} .base=${this.settings} .lamp=${id} .running=${this.running}
          .rig=${this.rig} .readTransit=${this.readTransit} .watchVideo=${this.watchVideo}
          .readTime=${this.readTime} .readClock=${this.readClock}></beam-stage>
        <light-placement .settings=${this.settings} .lamp=${id}></light-placement>
      </div>
      <div class="focus">
        ${keyed(id, html`
          ${this.slider(`${id}Power`, `${names[id]} dimmer`)}
          ${this.slider(`${id}Kelvin`, 'White temperature')}`)}
        ${this.slider('sheetBeam', 'Transmission · all lights')}
      </div>
      <studio-tabs label="Lighting controls" .tabs=${tabs} .selected=${this.tab}
        @change-view=${(e: CustomEvent<Tab>) => { this.tab = e.detail }}>
        ${this.tab === 'Fixtures' ? keyed(id, this.fixtures()) : this.tab === 'Air & water' ? this.atmosphere() : this.circuit()}
      </studio-tabs>
    </div>`
  }
}
customElements.define('beamz-studio', Beamz)
