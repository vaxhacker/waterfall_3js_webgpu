import { html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { controls, type Parameter, type Settings } from '../../../simulation/settings/settings'
import { airPrograms, skyboxEntry, skyboxPrograms } from '../../../simulation/sky/skybox/skybox-programs'
import { codeRecipes, terminal } from '../../../simulation/sky/night-effects'
import type { SkyFeed } from '../../../renderer/sky/skybox/sky-monitor'
import { InstrumentPanel } from '../../instruments/instrument-panel'
import { icon } from '../../controls/icons'
import { matchesRecipe } from '../../settings/preset-picker'
import { wordmark } from './skybox-art'
import './sky-screen'
import styles from './skybox.css'

type Dial = readonly [Parameter, string]
type Edit = { before: Partial<Settings>; after: Partial<Settings> }
const preserveTransit = ['eclipse'] as const

const panorama: Dial[] = [['skyYaw', 'Rotation'], ['skyRise', 'Horizon'], ['skyDrift', 'Drift']]
const picture: Dial[] = [
  ['skyPower', 'Brightness'], ['skyContrast', 'Contrast'], ['skySaturation', 'Saturation'], ['skyBlur', 'Softness'],
]
const haze: Dial = ['aerialHaze', 'Haze']
const atmosphere: Dial[] = [
  ['hazeHue', 'Hue'], ['hazeAltitude', 'Height'], ['hazeClouds', 'Clouds'],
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
const undoHint = 'Restore the settings from before your last sky adjustment or preset.'
const skyHint = 'Set the background picture, haze and any star field or digital pattern. Lighting and orbits stay unchanged.'

type Section = { id: string; title: string; dials: Dial[] }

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
  private sections() {
    const s = this.gesture?.layout ?? this.settings
    const active = (dials: Dial[]) => dials.filter(([key]) => skyboxEntry(key, s)?.focus === key)
    const pan = active(panorama)
    const stars = active(galaxy)
    const primary: Section[] = [
      { id: 'pan', title: pan.length ? 'Horizon' : 'Air', dials: [...pan, haze] },
      { id: 'image', title: 'Picture', dials: [...active(picture), ...(stars.length === 1 ? stars : [])] },
    ]
    const detail: Section[] = [
      { id: 'clouds', title: 'Horizon haze', dials: active(atmosphere) },
      { id: 'stars', title: 'Star field', dials: stars.length === 1 ? [] : stars },
      { id: 'digital', title: s.backdrop, dials: active(display) },
      { id: 'motion', title: 'Glyph motion', dials: active(motion) },
    ]
    return { primary, detail }
  }

  private knob([key, label]: Dial, rotary: boolean) {
    const live = this.live ?? this.settings
    const [name, , , step, unit] = controls[key]
    const mapped = !!this.settings.routes[key] || this.settings[key] !== live[key]
    const precision = String(step).split('.')[1]?.length ?? 0
    const display = Number(live[key].toFixed(precision)) + unit
    const paused = !this.running && live[key] !== 0 && ['skyDrift', 'codeRefresh', 'codeSpeed'].includes(key)
    const blocked = skyboxEntry(key, live)?.hint
    const hue = key.endsWith('Hue') ? `--ring:hsl(${live[key]} 100% 75%)` : nothing
    return html`<div class=${rotary ? 'dial' : 'rail'} style=${hue} ?data-muted=${!!blocked}>
      ${this.slider(key, label, undefined, rotary)}
      <output aria-live="off" data-tip=${blocked ?? (mapped ? `${name} · live ${display}` : nothing)}>
        ${mapped ? `→ ${display}` : blocked ? 'Off' : paused ? 'Paused' : nothing}
      </output>
    </div>`
  }
  private section(group: Section, rotary: boolean) {
    const count = group.dials.length
    if (!count) return nothing
    return html`<section id=${group.id} class=${group.id} aria-label=${group.title} style=${`--count:${count}`}>
      <h3>${group.title}</h3>
      <div class="knobs">
        ${repeat(group.dials, ([key]) => key, dial => this.knob(dial, rotary))}
      </div>
    </section>`
  }
  protected override render() {
    const s = this.live ?? this.settings
    const { primary, detail } = this.sections()
    return html`<div class="console" @pointerdown=${this.start} @pointerup=${this.finish}
      @pointercancel=${this.finish} @lostpointercapture=${this.finish} @tune=${this.remember}>
      <header>
        <div class="badge">${wordmark}</div>
        <preset-picker instant compact subject="Sky" .settings=${this.settings} .hint=${skyHint}
          .preserve=${s.orreryEnabled ? preserveTransit : undefined} .recipes=${skyboxPrograms}></preset-picker>
        ${this.control('backdrop')}
        <preset-picker instant compact subject="Haze" .settings=${this.settings} .recipes=${airPrograms}
          hint="Set the amount, color, height and cloud cover of the horizon haze."></preset-picker>
        <preset-picker instant compact subject="Digital sky" .settings=${this.settings} .recipes=${codeRecipes}
          .base=${terminal.defaults} hint="Choose a digital backdrop and set its glyphs and motion."></preset-picker>
        <button class="undo" type="button" data-tip=${undoHint} aria-description=${undoHint}
          aria-label="Undo sky edit" ?disabled=${!this.undo} @click=${this.restore}>
          ${icon('reset', 17)} Undo
        </button>
      </header>
      <sky-screen .settings=${this.settings} .live=${s} .watchSky=${this.watchSky} .running=${this.running}>
      </sky-screen>
      <div class="rack">
        <div class="row">${primary.map(group => this.section(group, true))}</div>
        <div class="details">${detail.map(group => this.section(group, false))}</div>
      </div>
    </div>`
  }
}
customElements.define('skybox-studio', SkyboxStudio)
