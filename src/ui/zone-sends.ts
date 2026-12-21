import { html, nothing, type PropertyValues } from 'lit'
import { opticalKeys, relevantZones, sendKey, spatialActive, zoneNames, type Coverage, type ZoneEffect } from '../sim/zone-effects'
import { zoneLabels } from '../sim/zones'
import { emit, SettingsPanel } from './fields'
import controls from './styles/color-controls.css'
import styles from './styles/zone-sends.css'

/** An effect owns its boundaries. Changes never select another effect,
 * navigate to a global editor or turn on a second scene. */
export class ZoneSends extends SettingsPanel {
  static override styles = [...super.styles, controls, styles]
  static override properties = { effect: {}, mode: {} }
  declare effect: ZoneEffect
  declare mode?: Coverage

  constructor() {
    super()
    this.effect = 'reveal'
    this.compactSliders = true
  }
  protected override updated(changes: PropertyValues<this>) {
    if (!this.settings || this.effect === 'reveal' || !spatialActive(this.settings, this.effect)) return
    const before = changes.get('settings')
    if (changes.has('effect') || (changes.has('settings') && (!before || !spatialActive(before, this.effect))))
      emit(this, 'prepare-zones', this.effect)
  }
  protected override render() {
    const s = this.settings
    const fx = this.effect
    if (!s || (fx === 'reveal' ? !this.mode : !spatialActive(s,fx))) return nothing
    const thru = fx === 'reveal' && this.mode === 'through'
    return html`<div class="sends">
      ${fx === 'reveal' ? this.slider('revealLevel') : nothing}
      ${relevantZones(this.mode).map((z) => this.slider(sendKey(fx,z),zoneLabels[z]))}
    </div>
    ${fx === 'reveal' ? html`
      <strong>${thru ? 'Through water' : 'Second scene light'}</strong>
      <div class="sends">${opticalKeys.filter((k) => {
        if (k === 'revealLevel' || k === 'revealMask') return false
        return thru || (k !== 'revealBend' && k !== 'revealDepth')
      }).map((k) => this.slider(k))}</div>
    ` : nothing}`
  }
}
customElements.define('zone-sends', ZoneSends)

export function materialSends(effect: ZoneEffect, panel: Pick<SettingsPanel, 'settings' | 'pins'>) {
  const s = panel.settings
  if (effect === 'reveal' || !spatialActive(s, effect)) return nothing
  return html`<settings-details .heading=${zoneNames[effect] + ' by material'}>
    <zone-sends .settings=${s} .pins=${panel.pins} .effect=${effect}></zone-sends>
  </settings-details>`
}
