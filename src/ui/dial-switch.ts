import { html, nothing, type PropertyDeclarations } from 'lit'
import { assignable } from '@waterfallsim/studio/scene/modulation'
import { controls } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { emit } from '@waterfallsim/studio/ui/events'
import { ParameterRoutes } from '@waterfallsim/studio/ui/parameter-routes'
import key from './styles/switch.css'
import styles from './styles/dial-switch.css'

/** An on/off setting that takes one dial's place in a row of dials. It has the
 * grid, the five sockets and the amount editor of a rotary flow-slider, so the
 * name, the sockets and a pin in the slot line up with the dials beside it.
 * The name and the switch are one key.
 *
 * `param`, `label`, `mask`, `amounts`, `ranges`, `sources` and `scene` work as
 * they do on a slider. `value` is on from .5 up. Set `--knob` to the height
 * of the dials in the row.
 *
 * @fires tune with the setting's new value, 0 or 1 */
export class DialSwitch extends ParameterRoutes {
  static override properties: PropertyDeclarations = { direct: { type: Boolean } }
  static override styles = [...ParameterRoutes.styles, key, styles]
  /** A panel that is not part of the scene has no sources to connect. */
  declare direct?: boolean

  protected override render() {
    const { param } = this
    const label = this.label ?? controls[param][0], on = this.value >= .5
    const mappable = assignable(param) && (!this.direct || !!this.mask)
    return html`<button type="button" class="key" part="key" aria-label=${label} data-setting=${param}
        data-tip=${advice[param]} aria-description=${advice[param]} aria-pressed=${on}
        @click=${() => emit(this, 'tune', { [param]: Number(!on) })}><span>${label}</span><span class="switch"></span></button>
      <slot></slot>
      ${mappable ? this.routeRow(label, true) : nothing}
      ${mappable && this.editing ? this.amountEditor(label) : nothing}`
  }
}
customElements.define('dial-switch', DialSwitch)
