import { FlowSlider } from './fields'
import skin from './styles/water-fader.css'

/** The shared slider in the lacquer of WHITEWATER: a cut slot, an orange
 * wedge and the value punched into a white strip. Mapping and the pin sit
 * under the label and appear when the row is in use. */
export class WaterFader extends FlowSlider {
  static override styles = [...super.styles, skin]
}
customElements.define('water-fader', WaterFader)
