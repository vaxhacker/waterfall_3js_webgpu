import { html, nothing, type TemplateResult } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import { bearings, bodyFor, bodyStates, leadBody, orreryKeys, type Body } from './sky-bodies'
import { parhelionAzimuth, sunRecipes, suns } from '../sim/suns'
import { icePrograms, skyboxEntry, sunlightPrograms } from '../sim/skybox-programs'
import { planetarium, planetariumRecipes } from '../sim/planetarium'
import { revealSetting } from './reveal'
import { alignMoon, matchCurrentSky } from '../sim/orrery'
import { orreryPrograms } from '../sim/orrery-programs'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { SettingsPanel, type Field } from './fields'
import './orrery-compass'
import './studio-tabs'
import './preset-picker'
import styles from './styles/orrery.css'

const tabs = [
  { id: 'sun', label: 'Sun', help: 'Place the main sun, light the falls and shape shadows, shafts and ice halos.' },
  { id: 'moon', label: 'Moon', help: 'Position the moon, set its light and follow its phase.' },
  { id: 'planet', label: 'Planet', help: 'Set the planet’s position, rotation, surface and light.' },
  { id: 'weather', label: 'Clouds & rings', help: 'Model the planet’s atmosphere, storms and rings.' },
  { id: 'suns', label: 'Extra suns', help: 'Place and color the second and third suns.' },
  { id: 'lunar', label: 'Great moon', help: 'Place the independent large moon and light its surface.' },
] as const
type Page = typeof tabs[number]['id']
type Side = TemplateResult
type Layout = readonly [Side, Side]

const clock = [
  ['orreryDay', 'Day offset'], ['orreryRate', 'Clock rate'], ['orreryHour', 'Meridian'], ['orrerySpin', 'Spin'],
  ['orreryLatitude', 'Latitude'], ['orreryBearing', 'North'], ['orreryTilt', 'Axial tilt'], ['orrerySeason', 'Season'],
] as const
const clouds = ['limbPower', 'limbHue', 'limbWidth', 'limbSunset', 'cloudCover', 'cloudHue', 'cloudSpeed', 'cloudScale', 'zonalBands'] as const
const rings = ['rings', 'ringTilt', 'ringPitch', 'ringSpan', 'ringHue', 'ringShade'] as const
const storms = ['stormEye', 'stormLongitude', 'stormLatitude'] as const
const weather = new Set<Field>([...clouds, ...rings, ...storms])
const omitAir = ['aerialHaze', 'hazeHue', 'hazeAltitude', 'hazeClouds'] as const
const preservePosition = ['sun', 'elevation', 'sunRadius'] as const
const equivalents: Partial<Record<Field, Field>> = {
  planet: 'orreryPlanetRadius', moon: 'orreryMoonRadius', sunRadius: 'orrerySun', sun: 'orreryBearing',
  elevation: 'orreryHour', longitude: 'orreryPlanetNode', latitude: 'orreryPlanetMean', moonX: 'orreryMoonNode',
  moonY: 'orreryMoonMean', moonSpeed: 'orreryMoonPeriod', orbitSpeed: 'orreryPlanetPeriod',
  planetPhase: 'orreryPhaseLock', moonPhase: 'orreryPhaseLock', worldSunHeight: 'orreryPhaseLock', orreryShadow: 'orreryPhaseLock',
}

// A globe preset should actually resize the globe that is in use. Preserve
// the independent panorama and any stored manual positions during playback.
const orbitalPlanets = Object.entries(planetariumRecipes).map(([name, spec]) => {
  const { planet, ...surface } = spec
  return { name, patch: { ...surface, orreryPlanetRadius: planet } }
})

export class OrreryStudio extends SettingsPanel {
  static override properties = {
    running: { type: Boolean }, readTime: { attribute: false }, live: { attribute: false },
    page: { state: true }, star: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare running?: boolean
  declare readTime?: () => number
  declare live?: Settings
  declare private page: Page
  declare private star: 'B' | 'C'

  constructor() {
    super()
    this.page = 'sun'
    this.star = 'B'
    this.compactSliders = true
  }
  private get orbit() { return this.settings.orreryEnabled }
  private get phases() { return !this.orbit || this.settings.orreryPhaseLock }
  private get target(): Body {
    return this.page === 'weather' ? 'planet' : this.page === 'suns' ? this.star : this.page
  }

  private selectBody(id: Body) {
    if (id === 'B' || id === 'C') {
      this.page = 'suns'
      this.star = id
    } else this.page = id
  }
  protected override willUpdate() {
    if (!this.hasUpdated) this.selectBody(leadBody(this.settings))
  }
  async reveal(field: Field) {
    if (!orreryKeys.includes(field)) return false
    const body = bodyFor(field)
    if (weather.has(field)) this.page = 'weather'
    else if (field === 'worldSunHeight' || field === 'orreryPhaseLock' ||
      (!this.phases && equivalents[field] === 'orreryPhaseLock')) this.page = 'moon'
    else if (body) this.selectBody(body)
    await this.updateComplete
    if (await revealSetting(this, field)) return true
    return revealSetting(this, this.orbit ? equivalents[field] ?? 'orreryEnabled' : 'orreryEnabled')
  }

  private knob(key: Parameter, label: string = controls[key][0], rotary = false) {
    const s = this.live ?? this.settings
    const [name, , , , unit] = controls[key]
    const mapped = this.settings.routes[key] || s[key] !== this.settings[key]
    const value = Number(s[key].toFixed(5)) + unit
    const hint = skyboxEntry(key, s)?.hint
    return html`<div class=${rotary ? 'dial' : 'rail'} ?data-idle=${!!hint}>
      ${this.slider(key, label, undefined, rotary)}
      ${mapped ? html`<output aria-live="off" data-tip=${name + ' · live ' + value}>→ ${value}</output>` : nothing}
    </div>`
  }
  private rails(keys: readonly Parameter[]) {
    return repeat(keys, key => key, key => this.knob(key))
  }
  private pair(a: Parameter, b: Parameter, first: string, second: string) {
    return html`<div class="pair">${this.knob(a, first, true)}${this.knob(b, second, true)}</div>`
  }
  private place(body: 'moon' | 'planet') {
    const moon = body === 'moon'
    const title = moon ? 'Moon' : 'Planet'
    if (this.orbit) return html`
      ${this.pair(`orrery${title}Radius`, `orrery${title}Mean`, title + ' radius', title + ' angle')}
      ${this.knob(`orrery${title}Period`, 'Period')}
      ${this.knob(`orrery${title}Ecc`, 'Eccentricity')}
      ${this.knob(`orrery${title}Inclination`, 'Inclination')}
      ${this.knob(`orrery${title}Node`, 'Ascending node')}
      ${this.knob(`orrery${title}Peri`, 'Periapsis')}
      ${moon ? this.knob('orreryTide', 'Pool tide') : this.toggle('Solar orbit', 'orrerySolar', { text: true })}`
    return html`
      ${this.pair(bearings[body], moon ? 'moonY' : 'latitude', 'Azimuth', 'Altitude')}
      ${this.knob(body, title + ' radius')}
      ${this.knob(moon ? 'moonSpeed' : 'orbitSpeed', 'Drift')}`
  }
  private panel(id: string, title: string, contents: TemplateResult, reading = '') {
    return html`<section class=${id} data-body=${id} aria-label=${title}>
      <h3>${title}${reading ? html`<small>${reading}</small>` : nothing}</h3>
      ${contents}
    </section>`
  }

  private solar(): Layout {
    const s = this.live ?? this.settings
    const angle = s.sundogs && !this.orbit ? parhelionAzimuth(s.elevation, s.haloRadius) : undefined
    const reading = !s.sunlight && !(s.sunBPower * s.sunBSpill || s.sunCPower * s.sunCSpill) ? 'No sunlight' :
      !this.orbit && s.sundogs ? angle === undefined ? 'No refraction' : `±${angle.toFixed(1)}°` : ''
    return [
      this.panel('sun', 'Sunlight', html`
        ${this.control('sky')}
        ${this.orbit ? this.pair('orrerySun', 'orreryYear', 'Sun radius', 'Year length') :
          this.pair('sun', 'elevation', 'Sun bearing', 'Sun height')}
        ${this.orbit ? nothing : this.knob('sunRadius', 'Sun radius')}
        ${this.knob('sunlight', 'Sunlight')}
        ${this.knob('sunHalo', 'Solar halo')}
        ${this.knob('shafts', 'Sun beams')}
        ${this.rails(['ambient', 'starlight'])}
      `, s.sunlight ? '' : 'Light off'),
      this.panel('ice', 'Ice crystals', html`
        <preset-picker instant compact subject="Ice" .settings=${this.settings} .recipes=${icePrograms}
          hint="Set sundogs, halo rings and pillars around the suns."></preset-picker>
        ${this.rails(['sundogs', 'halo', 'outerArc', 'pillar', 'parhelion', 'haloRadius', 'haloWidth', 'dispersion'])}
        <h3>Shadows ${s.shadows ? nothing : html`<small>Shadows off</small>`}</h3>
        ${this.rails(['penumbra', 'shadowFloor'])}
      `, reading),
    ]
  }

  private align(elongation: number) {
    const s = this.live ?? this.settings
    const patch = alignMoon(s, this.readTime?.() ?? 0, elongation)
    const same = (key: keyof typeof patch) => Math.abs(s[key] - patch[key]) < 1e-10
    if (!s.orreryPhaseLock && same('orreryMoonMean') && same('orreryMoonNode')) return
    this.tune({ ...patch, orreryPhaseLock: false })
  }
  private alignButton(label: string, elongation: number, target: string) {
    const help = 'Set the Moon’s angle and ascending node to ' + target + '. Use orbital phases and keep the clock speed.'
    return html`<button type="button" aria-description=${help} data-tip=${help}
      ?disabled=${!(this.live ?? this.settings).orreryMoonRadius} @click=${() => this.align(elongation)}>${label}</button>`
  }
  private moon(): Layout {
    const s = this.live ?? this.settings
    return [
      this.panel('moon', 'Moon', html`
        ${this.control('moonType')}
        ${this.place('moon')}
        ${this.orbit ? nothing : this.pair('moonPhase', 'worldSunHeight', 'Lunar phase', 'Sun latitude')}
      `, bodyStates(s).moon.visible ? '' : 'Radius off'),
      this.panel('moonlight', 'Moonlight', html`
        ${this.pair('moonLight', 'moonShafts', 'Moonlight', 'Moon beams')}
        ${this.rails(['craters', 'moonClearance'])}
        ${this.orbit ? html`
          <h3>Phase</h3>
          ${this.toggle('Manual phases', 'orreryPhaseLock', { text: true })}
          ${this.phases ? this.rails(['moonPhase', 'worldSunHeight']) : this.knob('orreryShadow', 'Host shadow')}
          <div class="align">
            ${this.alignButton('New', 0, 'the Sun for a possible eclipse')}
            ${this.alignButton('Half', 90, 'first quarter')}
            ${this.alignButton('Full', 180, 'opposition for a possible lunar eclipse')}
          </div>` : nothing}
      `, bodyStates(s).moon.visible ? '' : 'Moon hidden'),
    ]
  }
  private planet(): Layout {
    const s = this.live ?? this.settings
    return [
      this.panel('planet', 'Planet', html`
        ${this.control('planetType')}
        ${this.place('planet')}
        ${this.phases ? this.knob('planetPhase', 'Planet phase') : nothing}
        ${this.orbit ? nothing : this.pair('rotation', 'worldFlattening', 'Rotation', 'Flattening')}
      `, bodyStates(s).planet.visible ? '' : 'Radius off'),
      this.panel('surface', 'Surface', html`
        ${this.rails(['worldPower', 'planetLight', 'worldHue', 'worldTint', 'worldNight'])}
        ${this.orbit ? html`${this.knob('rotation', 'Globe rotation')}${this.knob('worldFlattening')}` : nothing}
        <h3>Globe</h3>
        ${this.rails(['earthLongitude', 'earthTilt', 'earthClouds', 'earthLights'])}
      `),
    ]
  }
  private weather(): Layout {
    return [
      this.panel('clouds', 'Atmosphere', html`
        ${this.rails(clouds.slice(0, 4))}
        <h3>Clouds</h3>
        ${this.rails(clouds.slice(4))}
      `),
      this.panel('rings', 'Rings', html`
        ${this.rails(rings)}
        <h3>Cyclone</h3>
        ${this.rails(storms)}
      `),
    ]
  }
  private companion(id: 'B' | 'C') {
    const s = this.live ?? this.settings
    return this.panel(id, 'Sun ' + id, html`
      ${this.pair(bearings[id], `sun${id}Alt`, 'Azimuth', 'Altitude')}
      ${this.knob(`sun${id}Power`, 'Brightness')}
      ${this.knob(`sun${id}Size`, 'Radius')}
      ${this.knob(`sun${id}Halo`, 'Corona')}
      ${this.knob(`sun${id}Spill`, 'Sunlight')}
      ${this.knob(`sun${id}Tint`, 'Saturation')}
      ${this.knob(`sun${id}Hue`, 'Hue')}
      ${this.orbit ? this.knob(`sun${id}Track`, 'Tracking') : nothing}
    `, s[`sun${id}Power`] ? '' : 'Light off')
  }
  private lunar(): Layout {
    const s = this.live ?? this.settings
    return [
      this.panel('lunar', 'Great moon', html`
        ${this.pair('lunarAzimuth', 'lunarElevation', 'Azimuth', 'Altitude')}
        ${this.knob('lunarRadius', 'Radius')}
        ${this.orbit ? this.knob('orreryLunarTrack', 'Tracking') : nothing}
        ${this.pair('lunarPhase', 'lunarRoll', 'Phase', 'Rotation')}
        ${this.knob('lunarRelief')}
      `, s.lunarRadius ? '' : 'Radius off'),
      this.panel('glow', 'Moonlight', html`
        ${this.pair('lunarPower', 'lunarHalo', 'Radiance', 'Corona')}
        ${this.pair('lunarHue', 'lunarAsh', 'Hue', 'Earthshine')}
        ${this.knob('lunarCloud')}
        ${this.knob('lunarSpill', 'Light on falls')}
      `),
    ]
  }

  private layout(): Layout {
    switch (this.page) {
      case 'sun': return this.solar()
      case 'moon': return this.moon()
      case 'planet': return this.planet()
      case 'weather': return this.weather()
      case 'suns': return [this.companion('B'), this.companion('C')]
      case 'lunar': return this.lunar()
    }
  }
  private presets() {
    switch (this.page) {
      case 'sun': return html`<preset-picker instant compact subject="Sunlight" .settings=${this.settings}
        .preserve=${this.orbit ? preservePosition : undefined} .recipes=${sunlightPrograms}
        hint="Set lighting, sunlight and halo. In manual mode, position and resize the sun."></preset-picker>`
      case 'planet':
      case 'weather': return html`<preset-picker instant compact subject="Planetarium" .settings=${this.settings}
        .recipes=${this.orbit ? orbitalPlanets : planetariumRecipes} .preserve=${omitAir}
        .base=${planetarium.defaults}></preset-picker>`
      case 'suns': return html`<preset-picker instant compact subject="Suns" .settings=${this.settings}
        .recipes=${sunRecipes} .base=${suns.defaults}></preset-picker>`
      default: return nothing
    }
  }
  private changeMode(orbit: boolean) {
    if (orbit === this.orbit) return
    this.tune(orbit ? matchCurrentSky(this.settings, this.readTime?.() ?? 0) : { orreryEnabled: false })
  }
  private motionSwitch() {
    return html`<div class="motion" role="radiogroup" aria-label="Motion">
      ${[false, true].map(enabled => html`<label>
        <input type="radio" name="motion" data-setting="orreryEnabled"
          aria-label=${enabled ? 'Orbit' : 'Manual'}
          aria-description=${enabled ? 'Match current positions and advance the orbital clock.' : 'Restore hand-placed positions.'}
          .checked=${enabled === this.orbit}
          @change=${() => this.changeMode(enabled)}>
        <span>${enabled ? 'Orbit' : 'Manual'}</span>
      </label>`)}
    </div>`
  }

  protected override render() {
    const [left, right] = this.layout()
    const s = this.live ?? this.settings
    return html`<div class="instrument">
      <header>
        <div class="title"><small>Antikythera</small><strong>Orrery</strong></div>
        ${this.motionSwitch()}
        <preset-picker instant compact subject="Orbit" .settings=${this.settings} .recipes=${orreryPrograms}></preset-picker>
        ${this.presets()}
      </header>
      <studio-tabs label="Celestial controls" .tabs=${tabs} .selected=${this.page}
        @change-view=${(e: CustomEvent<Page>) => { this.page = e.detail }}>
        <div class="work">
          ${keyed(this.page, left)}
          <main>
            <orrery-compass .settings=${s} .base=${this.settings} .selected=${this.target}
              @select-body=${(event: CustomEvent<Body>) => this.selectBody(event.detail)}
              .readTime=${this.readTime} .running=${this.running}></orrery-compass>
          </main>
          ${keyed(this.page, right)}
        </div>
      </studio-tabs>
      ${this.orbit ? html`<footer aria-label="Time and observer">
        ${clock.map(([key, label]) => this.knob(key, label, true))}
      </footer>` : nothing}
    </div>`
  }
}
customElements.define('orrery-studio', OrreryStudio)
