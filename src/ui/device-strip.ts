import { LitElement, html, nothing } from 'lit'
import type { Settings,Parameter } from '../sim/settings'
import type { Recipes } from './preset-picker'
import { foundation } from './foundation'
import { effectPower } from './device-power'
import './preset-picker'
import styles from './styles/device-strip.css'

/** Power and immediate preset recall apply only to this device.
 * The end slot is for its local controls or a routing summary. */
export class DeviceStrip extends LitElement {
  static override properties = {
    field:{}, label: {}, hint: {}, subject: {}, mix: {},
    recipes:{attribute:false}, settings:{attribute:false},
  }
  static override styles=[...foundation,styles]
  declare field:Parameter
  declare mix?:Parameter
  declare label:string
  declare hint?:string
  declare subject?:string
  declare recipes?:Recipes<Settings>
  declare settings:Settings
  protected override render(){
    return html`<div class="header">
      <div class="power">
        ${effectPower(this)}
        <slot name="modulation"></slot>
      </div>
      ${this.recipes? html`<preset-picker instant compact .subject=${this.subject || this.label}
        .recipes=${this.recipes} .settings=${this.settings}></preset-picker>`:nothing}
      <slot></slot>
    </div>`
  }
}
customElements.define('device-strip',DeviceStrip)
