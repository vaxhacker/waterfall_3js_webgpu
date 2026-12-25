import { formationKeys } from './boulder-settings'
import { SettingsPanel } from '../../settings/fields'
import controlStack from '../../controls/control-stack.css'

/** The nine settings that shape every rock on both banks. Boulder and
 * World › Rock formations show this same group. */
export class RockFormationControls extends SettingsPanel {
  static override styles = [...super.styles, controlStack]
  protected override render() {
    return this.sliders(...formationKeys)
  }
}
customElements.define('rock-formation-controls', RockFormationControls)
