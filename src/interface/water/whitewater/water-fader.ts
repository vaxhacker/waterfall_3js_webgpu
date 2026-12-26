import { FlowSlider } from '../../settings/fields'
import skin from './water-fader.css'

/** The shared slider in the lacquer of WHITEWATER: a cut slot, an orange
 * wedge and the value punched into a white strip. */
export class WaterFader extends FlowSlider {
  static override styles = [...super.styles, skin]
}
customElements.define('water-fader', WaterFader)
