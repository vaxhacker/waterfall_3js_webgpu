import { formationKeys } from './bouncer-settings'
import { SettingsPanel } from './fields'

/** The nine settings that shape every rock on both banks. Bouncer and
 * World › Rock formations show this same group. */
export class RockFormationControls extends SettingsPanel {
  protected override render() {
    return this.sliders(...formationKeys)
  }
}
customElements.define('rock-formation-controls', RockFormationControls)
