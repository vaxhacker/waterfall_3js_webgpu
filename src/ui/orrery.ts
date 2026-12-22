import { html, nothing, type PropertyValues, type TemplateResult } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { bearings, bodyFor, bodyStates, leadBody, orreryKeys, type Body } from './sky-bodies'
import { sunRecipes, suns } from '../sim/suns'
import { placementPrograms } from '../sim/skybox-programs'
import { planetarium, planetariumRecipes } from '../sim/planetarium'
import type { VideoFeed } from '../gpu/video-monitor'
import type { CameraRig } from '../sim/camera'
import { emit } from './events'
import type { Field } from './fields'
import { revealSetting } from './reveal'
import { alignMoon, matchCurrentSky } from '../sim/orrery'
import { orreryPrograms } from '../sim/orrery-programs'
import type { Parameter, Settings } from '../sim/settings'
import { skyAt, skyMoves, type Sky } from '../sim/sky-state'
import './orrery-clock'
import './orrery-dial'
import './orrery-discs'
import './orrery-horizon'
import { SkyPanel } from './sky-panel'
import './sky-table'
import './settings-details'
import './studio-tabs'
import './preset-picker'
import styles from './styles/orrery.css'

const views = [
  { id: 'orbit', label: 'Orbit', help: 'See the bodies from above and move one along its path.' },
  { id: 'observatory', label: 'Observatory', help: 'Look at the whole sky from the pool, including what the camera and the ground hide.' },
  { id: 'clock', label: 'Clock', help: 'Run, reverse, hold or wind celestial time and find the next event.' },
] as const
type View = typeof views[number]['id']
type Side = TemplateResult

/** Where each orbital control lives. Everything else belongs to a body. */
const observerKeys = ['orreryLatitude', 'orreryBearing', 'orreryHour', 'orreryTilt'] as const
const clockKeys: readonly Field[] = ['orreryRate', 'orreryDay', 'orrerySpin', 'orreryTide']
const clouds = ['limbPower', 'limbHue', 'limbWidth', 'limbSunset', 'cloudCover', 'cloudHue', 'cloudSpeed', 'cloudScale', 'zonalBands'] as const
const rings = ['rings', 'ringTilt', 'ringPitch', 'ringSpan', 'ringHue', 'ringShade'] as const
const storms = ['stormEye', 'stormLongitude', 'stormLatitude'] as const
const omitAir = ['aerialHaze', 'hazeHue', 'hazeAltitude', 'hazeClouds'] as const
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

const names: Readonly<Record<Body, string>> = { sun: 'Sun', moon: 'Moon', planet: 'Planet', B: 'Sun B', C: 'Sun C', lunar: 'Great moon' }

/** A distant star keeps its place in the sky unless it tracks the orbits. */
const tracking: Partial<Record<Body, Parameter>> = { B: 'sunBTrack', C: 'sunCTrack', lunar: 'orreryLunarTrack' }

/** Say what a change of motion did to the visible sky. */
function report(before: Sky, after: Sky) {
  const moves = skyMoves(before, after).map(({ id, degrees, size }) => degrees > .05
    ? `${names[id]} moved ${degrees < 10 ? degrees.toFixed(1) : degrees.toFixed(0)}°`
    : `${names[id]} is ${Math.abs(size).toFixed(1)}° ${size > 0 ? 'wider' : 'narrower'}`)
  const { orbit } = after
  if (!orbit) return `Back to the hand-placed sky. ${moves.length ? moves.join(', ') : 'Nothing moved'}.`
  // By hand the Sun shines whatever covers it. In orbit it can be eclipsed.
  const shade = orbit.daylight < .995 && after.bodies.sun.on ? ` The orbits now let ${(orbit.daylight * 100).toFixed(0)}% of the sunlight through.` : ''
  return `Orbits engaged. ${moves.length ? moves.join(', ') + '.' : 'Every body is where you left it.'}${shade}`
}
type Notice = { text: string, patch: Partial<Settings>, undo: Partial<Settings> }
const same = (a: unknown, b: unknown) => a === b || typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-5

export class OrreryStudio extends SkyPanel {
  static override properties = {
    ...super.properties, rig: { attribute: false }, watchVideo: { attribute: false },
    view: { state: true }, body: { state: true }, notice: { state: true },
  }
  static override styles = [...super.styles, styles]
  /** The scene camera, to mark its frame on the sky. */
  declare rig?: CameraRig | undefined
  /** The running scene, for the falls behind the glass. */
  declare watchVideo?: VideoFeed | undefined
  declare private view: View
  declare private body: Body
  declare private notice: Notice | undefined

  constructor() {
    super()
    this.view = 'orbit'
    this.body = 'sun'
  }
  private get orbit() { return this.settings.orreryEnabled }
  private get phases() { return !this.orbit || this.settings.orreryPhaseLock }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!this.hasUpdated) this.body = leadBody(this.settings)
    if (!changed.has('settings')) return
    // A later edit, preset or scene took over. Going back now would mix the two.
    const s = this.settings, made = Object.entries(this.notice?.patch ?? {}) as [keyof Settings, unknown][]
    if (made.some(([key, value]) => !same(s[key], value))) this.notice = undefined
  }
  /** Turn to the view and body that hold a control, without an edit. */
  private turnTo(field: Field) {
    if ((observerKeys as readonly Field[]).includes(field)) this.view = 'observatory'
    else if (clockKeys.includes(field)) this.view = 'clock'
    else if (field !== 'orreryEnabled') {
      if (this.view === 'clock') this.view = 'orbit'
      const body = bodyFor(field) ?? (['worldSunHeight', 'orreryPhaseLock', 'orreryShadow'].includes(field) ? 'moon'
        : field === 'orrerySeason' ? 'sun' : undefined)
      if (body) this.body = body
    }
  }
  async reveal(field: Field) {
    if (!orreryKeys.includes(field)) return false
    // In orbit a hand-set position has a stand-in. By hand, every orbital
    // dial waits behind the switch that engages the orbits.
    const waits = !this.orbit && field.startsWith('orrery')
    const target = waits ? 'orreryEnabled' : field
    for (const key of [target, this.orbit ? equivalents[field] : undefined, 'orreryEnabled'] as const) {
      if (!key) continue
      this.turnTo(key)
      await this.updateComplete
      if (await revealSetting(this, key)) return true
    }
    return false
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
      ${moon ? nothing : this.toggle('Solar orbit', 'orrerySolar', { text: true })}`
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
  private get placed() { return this.orbit ? 'Orbit' : 'Place' }
  private solar(): Side {
    const s = this.shown
    return html`
      ${this.panel('sun', this.placed, html`
        ${this.orbit ? html`${this.pair('orrerySun', 'orrerySeason', 'Sun radius', 'Season')}${this.knob('orreryYear', 'Year length')}` :
          html`${this.pair('sun', 'elevation', 'Sun bearing', 'Sun height')}${this.knob('sunRadius', 'Sun radius')}`}
        <button type="button" class="link" @click=${() => emit(this, 'open-instrument', 'suno')}>Sunlight and halo in SunO)))</button>
      `, s.sunlight ? '' : 'Light off')}
      ${this.panel('sizes', 'Sizes compared', html`
        <orrery-discs .settings=${s} .readTime=${this.readTime} .running=${this.running}></orrery-discs>
      `)}`
  }

  private align(elongation: number) {
    const s = this.shown
    const patch = alignMoon(s, this.seconds, elongation)
    const same = (key: keyof typeof patch) => Math.abs(s[key] - patch[key]) < 1e-10
    if (!s.orreryPhaseLock && same('orreryMoonMean') && same('orreryMoonNode')) return
    this.tune({ ...patch, orreryPhaseLock: false })
  }
  private alignButton(label: string, elongation: number, target: string) {
    const help = 'Set the Moon’s angle and ascending node to ' + target + '. Use orbital phases and keep the clock speed.'
    return html`<button type="button" aria-description=${help} data-tip=${help}
      ?disabled=${!this.shown.orreryMoonRadius} @click=${() => this.align(elongation)}>${label}</button>`
  }
  private moon(): Side {
    const s = this.shown
    return html`
      ${this.panel('moon', this.placed, html`
        ${this.place('moon')}
        ${this.orbit ? nothing : this.pair('moonPhase', 'worldSunHeight', 'Lunar phase', 'Sun latitude')}
      `, bodyStates(s).moon.visible ? '' : 'Radius off')}
      ${this.panel('moonlight', 'Face', html`
        ${this.control('moonType')}
        ${this.pair('moonLight', 'moonShafts', 'Moonlight', 'Moon beams')}
        ${this.rails(['craters', 'moonClearance'])}
        ${this.orbit ? html`
          <h3>Phase</h3>
          ${this.toggle('Manual phases', 'orreryPhaseLock', { text: true })}
          ${this.phases ? this.rails(['moonPhase', 'worldSunHeight']) : this.knob('orreryShadow', 'Host shadow')}
          <div class="align" role="group" aria-label="Move the Moon to a phase"><span>Move Moon to</span>
            ${this.alignButton('New', 0, 'the Sun for a possible eclipse')}
            ${this.alignButton('Half', 90, 'first quarter')}
            ${this.alignButton('Full', 180, 'opposition for a possible lunar eclipse')}
          </div>` : nothing}
      `, bodyStates(s).moon.visible ? '' : 'Moon hidden')}`
  }
  private planet(): Side {
    const s = this.shown
    return html`
      ${this.panel('planet', this.placed, html`
        ${this.place('planet')}
        ${this.orbit ? nothing : html`${this.knob('planetPhase', 'Planet phase')}${this.pair('rotation', 'worldFlattening', 'Rotation', 'Flattening')}`}
      `, bodyStates(s).planet.visible ? '' : 'Radius off')}
      ${this.panel('surface', 'Surface', html`
        ${this.control('planetType')}
        ${this.rails(['worldPower', 'planetLight', 'worldHue', 'worldTint', 'worldNight'])}
        ${this.orbit && this.phases ? this.knob('planetPhase', 'Planet phase') : nothing}
      `)}
      <div class="more">
        <settings-details heading="Globe">${this.orbit ? html`${this.knob('rotation', 'Globe rotation')}${this.knob('worldFlattening')}` : nothing}
          ${this.rails(['earthLongitude', 'earthTilt', 'earthClouds', 'earthLights'])}</settings-details>
        <settings-details heading="Atmosphere">${this.rails(clouds.slice(0, 4))}</settings-details>
        <settings-details heading="Clouds">${this.rails(clouds.slice(4))}</settings-details>
        <settings-details heading="Rings">${this.rails(rings)}</settings-details>
        <settings-details heading="Cyclone">${this.rails(storms)}</settings-details>
      </div>`
  }
  private companion(id: 'B' | 'C'): Side {
    const s = this.shown
    return html`
      ${this.panel(id, this.placed, html`
        ${this.pair(bearings[id], `sun${id}Alt`, 'Azimuth', 'Altitude')}
        ${this.knob(`sun${id}Size`, 'Radius')}
        ${this.orbit ? this.knob(`sun${id}Track`, 'Tracking') : nothing}
      `, s[`sun${id}Power`] ? '' : 'Light off')}
      ${this.panel('light', 'Light', html`
        ${this.pair(`sun${id}Power`, `sun${id}Spill`, 'Brightness', 'Sunlight')}
        ${this.knob(`sun${id}Halo`, 'Corona')}
        ${this.knob(`sun${id}Tint`, 'Saturation')}
        ${this.knob(`sun${id}Hue`, 'Hue')}
      `)}`
  }
  private lunar(): Side {
    const s = this.shown
    return html`
      ${this.panel('lunar', this.placed, html`
        ${this.pair('lunarAzimuth', 'lunarElevation', 'Azimuth', 'Altitude')}
        ${this.knob('lunarRadius', 'Radius')}
        ${this.orbit ? this.knob('orreryLunarTrack', 'Tracking') : nothing}
        ${this.pair('lunarPhase', 'lunarRoll', 'Phase', 'Rotation')}
        ${this.knob('lunarRelief')}
      `, s.lunarRadius ? '' : 'Radius off')}
      ${this.panel('glow', 'Moonlight', html`
        ${this.pair('lunarPower', 'lunarHalo', 'Radiance', 'Corona')}
        ${this.pair('lunarHue', 'lunarAsh', 'Hue', 'Earthshine')}
        ${this.knob('lunarCloud')}
        ${this.knob('lunarSpill', 'Light on falls')}
      `)}`
  }

  private controlsFor(body: Body): Side {
    switch (body) {
      case 'sun': return this.solar()
      case 'moon': return this.moon()
      case 'planet': return this.planet()
      case 'lunar': return this.lunar()
      default: return this.companion(body)
    }
  }
  private presets() {
    switch (this.body) {
      case 'sun': return this.orbit ? nothing : html`<preset-picker instant compact subject="Position"
        .settings=${this.settings} .recipes=${placementPrograms}
        hint="Set only the bearing, altitude and size of the main sun."></preset-picker>`
      case 'planet': return html`<preset-picker instant compact subject="Planetarium" .settings=${this.settings}
        .recipes=${this.orbit ? orbitalPlanets : planetariumRecipes} .preserve=${omitAir}
        .base=${planetarium.defaults}></preset-picker>`
      case 'B':
      case 'C': return html`<preset-picker instant compact subject="Suns" .settings=${this.settings}
        .recipes=${sunRecipes} .base=${suns.defaults}></preset-picker>`
      default: return nothing
    }
  }

  private engage(orbit: boolean) {
    if (orbit === this.orbit) return
    const s = this.settings, seconds = this.seconds
    const patch: Partial<Settings> = orbit ? matchCurrentSky(s, seconds) : { orreryEnabled: false }
    const undo = Object.fromEntries(Object.keys(patch).map(key => [key, s[key as keyof Settings]])) as Partial<Settings>
    this.notice = { patch, undo, text: report(skyAt(s, seconds), skyAt({ ...s, ...patch }, seconds)) }
    this.tune(patch)
  }
  private motionSwitch() {
    return html`<div class="motion" role="radiogroup" aria-label="Motion">
      ${[false, true].map(enabled => html`<label>
        <input type="radio" name="motion" data-setting="orreryEnabled"
          aria-label=${enabled ? 'In orbit' : 'Placed by hand'}
          aria-description=${enabled ? 'Engage the orbits from the positions you see now.' : 'Return every body to its hand-placed position.'}
          .checked=${enabled === this.orbit}
          @change=${() => this.engage(enabled)}>
        <span>${enabled ? 'In orbit' : 'By hand'}</span>
      </label>`)}
    </div>`
  }
  /** One line says who moves the sky. After a change of motion it says
   * what that did, with a way back. The line keeps its height. */
  private state() {
    const s = this.shown, { notice } = this
    const drifts = [s.moon && s.moonSpeed ? 'Moon' : '', s.planet && s.orbitSpeed ? 'planet' : ''].filter(Boolean).join(' and ')
    const [title, text] = !s.orreryEnabled ? ['Hand-placed', drifts ? `The ${drifts} drift${drifts.includes(' and ') ? '' : 's'} at a set speed.` : 'Every body stays where you put it.']
      : !s.orreryRate ? ['Held', 'The orbits are engaged and time is held.']
      : !this.running ? ['Waiting', 'The orbits run again when the waterfall does.']
      : [s.orreryRate > 0 ? 'Running' : 'Reversing', `Celestial time runs ${s.orreryRate > 0 ? 'forward' : 'backward'}.`]
    return html`<p class="state" ?data-orbit=${s.orreryEnabled} role="status"><b>${title}</b><span>${notice?.text ?? text}</span>
      ${notice ? html`<button type="button" class="link" @click=${() => {
        this.notice = undefined
        this.tune(notice.undo)
      }}>Undo</button>` : nothing}</p>`
  }
  private get pathShown() {
    const track = tracking[this.body]
    return this.orbit && (!track || !!this.shown[track])
  }
  private caption() {
    const s = this.shown
    if (this.view === 'observatory') return html`The picture is your camera’s view. The rest of the sky folds around it.
      ${this.pathShown ? 'Dotted: the path of the selected body over one turn of the sky.' : '0° is behind the falls.'}`
    if (this.view === 'clock') return this.orbit ? 'The blue hand crosses 24 hours in one model day. Drag the ring to wind time either way.' : 'The clock starts when the orbits are engaged.'
    if (!this.orbit) return 'The bodies around the falls from above, schematic. 0° is behind the falls. Distance has no meaning.'
    const tilt = this.body === 'moon' ? s.orreryMoonInclination : this.body === 'planet' ? s.orreryPlanetInclination : 0
    const slope = Math.min(tilt, 180 - tilt)
    return `Schematic, not to scale.${tilt ? ' ◆ ascending node ● nearest point.' : ' Seen from above.'}${
      slope > 20 ? ` Tilted ${slope.toFixed(0)}°, so aligned here is not aligned in the sky.` : ''}`
  }
  private stage() {
    const s = this.shown
    const camera = this.rig?.camera
    return html`<main @select-body=${(event: CustomEvent<Body>) => { this.body = event.detail }}>
      ${this.view === 'observatory'
        ? html`<orrery-horizon .settings=${s} .base=${this.settings} .selected=${this.body} .camera=${camera} .watchVideo=${this.watchVideo}
            .readTime=${this.readTime} .running=${this.running}></orrery-horizon>`
        : html`<orrery-dial .settings=${s} .base=${this.settings} .selected=${this.body} .clock=${this.view === 'clock'} .camera=${camera} .watchVideo=${this.watchVideo}
            .readTime=${this.readTime} .running=${this.running}></orrery-dial>`}
      <p class="caption">${this.caption()}</p>
      <sky-table .settings=${s} .selected=${this.body} .camera=${camera} .readTime=${this.readTime} .running=${this.running}></sky-table>
    </main>`
  }
  private side() {
    if (this.view === 'clock') return html`<orrery-clock .settings=${this.settings} .live=${this.live} .pins=${this.pins}
      .running=${this.running} .readTime=${this.readTime} @engage-orbits=${() => this.engage(true)}></orrery-clock>`
    return html`
      ${this.view === 'observatory' && this.orbit ? html`<section class="observer" aria-label="Observer"><h3>Where you stand</h3>
        <div class="four">${this.knob('orreryLatitude', 'Latitude', true)}${this.knob('orreryBearing', 'North', true)}
          ${this.knob('orreryHour', 'Meridian', true)}${this.knob('orreryTilt', 'Axial tilt', true)}</div></section>` : nothing}
      <div class="subject"><h2>${names[this.body]}</h2><div class="program">${this.presets()}</div></div>
      ${keyed(this.body, html`<div class="sections">${this.controlsFor(this.body)}</div>`)}`
  }

  protected override render() {
    return html`<div class="instrument">
      <header>
        <div class="title"><small>Astronomical clock</small><strong>Orrery</strong></div>
        ${this.motionSwitch()}
        <preset-picker instant compact subject="Orbit" .settings=${this.settings} .recipes=${orreryPrograms}></preset-picker>
        ${this.state()}
      </header>
      <studio-tabs label="Views" .tabs=${views} .selected=${this.view}
        @change-view=${(e: CustomEvent<View>) => { this.view = e.detail }}>
        <div class="work">${this.stage()}<div class="side">${this.side()}</div></div>
      </studio-tabs>
    </div>`
  }
}
customElements.define('orrery-studio', OrreryStudio)
