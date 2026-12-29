import { formationKeys } from '@waterfallsim/studio/ui/cliffz-app'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import controlStack from './styles/control-stack.css'

/** World › Rock formations has the same nine controls as CLIFFZ. */
export class RockFormationControls extends SettingsPanel {
  static override styles = [...super.styles, controlStack]
  protected override render() {
    return this.sliders(...formationKeys)
  }
}
customElements.define('rock-formation-controls', RockFormationControls)
