import { html, nothing } from 'lit'
import type { Settings } from '../sim/settings'
import {
  effects,
  effectDefaults,
  followKey,
  opticalKeys,
  optics,
  relevantZones,
  sendKey,
  zoneNames,
  zonePatchFor,
  type Coverage,
  type ZoneEffect,
} from '../sim/zone-effects'
import { waterZones, zoneLabels, zones, type Zone } from '../sim/zones'
import { emit } from './fields'
import { ZonePanel } from './zone-panel'
import { icon } from './icons'
import controls from './styles/color-controls.css'
import styles from './styles/zone-sends.css'

/** One editor for the A/B popover and Color's full material matrix.
 * A send is an ordinary public parameter, including precise entry,
 * modulation, undo, snapshot and scene sharing. */
export class ZoneSends extends ZonePanel {
  static override styles = [...super.styles, controls, styles]
  static override properties = {
    effect: {},
    mode: {},
    inline: { type: Boolean, reflect: true },
  }
  declare effect: ZoneEffect
  declare mode?: Coverage
  declare inline?: boolean

  constructor() {
    super()
    this.effect = 'reveal'
    this.compactSliders = true
  }
  private set(choose: (z: Zone) => number) {
    this.memory.clearSolo()
    this.tune(zonePatchFor(this.effect, choose))
  }
  private reset() {
    const patch: Partial<Settings> = zonePatchFor(this.effect, (z) => effectDefaults[sendKey(this.effect, z)])
    if (this.effect === 'reveal') Object.assign(patch, optics.defaults)
    else Object.assign(patch, { [followKey(this.effect)]: 0 })
    this.memory.clearSolo()
    this.tune(patch)
  }
  private strip(zone: Zone) {
    const label = zoneLabels[zone]
    const only = zones.every((z) => this.settings[sendKey(this.effect, z)] === (z === zone ? 100 : 0))
    const key = sendKey(this.effect, zone)
    return html`<div class="strip">
      <button type="button" aria-label=${'Only ' + label} aria-pressed=${only}
        data-tip=${only ? 'Restore the previous levels, or all materials if no previous mix is stored.' : 'Set ' + label + ' to 100% and the other materials to zero.'}
        @click=${() => this.tune(this.memory.isolate(this.settings, this.effect, zone))}>${icon('eye', 15)}</button>
      ${this.slider(key, label)}
    </div>`
  }
  protected override render() {
    if (!this.settings) return nothing
    const fx = this.effect
    const reveal = fx === 'reveal'
    const thru = reveal && this.mode === 'through'
    const zonesShown = this.inline ? relevantZones(this.mode) : zones
    const help = thru
      ? 'The second scene shines through clear water. Foam, metal and reflections obscure it.'
      : reveal
        ? this.mode === 'zones'
          ? 'The fader sets the maximum. Each material takes its percentage of the second scene.'
          : 'Choose Through water or Material zones in the A/B mix settings to see both scenes.'
        : 'The main slider sets the ceiling. Each material receives a percentage of that amount.'
    return html`
      ${
        this.inline
          ? nothing
          : html`<div class="row">
        <label for="source">Effect</label>
        <select id="source" aria-label="Route effect by material" data-tip="Choose the effect whose seven material levels you want to edit."
          @change=${(e: Event) => emit(this, 'select-effect', (e.currentTarget as HTMLSelectElement).value)}>
          ${effects.map((k) => html`<option value=${k} .selected=${fx === k}>${zoneNames[k]}</option>`)}
        </select>
        ${this.transfers(fx)}
      </div>
      ${reveal ? nothing : this.slider(fx, zoneNames[fx])}`
      }
      <small>${help}</small>
      <div class="row">
        ${
          thru && this.inline
            ? nothing
            : html`<button type="button"
          data-tip="Set each material to full strength."
          @click=${() => this.set(() => 100)}>All</button>
        <button type="button" data-tip="Apply only to the waterfall, pool, river and spray."
          @click=${() => this.set((z) => (waterZones.includes(z) ? 100 : 0))}>Water</button>`
        }
        <button type="button" data-tip="Mute every material. Keep the main effect slider."
          @click=${() => this.set(() => 0)}>None</button>
        <button type="button" class="end" aria-label=${'Reset ' + zoneNames[fx] + ' routing'}
          data-tip=${reveal ? 'Restore water-only levels and refraction controls.' : 'Restore full levels for all materials and disconnect the mask.'}
          @click=${this.reset}>Reset</button>
      </div>
      <div class="sends">
        ${zonesShown.map((z) => this.strip(z))}
        ${fx === 'reveal' ? this.slider('revealLevel') : this.slider(followKey(fx), 'Follow Color mask')}
      </div>
      ${
        reveal
          ? html`<details>
        <summary data-tip="Adjust exposure and diffusion. Through water adds refraction and absorption.">Light &amp; refraction</summary>
        <div class="sends">${opticalKeys.filter((k) => k !== 'revealLevel' && (!this.inline || thru || !(k === 'revealBend' || k === 'revealDepth'))).map((k) => this.slider(k))}</div>
      </details>`
          : nothing
      }
    `
  }
}
customElements.define('zone-sends', ZoneSends)
