import { html, nothing, type PropertyValues } from 'lit'
import { followKey, opticalKeys, relevantZones, restricted, sendKey, spatialActive, zoneNames, type Coverage, type ZoneEffect } from '../sim/zone-effects'
import { zoneLabels } from '../sim/zones'
import { emit, FlowSlider, SettingsPanel } from './fields'
import './material-levels'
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
  private prepareMask(event: Event) {
    const slider = event.target
    if (this.effect !== 'reveal' && slider instanceof FlowSlider && slider.param === followKey(this.effect))
      emit(this, 'prepare-zones', slider.param)
  }
  protected override render() {
    const s = this.settings
    const fx = this.effect
    if (!s || (fx === 'reveal' ? !this.mode : !spatialActive(s,fx))) return nothing
    const thru = fx === 'reveal' && this.mode === 'through'
    return html`<div class="sends" @pointerover=${this.prepareMask} @focusin=${this.prepareMask}>
      ${fx === 'reveal' ? this.slider('revealLevel') : nothing}
      ${relevantZones(this.mode).map((z) => this.slider(sendKey(fx,z),zoneLabels[z]))}
      ${fx !== 'reveal' && restricted(s) ? this.slider(followKey(fx), 'Follow Color mask') : nothing}
    </div>
    <material-levels .settings=${s} .bank=${fx} .water=${thru}></material-levels>
    ${fx === 'reveal' ? html`
      <strong>${thru ? 'Through water' : 'Second scene light'}</strong>
      <div class="sends">${opticalKeys.filter((k) => {
        if (k === 'revealLevel') return false
        if (k === 'revealMask') return restricted(s)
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
