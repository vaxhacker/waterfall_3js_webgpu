import { html, LitElement } from 'lit'
import {
  activeMaterial, calderaFireKeys, calderaKeys, calderaPrograms, galliumKeys, galliumPrograms,
  materialDials, materialEdit, materialInDose, materials, switchMaterial, type MaterialKind,
} from '../../../simulation/water/liquids/material-studio'
import { shareOf } from '../../../simulation/water/liquids/liquid-mix'
import type { Settings } from '../../../simulation/settings/settings'
import { emit, SettingsPanel } from '../../settings/fields'
import '../../settings/preset-picker'
import styles from './material-channel.css'

const program = { gallium: galliumPrograms, caldera: calderaPrograms }
const names = { gallium: 'Gallium', caldera: 'Caldera' }
const keys = { gallium: new Set<string>([...galliumKeys, 'metalTension']), caldera: new Set<string>([...calderaKeys, ...calderaFireKeys, 'magmaViscosity']) }
const observed = [
  'ior', 'dropMin', 'metalTension', 'magmaViscosity',
  ...galliumKeys, ...calderaKeys, ...calderaFireKeys, 'liquid', 'liquidB', 'liquidC', 'liquidD', 'liquidMix', 'mixDoseC', 'mixDoseD', 'mixBias',
] as const

function changed(current?: Settings, previous?: Settings) {
  return current !== previous && (!current || !previous || observed.some(key => current[key] !== previous[key]))
}

class MaterialChannel extends LitElement {
  static override properties = {
    kind: { attribute: false },
    settings: { attribute: false },
  }
  static override styles = styles
  declare kind: MaterialKind
  declare settings: Settings

  protected override render() {
    const { kind, settings } = this
    const liquid = materials[kind]
    const amount = shareOf(settings, liquid)
    const active = amount > 0
    const label = active ? 'Replace ' + liquid.toLowerCase() + ' with water in the mix.' :
      'Use ' + liquid.toLowerCase() + ' as the base liquid. Keep the other doses.'
    return html`<div>
      <preset-picker instant compact .subject=${names[kind]} .recipes=${program[kind]}
        .settings=${active ? materialDials(kind, settings, settings) : undefined}></preset-picker>
      <button type="button" role="switch" aria-checked=${active} aria-label=${liquid}
        aria-description=${label} data-tip=${label}
        @click=${() => emit(this, 'tune', switchMaterial(kind, settings, !active))}>
        <i></i>${active ? Math.max(.1, Math.round(amount * 1000) / 10) + '%' : 'Off'}
      </button>
    </div>`
  }
}
customElements.define('material-channel', MaterialChannel)

/** Header, controls and direct manipulation share a single liquid change.
 * Opening Apps or hovering a program leaves both the recipe and transport alone. */
export abstract class MaterialStudio extends SettingsPanel {
  static override properties = {
    live: { attribute: false, hasChanged: changed }, running: { type: Boolean }, readTime: { attribute: false }, preview: { type: Boolean },
  }
  protected abstract readonly kind: MaterialKind
  declare live?: Settings
  declare running?: boolean
  declare readTime?: () => number
  declare preview?: boolean

  constructor() {
    super()
    this.compactSliders = true
    this.addEventListener('tune', this.activate)
  }

  private activate = (event: Event) => {
    if (this.preview) {
      event.stopImmediatePropagation()
      return
    }
    const patch = (event as CustomEvent<Partial<Settings>>).detail
    if (patch.liquid || patch.liquidB || !Object.keys(patch).some(key => keys[this.kind].has(key))) return
    const primaryDial = this.kind === 'caldera' ? patch.viscosity : patch.tension
    if (this.engaged && !(this.inDose && primaryDial !== undefined)) return
    event.stopImmediatePropagation()
    this.tune(materialEdit(this.kind, this.settings, patch))
  }

  protected get inDose() {
    return materialInDose(this.kind, this.settings)
  }

  protected get engaged() {
    return activeMaterial(this.kind, this.settings)
  }

  private previous?: Settings
  private dials?: Settings

  protected override get dialValues(): Settings {
    const s = this.settings
    if (this.previous !== s || !this.dials) {
      this.previous = s
      this.dials = materialDials(this.kind, s, s)
    }
    return this.dials
  }

  protected get material(): Settings {
    return this.live ? materialDials(this.kind, this.settings, this.live) : this.dialValues
  }

  protected materialHeader() {
    return html`<material-channel .kind=${this.kind} .settings=${this.settings}></material-channel>`
  }
}
