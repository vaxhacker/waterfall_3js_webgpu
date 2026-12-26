import { html, nothing } from 'lit'
import { crayonEdit, crayonHex, firstStroke, localColorKeys } from '../../../simulation/picture/color/material-edits'
import { gradeDefaults, zoneLabels, type Zone } from '../../../simulation/picture/zones'
import type { Settings } from '../../../simulation/settings/settings'
import { SettingsPanel } from '../../settings/fields'
import type { ColorPoint } from './color-plane'
import { icon } from '../../controls/icons'
import './color-plane'
import '../../settings/settings-details'
import './color-swatches'
import styles from './material-edit.css'

/** Probe restores its pinned reading. The studio resets this material to
 * neutral. Neither path owns scene-wide grading or another material. */
export class MaterialEdit extends SettingsPanel {
  static override properties = {
    zone: {}, base: { attribute: false }, original: { attribute: false }, endpoint: {},
    coverage: { type: Number }, full: { type: Boolean },
  }
  static override styles = [...super.styles, styles]
  declare zone: Zone
  declare original?: Settings
  declare base?: Settings
  declare endpoint?: string
  declare coverage?: number
  declare full?: boolean
  protected override get directEdits() { return !this.full }
  constructor() {
    super()
    this.compactSliders = true
  }

  private paint(color: ColorPoint | string) {
    const patch = crayonEdit(this.base ?? this.settings, this.zone, color)
    if (patch) this.tune(patch)
  }
  protected override render() {
    const { zone: z, settings: s, original } = this
    if (!s || !z) return nothing
    const name = zoneLabels[z]
    const keys = localColorKeys(z)
    const [brightness, saturation, shift, pressure, h, sat, l] = keys
    const authored = this.base ?? s
    const saved = original ?? gradeDefaults
    const modified = keys.some(k => authored[k] !== saved[k])
    const reset = original ? 'Restore' : 'Reset'
    const description = original ? 'Restore the material as it was when you picked this point.'
      : 'Clear color, brightness, saturation and hue on ' + name + ' only.'
    const hex = crayonHex(s, z)
    return html`
    <header>
      ${this.full ? html`<slot></slot>` : html`<strong>${name}<span> · ${this.endpoint ? 'Scene '+this.endpoint : 'entire scene'}${this.coverage !== undefined && this.coverage < .95 ? ' · '+Math.round(100*this.coverage)+'% here' : ''}</span></strong>`}
      <button type="button" ?disabled=${!modified} aria-label=${reset + ' ' + name + ' adjustments'}
        aria-description=${description} data-tip=${description}
        @click=${() => this.tune(Object.fromEntries(keys.map(k => [k, saved[k]])))}>
        ${icon('reset', 14)} ${reset}
      </button>
    </header>
    ${this.full ? html`<color-swatches .subject=${name} .color=${s[pressure] ? hex : ''}
      @choose-color=${(e: CustomEvent<string>) => this.paint(e.detail)}></color-swatches>` : nothing}
    <div class=${this.full ? 'paint' : 'compact'}>
      <div class="dials">
        ${this.full ? this.slider(pressure, 'Color strength') : html`<div class="quick">
          <input type="color" aria-label=${name + ' swatch'} .value=${hex}
            @input=${(e: Event) => this.paint((e.currentTarget as HTMLInputElement).value)}>
          ${this.slider(pressure, 'Color strength')}
        </div>`}
        ${this.slider(brightness, 'Brightness')}
        ${this.slider(saturation, 'Saturation')}
        ${this.slider(shift, 'Hue shift')}
      </div>
      ${this.full ? html`<color-plane .subject=${name} .hue=${s[h]} .saturation=${s[sat]} .lightness=${s[l]}
        @edit-color=${(e: CustomEvent<ColorPoint>) => this.paint(e.detail)}></color-plane>` : nothing}
    </div>
    ${this.full ? html`<settings-details heading="Color channels">
      <div class="channels" @tune=${(e: CustomEvent<Partial<Settings>>) => {
        e.stopPropagation()
        this.tune({ ...e.detail, ...firstStroke(authored, z) })
      }}>
        ${this.slider(h, 'Color hue')}${this.slider(sat, 'Color saturation')}${this.slider(l, 'Color lightness')}
      </div>
    </settings-details>` : nothing}`
  }
}
customElements.define('material-edit', MaterialEdit)
