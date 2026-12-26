import { LitElement, html, nothing } from 'lit'
import type { Settings,Parameter } from '../../simulation/settings/settings'
import type { Recipes } from '../settings/preset-picker'
import { foundation } from '../controls/foundation'
import './device-power'
import '../settings/preset-picker'
import styles from './device-strip.css'

/** Power and immediate preset recall apply only to this device.
 * The end slot is for its local controls or a routing summary. */
export class DeviceStrip extends LitElement {
  static override properties = {
    field:{}, label: {}, hint: {}, subject: {}, enabled: {type:Boolean},
    recipes:{attribute:false}, settings:{attribute:false},
  }
  static override styles=[...foundation,styles]
  declare field?:Parameter
  declare label:string
  declare hint?:string
  declare subject?:string
  declare enabled:boolean
  declare recipes?:Recipes<Settings>
  declare settings:Settings
  protected override render(){
    return html`<div class="header">
      <div class="power">
        <device-power .field=${this.field} .label=${this.label} .hint=${this.hint} .enabled=${this.enabled}></device-power>
        <slot name="modulation"></slot>
      </div>
      ${this.recipes? html`<preset-picker instant compact .subject=${this.subject || this.label}
        .recipes=${this.recipes} .settings=${this.settings}></preset-picker>`:nothing}
      <slot></slot>
    </div>`
  }
}
customElements.define('device-strip',DeviceStrip)
