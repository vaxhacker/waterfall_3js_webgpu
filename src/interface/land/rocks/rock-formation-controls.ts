import { formationKeys } from '../terrain/cliffz-app'
import { SettingsPanel } from '../../settings/fields'
import controlStack from '../../controls/control-stack.css'

/** World › Rock formations has the same nine controls as CLIFFZ. */
export class RockFormationControls extends SettingsPanel {
  static override styles = [...super.styles, controlStack]
  protected override render() {
    return this.sliders(...formationKeys)
  }
}
customElements.define('rock-formation-controls', RockFormationControls)
