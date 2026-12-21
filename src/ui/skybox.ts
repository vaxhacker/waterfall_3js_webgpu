import { html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { airPrograms, icePrograms, skyboxEntry, skyboxPrograms } from '../sim/skybox-programs'
import { codeRecipes, terminal } from '../sim/night-effects'
import { parhelionAzimuth } from '../sim/suns'
import type { SkyFeed } from '../gpu/sky-monitor'
import { InstrumentPanel } from './instrument-panel'
import { icon } from './icons'
import { matchesRecipe } from './preset-picker'
import { wordmark } from './skybox-art'
import './sky-screen'
import styles from './styles/skybox.css'

type Dial = readonly [Parameter, string]
type Edit = { before: Partial<Settings>; after: Partial<Settings> }
const preserveOrbits = ['sun', 'elevation', 'sunRadius', 'eclipse'] as const

const panorama: Dial[] = [['skyYaw', 'Rotation'], ['skyRise', 'Horizon'], ['skyDrift', 'Drift']]
const picture: Dial[] = [
  ['skyPower', 'Brightness'], ['skyContrast', 'Contrast'], ['skySaturation', 'Saturation'], ['skyBlur', 'Softness'],
]
const atmosphere: Dial[] = [
  ['aerialHaze', 'Haze'], ['hazeHue', 'Hue'], ['hazeAltitude', 'Height'], ['hazeClouds', 'Clouds'],
]
const galaxy: Dial[] = [
  ['stars', 'Stars'], ['galaxyGain', 'Milky Way'], ['galaxyTilt', 'Roll'], ['nebula', 'Nebula'], ['eclipse', 'Eclipse'],
]
const display: Dial[] = [
  ['codeGlow', 'Glow'], ['codeDensity', 'Density'], ['codeHue', 'Phosphor'],
  ['codeRows', 'Rows'], ['codeLayers', 'Layers'], ['codeDream', 'Spectrum'],
]
const motion: Dial[] = [
  ['codeSpeed', 'Fall speed'], ['codeRefresh', 'Refresh'], ['codeTrail', 'Trail'],
  ['codeSkew', 'Slant'], ['codeArc', 'Wave'], ['codePulse', 'Pulse'],
]
const ice: Dial[] = [
  ['sundogs', 'Sundogs'], ['halo', 'Ice halo'], ['outerArc', '46° ring'], ['pillar', 'Pillar'],
]
const crystals: Dial[] = [
  ['parhelion', 'Height'], ['haloRadius', 'Angle'], ['haloWidth', 'Width'], ['dispersion', 'Spectrum'],
]
const undoHint = 'Restore the settings from before your last sky adjustment or preset.'
const skyHint = 'Sets the backdrop, light, picture and haze immediately, including the active star field or terminal. Keeps orbits, extra suns, ice optics and mappings.'

type Section = { id: string; title: string; dials: Dial[]; reading?: string }
type Row = { id: string; title: string; sections: Section[] }

export class SkyboxStudio extends InstrumentPanel {
  static override properties = {
    watchSky: { attribute: false },
    live: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare watchSky?: SkyFeed
  declare live?: Settings
  private undo: Edit | undefined
  private gesture?: { prior: Edit | undefined; edit?: Edit; layout?: Settings }

  private start(event: PointerEvent) {
    const target = event.composedPath()[0]
    if (!(target instanceof HTMLInputElement) || target.type !== 'range' || !event.isPrimary) return
    this.gesture = { prior: this.undo, layout: this.settings }
  }
  private finish() {
    if (this.gesture?.edit) this.requestUpdate()
    delete this.gesture
  }
  // A two-axis drag can move one coordinate long before the other.
  // Remember each field's original value once and leave other edits alone.
  private remember(event: CustomEvent<Partial<Settings>>) {
    const patch = event.detail
    const prior = Object.fromEntries(
      (Object.keys(patch) as (keyof Settings)[]).map(key => [key, this.settings[key]]),
    )
    const previous = this.gesture?.edit
    const edit = {
      before: { ...prior, ...previous?.before },
      after: { ...previous?.after, ...patch },
    }
    if (this.gesture) this.gesture.edit = edit
    if (!matchesRecipe(edit.after, edit.before)) this.undo = edit
    else if (this.gesture) this.undo = this.gesture.prior
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('settings') && this.undo && !matchesRecipe(this.settings, this.undo.after)) {
      this.undo = undefined
      this.finish()
    }
  }
  private restore() {
    if (!this.undo) return
    const { before } = this.undo
    this.undo = undefined
    this.tune(before)
    this.requestUpdate()
  }

  // Mount the detail dials from the authored state so an LFO crossing zero
  // cannot interrupt a pointer drag or throw keyboard focus out of the rack.
  private rows(): Row[] {
    const s = this.gesture?.layout ?? this.settings
    const live = this.live ?? this.settings
    const active = (dials: Dial[]) => dials.filter(([key]) => {
      const entry = skyboxEntry(key, s)
      return !entry || entry.focus === key
    })
    const rows: Row[] = []
    const add = (id: string, title: string, ...sections: Section[]) => {
      const visible = sections.filter(section => section.dials.length || section.id === 'crystals')
      if (visible.length) rows.push({ id, title, sections: visible })
    }
    const pan = active(panorama)
    if (pan.length) rows.push({id:'source',title:pan.length ? 'Panorama & digital' : 'Digital sky',
      sections: pan.length ? [{id:'pan',title:pan.length===2 ? 'Cloud drift' : 'Panorama', dials:pan}] : []})
    const chart = active(galaxy)
    const grade = active(picture)
    if (chart.length === 1) grade.push(...chart)
    add('image', 'Picture & air',
      { id: 'image', title: 'Picture', dials: grade },
      { id: 'air', title: 'Atmosphere', dials: active(atmosphere) })
    if (chart.length > 1) add('stars', 'Stars & eclipses', { id: 'stars', title: s.backdrop, dials: chart })
    add('digital', 'Digital sky', { id: 'code', title: s.backdrop, dials: active(display) })
    add('movement', 'Glyph motion', { id: 'motion', title: 'Glyph motion', dials: active(motion) })
    const angle = !live.orreryEnabled && live.sundogs ? parhelionAzimuth(live.elevation, live.haloRadius) : undefined
    const reading = !live.orreryEnabled && live.sundogs ?
      (angle === undefined ? 'No refraction' : `±${angle.toFixed(1)}°`) : ''
    const scattering = active(ice)
    if (scattering.length) add('ice', 'Sundogs & halos',
      { id: 'ice', title: 'Sundogs & halos', dials: scattering, reading },
      { id: 'crystals', title: 'Ice crystals', dials: active(crystals) })
    return rows
  }

  private knob([key, label]: Dial) {
    const live = this.live ?? this.settings
    const [name, , , step, unit] = controls[key]
    const mapped = !!this.settings.routes[key] || this.settings[key] !== live[key]
    const precision = String(step).split('.')[1]?.length ?? 0
    const display = Number(live[key].toFixed(precision)) + unit
    const paused = !this.running && live[key] !== 0 && ['skyDrift', 'codeRefresh', 'codeSpeed'].includes(key)
    const blocked = skyboxEntry(key, live)?.hint
    const hue = key.endsWith('Hue') ? `--ring:hsl(${live[key]} 100% 75%)` : nothing
    return html`<div class="dial" style=${hue} ?data-muted=${!!blocked}>
      ${this.dial(key, label)}
      <output aria-live="off" data-tip=${blocked ?? (mapped ? `${name} · live ${display}` : nothing)}>
        ${mapped ? `→ ${display}` : blocked ? 'Off' : paused ? 'Paused' : nothing}
      </output>
    </div>`
  }
  private section(group: Section) {
    const air = group.id === 'air'
    const ice = group.id === 'crystals'
    const count = group.dials.length
    return html`<section class=${group.id} aria-label=${group.title} style=${`--count:${count}`}
      ?data-standby=${(air && count === 1) || (ice && !count)}>
      <h3>${group.title}${group.reading ? html`<span>${group.reading}</span>` : nothing}</h3>
      ${air ? html`<preset-picker instant compact subject="Haze" .settings=${this.settings} .recipes=${airPrograms}
        hint="Set the amount, color, height and cloud cover of the horizon haze."></preset-picker>` : nothing}
      ${ice ? html`<preset-picker instant compact subject="Ice" .settings=${this.settings} .recipes=${icePrograms}
        hint="Set sundogs, halo rings and pillar for all suns."></preset-picker>` : nothing}
      <div class="knobs">
        ${repeat(group.dials, ([key]) => key, dial => this.knob(dial))}
      </div>
    </section>`
  }
  private programs() {
    return html`<div class="presets">
      <preset-picker instant compact subject="Digital sky" .settings=${this.settings} .recipes=${codeRecipes}
        .base=${terminal.defaults} hint="Choose a digital backdrop and set the terminal controls."></preset-picker>
    </div>`
  }
  protected override render() {
    const s = this.live ?? this.settings
    const rows = this.rows()
    return html`<div class="console" @pointerdown=${this.start} @pointerup=${this.finish}
      @pointercancel=${this.finish} @lostpointercapture=${this.finish} @tune=${this.remember}>
      <header>
        <div class="badge">${wordmark}</div>
        <preset-picker instant compact subject="Sky" .settings=${this.settings} .hint=${skyHint}
          .preserve=${s.orreryEnabled ? preserveOrbits : undefined} .recipes=${skyboxPrograms}></preset-picker>
        <div class="selectors">${this.control('backdrop')}${this.control('sky')}</div>
        <button class="undo" type="button" data-tip=${undoHint} aria-description=${undoHint}
          aria-label="Undo sky edit" ?disabled=${!this.undo} @click=${this.restore}>
          ${icon('reset', 17)} Undo
        </button>
      </header>
      <sky-screen .settings=${this.settings} .live=${s} .watchSky=${this.watchSky} .running=${this.running}>
      </sky-screen>
      <div class="rack">
        ${repeat(rows, row => row.id, row => html`<div class="row" id=${row.id}>
          ${repeat(row.sections, section => section.id, section => this.section(section))}

        </div>`)}
        ${this.programs()}
      </div>
    </div>`
  }
}
customElements.define('skybox-studio', SkyboxStudio)
