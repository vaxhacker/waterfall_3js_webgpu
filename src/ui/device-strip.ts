import { LitElement, html, nothing, type TemplateResult } from 'lit'
import type { Settings,Parameter } from '@waterfallsim/studio/scene/settings'
import type { Recipes } from '@waterfallsim/studio/ui/preset-picker'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { effectPower } from '@waterfallsim/studio/ui/device-power'
import '@waterfallsim/studio/ui/preset-picker'
import { bypassLabel, TitledFace } from '@waterfallsim/studio/ui/titled-face'
import styles from './styles/device-strip.css'

/** Power and immediate preset recall apply only to this device.
 * The end slot is for its local controls or a routing summary.
 * Under a titlebar, only the slots are left. */
export class DeviceStrip extends LitElement {
  static override properties = {
    field:{}, label: {}, hint: {}, subject: {}, mix: {},
    recipes:{attribute:false}, diagrams:{attribute:false}, settings:{attribute:false},
  }
  static override styles=[...foundation,styles]
  declare field:Parameter
  declare mix?:Parameter
  declare label:string
  declare hint?:string
  declare subject?:string
  declare diagrams?:Readonly<Record<string, TemplateResult>>
  declare recipes?:Recipes<Settings>
  declare settings:Settings
  private readonly titled = new TitledFace(this)
  protected override render(){
    const bare = this.titled.on
    return html`<div class="header" ?data-bare=${bare}>
      <div class="power" ?data-unused=${!this.settings.routes[this.field]}>
        ${bare ? bypassLabel(!!this.settings.routes[this.field]) : effectPower(this)}
        <slot name="modulation"></slot>
      </div>
      ${this.recipes && !bare ? html`<preset-picker instant compact .subject=${this.subject || this.label}
        .recipes=${this.recipes} .diagrams=${this.diagrams} .settings=${this.settings}></preset-picker>`:nothing}
      <slot></slot>
    </div>`
  }
}
customElements.define('device-strip',DeviceStrip)
