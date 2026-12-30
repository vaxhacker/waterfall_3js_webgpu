import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing, type PropertyValues } from 'lit'
import { fireDynamics } from '@waterfallsim/studio/scene/environment'
import { fireBend } from '@waterfallsim/studio/scene/fire'
import { controls, shelters, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { steamKeys } from '@waterfallsim/studio/scene/steam'
import { quenchEnergy } from '@waterfallsim/studio/scene/thermal'
import { campfireKeys, fireBase, fireGroups, fireTint } from '@waterfallsim/studio/ui/campfire-design'
import { campMark, fireIcon } from '@waterfallsim/studio/ui/campfire-print'
import { campScene } from '@waterfallsim/studio/ui/campfire-scene'
import '@waterfallsim/studio/ui/device-power'
import { emit, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import { PadControl } from '@waterfallsim/studio/ui/pad-control'
import '@waterfallsim/studio/ui/preset-picker'
import { travel } from '@waterfallsim/studio/ui/setting-step'
import styles from './styles/campfire.css'

const main = new Set<Parameter>(['flame', 'fireDraft', 'fuelLoad', 'flameRadius', 'warmth', 'firePower'])
const groups = [
  ['Shape', 'Choose a shelter and adjust how the flame splits, narrows and softens.', fireGroups.bed],
  ['Airflow', 'Set rising speed, twist, turbulence and flicker.', fireGroups.flow],
  ['Heat', 'Balance heat, density and glow across the coals, core and tip.', fireGroups.heat],
  ['Light', 'Adjust the light source and the Fire tint shared with Color studio.', [...fireGroups.light, ...fireTint]],
  ['Sparks', 'Set the flight of sparks and the shape of the smoke column.', [...fireGroups.sparks, ...fireGroups.smoke]],
  ['Steam', 'Set water cooling, wood drying and the steam released on contact.', ['steam', ...steamKeys]],
] as const satisfies readonly [string, string, readonly Parameter[]][]
const dragHint = 'Drag up to raise the flame or sideways to change the local draft. Arrow keys move one step, Shift moves ten. Use the Flame height and Local draft sliders for exact edits.'
const observed = [...campfireKeys, 'region', 'gravity', 'wind', 'airTemp', 'boilingPoint', 'temperature', 'freeze'] as const

/** The print can follow the wind while the pad keeps the two saved
 * coordinates from the start of the drag. */
class CampfirePad extends PadControl {
  static override properties = { settings: { attribute: false }, preview: { type: Boolean } }
  declare settings: Settings
  declare preview: boolean

  constructor() {
    super()
    this.addEventListener('pointerdown', e => { if (!this.preview) this.start(e) })
    this.addEventListener('pointermove', this.move)
    this.addEventListener('pointerup', this.stop)
    this.addEventListener('pointercancel', this.stop)
    this.addEventListener('keydown', inputDispatcher.focused(e => { if (!this.preview) this.key(e) }))
  }
  protected get padSettings() { return this.settings }
  protected override get padMode() { return this.preview }
  protected override get fineStep() { return 10 }
  protected nudge(dx: number, dy: number) {
    return dx ? { fireDraft: travel('fireDraft', this.settings.fireDraft, dx * controls.fireDraft[3]) }
      : { flame: travel('flame', this.settings.flame, dy * controls.flame[3]) }
  }
  protected project(event: PointerEvent) {
    const { width, height } = this.getBoundingClientRect()
    if (!width || !height) return () => undefined
    const { fireDraft, flame } = this.settings
    const across = (controls.fireDraft[2] - controls.fireDraft[1]) / (width * .64)
    const up = (controls.flame[2] - controls.flame[1]) / (height * .72)
    return (e: PointerEvent) => ({
      fireDraft: travel('fireDraft', fireDraft, (e.clientX - event.clientX) * across),
      flame: travel('flame', flame, (event.clientY - e.clientY) * up),
    })
  }
  protected override render() { return html`<slot></slot>` }
}
customElements.define('campfire-pad', CampfirePad)

export class CampfireStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false },
    doused: { type: Boolean },
    page: { state: true },
    preview: { type: Boolean },
  }
  declare live?: Settings
  declare doused?: boolean
  declare private page: number
  declare preview?: boolean

  constructor() {
    super()
    this.compactSliders = true
    this.page = -1
  }

  protected override shouldUpdate(changes: PropertyValues<this>) {
    if (changes.size === 1 && changes.has('live')) {
      const before = changes.get('live')
      const after = this.live
      if (this.preview || (before && after && !observed.some(key => before[key] !== after[key]))) return false
    }
    return super.shouldUpdate(changes)
  }

  private header() {
    const s = this.settings
    return html`<header>
      <h1 aria-label=${appTitles.campfire}>${campMark}</h1>
      <div class="recipes">
        <preset-picker subject=${appTitles.campfire} instant compact .bank=${appBanks.campfire}
          .settings=${s}></preset-picker>
        <button type="button" aria-label="Reset fire sliders" class="reset"
          aria-description="Restore the fire sliders. Keep power, tint, shelter and water settings."
          @click=${() => this.tune({ ...fireBase })}>${icon('reset', 17)}</button>
      </div>
      <div class="power">
        <device-power field="fire" label="Fire" accessible=${appTitles.campfire} .enabled=${s.fire}
          hint="Switch the campfire in the scene on or off. Keep its settings and leave FireSound unchanged."
          @power-change=${(e: CustomEvent<boolean>) => this.tune({ fire: e.detail })}></device-power>
        ${this.pin('fire', 'Campfire')}
      </div>
    </header>`
  }

  private readings(s: Settings) {
    const { fuel, enthalpy } = quenchEnergy(s)
    return html`<dl aria-label="Full burn estimates" data-tip="Estimates for a full burn with dry logs, including scene wind and local draft.">
      <div><dt>Updraft</dt><dd>${fireDynamics(s).speed.toFixed(2)} m/s</dd></div>
      <div><dt>Tip bend</dt><dd>${fireBend(s).toFixed(2)} m</dd></div>
      <div><dt>To quench</dt><dd>${(fuel / enthalpy).toFixed(2)} kg</dd></div>
    </dl>`
  }

  private tuning() {
    return html`<div class="axes">
      ${this.slider('flame')}${this.slider('fireDraft')}
    </div>
    <div class="dials">
      ${this.dial('flameRadius', 'Burn radius')}${this.dial('fuelLoad', 'Fuel load')}
      ${this.dial('warmth', 'Temperature')}${this.dial('firePower', 'Firelight')}
    </div>`
  }

  // Explorer can reveal a setting without changing the flame or its power.
  openSetting(field: string) {
    const page = groups.findIndex(([name, , keys]) => (field === 'shelter' && name === 'Shape')
      || keys.some(key => key === field && !main.has(key)))
    if (page >= 0) this.page = page
  }

  private banks() {
    return html`<div class="banks" role="group" aria-label="Fire controls">
      ${groups.map(([name, hint], i) => html`<button type="button" class="bank-key"
        aria-description=${hint} aria-pressed=${i === this.page} aria-controls=${name}
        @click=${() => { this.page = this.page === i ? -1 : i }}>${name}</button>`)}
      ${this.preview ? nothing : groups.map(([name, , keys], i) => html`<section class="bank"
        id=${name} aria-label=${name} ?hidden=${i !== this.page}>
        ${name === 'Shape' ? this.select('Fire setting', 'shelter', shelters, true) : nothing}
        ${this.sliders(...keys.filter(key => !main.has(key)))}
      </section>`)}
    </div>`
  }

  protected override render() {
    const s = this.settings
    const sample = this.preview ? s : this.live ?? s
    const out = !!(s.fire && this.doused)
    const status = !s.fire ? 'Preview' : out ? 'Doused' : 'Burning'
    return html`<article aria-label=${appTitles.campfire} ?inert=${this.preview}>
      ${this.guardControls([], () => this.header())}
      <campfire-pad class="print" role="group" tabindex="0" aria-label="Flame height and local draft"
        .settings=${this.writtenDials} .scene=${this.sliderVisit} ?preview=${this.preview}
        aria-description=${dragHint} data-tip=${dragHint}>
        <div role="img" aria-label=${`Campfire at dusk · ${status}`}>${campScene(sample, out)}</div>
        <span class="status" data-state=${status}>${status}</span>
        <span class="gesture">↕ Height &nbsp; ↔ Draft</span>
      </campfire-pad>
      ${this.guardControls([], () => this.tuning())}
      ${this.readings(sample)}
      <div class="actions">
        <button type="button" ?disabled=${!s.fire || out} aria-label="Douse fire"
          aria-description="Soak the logs, release steam and put the fire out until relit."
          @click=${() => emit(this, 'hearth-action', 'douse')}>${icon('droplet', 17)} Douse</button>
        <button type="button" ?disabled=${!s.fire} aria-description="Dry the logs and restore the full flame."
          @click=${() => emit(this, 'hearth-action', 'relight')}>${fireIcon} Relight</button>
      </div>
      ${this.guardControls([this.preview, this.page], () => this.banks())}
    </article>`
  }
}
customElements.define('campfire-studio', CampfireStudio)
