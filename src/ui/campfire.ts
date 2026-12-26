import { Detent } from '../placement/feel'
import { html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { fireDynamics } from '../sim/environment'
import { fireBend, fireRecipes } from '../sim/fire'
import { controls, shelters, type Parameter, type Settings } from '../sim/settings'
import { steamKeys } from '../sim/steam'
import { quenchEnergy } from '../sim/thermal'
import { campfireKeys, fireBase, fireGroups, fireTint } from './campfire-design'
import { campMark, fireIcon } from './campfire-print'
import { campScene } from './campfire-scene'
import './device-power'
import { emit, SettingsPanel } from './fields'
import { icon } from './icons'
import './preset-picker'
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
const dragHint = 'Drag up to raise the flame or sideways to change the local draft. Use the Flame height and Local draft sliders for keyboard or exact edits.'
const observed = [...campfireKeys, 'region', 'gravity', 'wind', 'airTemp', 'boilingPoint', 'temperature', 'freeze'] as const

function adjust(key: 'fireDraft' | 'flame', start: number, travel: number) {
  const [, min, max, step] = controls[key]
  const delta = travel * (max - min)
  if (Math.abs(delta) < step / 2) return start
  const ticks = Math.round((start - min + delta) / step)
  return Math.max(min, Math.min(max, Number((min + ticks * step).toFixed(2))))
}

export class CampfireStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false },
    doused: { type: Boolean },
    preview: { type: Boolean },
  }
  declare live?: Settings
  declare doused?: boolean
  declare preview?: boolean

  constructor() {
    super()
    this.compactSliders = true
  }

  protected override shouldUpdate(changes: PropertyValues<this>) {
    if (changes.size === 1 && changes.has('live')) {
      const before = changes.get('live')
      const after = this.live
      if (this.preview || (before && after && !observed.some(key => before[key] !== after[key]))) return false
    }
    return super.shouldUpdate(changes)
  }

  private capture?: AbortController

  override disconnectedCallback() {
    this.capture?.abort()
    super.disconnectedCallback()
  }

  // Drag relative to the authored values. A gust or modulation may bend
  // the drawing during the same gesture without pulling either control.
  private drag(event: PointerEvent) {
    if (this.preview || event.button !== 0 || !event.isPrimary) return
    const field = event.currentTarget as HTMLElement
    const { width, height } = field.getBoundingClientRect()
    const { fireDraft, flame } = this.settings
    const center = new Detent()
    const move = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return
      const draft = adjust('fireDraft', fireDraft, (e.clientX - event.clientX) / (width * .64))
      const x = draft === fireDraft ? draft : Number(center.track(draft, 3, .12, e.shiftKey).toFixed(2))
      field.toggleAttribute('data-caught', center.caught && draft !== fireDraft)
      const y = adjust('flame', flame, (event.clientY - e.clientY) / (height * .72))
      const patch: Partial<Settings> = {}
      if (x !== this.settings.fireDraft) patch.fireDraft = x
      if (y !== this.settings.flame) patch.flame = y
      if (patch.flame !== undefined || patch.fireDraft !== undefined) this.tune(patch)
    }
    field.setPointerCapture(event.pointerId)
    this.capture?.abort()
    const capture = new AbortController()
    this.capture = capture
    capture.signal.addEventListener('abort', () => field.removeAttribute('data-caught'))
    field.addEventListener('pointermove', move, { signal: capture.signal })
    field.addEventListener('lostpointercapture', () => capture.abort(), { signal: capture.signal })
  }

  private header() {
    const s = this.settings
    return html`<header>
      <h1 aria-label="Campfire">${campMark}</h1>
      <div class="recipes">
        <preset-picker subject="Campfire" instant compact .recipes=${fireRecipes} .base=${fireBase}
          .settings=${s}></preset-picker>
        <button type="button" aria-label="Reset fire sliders" class="reset"
          aria-description="Restore the fire sliders. Keep power, tint, shelter and water settings."
          @click=${() => this.tune({ ...fireBase })}>${icon('reset', 17)}</button>
      </div>
      <div class="power">
        <device-power field="fire" label="Fire" accessible="Campfire" .enabled=${s.fire}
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

  // An Apps thumbnail only needs the six closed headings.
  private banks() {
    return html`<div class="banks">
      ${groups.map(([name, hint, keys]) => html`<details name="campfire">
        <summary aria-description=${hint}>${name}${icon('down', 14)}</summary>
        ${this.preview ? nothing : html`<div class="bank">
          ${name === 'Shape' ? this.select('Fire setting', 'shelter', shelters, true) : nothing}
          ${this.sliders(...keys.filter(key => !main.has(key)))}
        </div>`}
      </details>`)}
    </div>`
  }

  protected override render() {
    const s = this.settings
    const sample = this.preview ? s : this.live ?? s
    const out = !!(s.fire && this.doused)
    const status = !s.fire ? 'Preview' : out ? 'Doused' : 'Burning'
    return html`<article aria-label="Campfire" ?inert=${this.preview}>
      ${guard([s, this.pins], () => this.header())}
      <div class="print" role="img" aria-label=${`Campfire at dusk · ${status}`}
        aria-description=${dragHint} data-tip=${dragHint}
        @pointerdown=${this.drag}>
        ${campScene(sample, out)}
        <span class="status" data-state=${status}>${status}</span>
        <span class="gesture">↕ Height &nbsp; ↔ Draft</span>
      </div>
      ${guard([s, this.pins], () => this.tuning())}
      ${this.readings(sample)}
      <div class="actions">
        <button type="button" ?disabled=${!s.fire || out} aria-label="Douse fire"
          aria-description="Soak the logs, release steam and put the fire out until relit."
          @click=${() => emit(this, 'hearth-action', 'douse')}>${icon('droplet', 17)} Douse</button>
        <button type="button" ?disabled=${!s.fire} aria-description="Dry the logs and restore the full flame."
          @click=${() => emit(this, 'hearth-action', 'relight')}>${fireIcon} Relight</button>
      </div>
      ${guard([s, this.pins, this.preview], () => this.banks())}
    </article>`
  }
}
customElements.define('campfire-studio', CampfireStudio)
