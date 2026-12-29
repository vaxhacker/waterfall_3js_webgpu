import { html } from 'lit'
import { zoneLabels, zones, type Zone } from '@waterfallsim/studio/scene/zones'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/material-edit'
import shared from './styles/color-controls.css'
import styles from './styles/color-zones.css'

export class ColorZones extends SettingsPanel {
  static override properties = { zone: {}, base: { attribute: false } }
  static override styles = [...super.styles, shared, styles]
  declare zone: Zone
  declare base?: Settings
  constructor() {
    super()
    this.zone = 'Sheet'
  }
  protected override render() {
    return html`<material-edit full .zone=${this.zone} .settings=${this.settings} .base=${this.base}
      .editVisit=${this.editVisit} .pins=${this.pins}>
      <label class="pick">Material
        <select aria-label="Material" aria-description="Choose one surface to color. Selecting a material leaves the scene unchanged."
          @change=${(e: Event) => emit(this, 'select-zone', (e.currentTarget as HTMLSelectElement).value)}>
          ${zones.map(zone => html`<option value=${zone} .selected=${zone === this.zone}>${zoneLabels[zone]}</option>`)}
        </select>
      </label>
      <slot name="preview"></slot>
      <slot></slot>
    </material-edit>`
  }
}
customElements.define('color-zones', ColorZones)
