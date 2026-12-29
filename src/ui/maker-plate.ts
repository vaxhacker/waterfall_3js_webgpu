import { html, LitElement } from 'lit'
import { brand } from '@waterfallsim/studio/app/brand'
import '@waterfallsim/studio/ui/company-seal'
import styles from './styles/maker-plate.css'

/** The maker's name on an instrument: the company seal and the engraved
 * company name on a small metal plate.
 *
 * It fills the width its parent gives it. Too narrow for the name, it shows
 * the seal alone. Match the metal of the instrument with these properties:
 * --maker-size letters (the plate scales with them), --maker-font,
 * --maker-metal background, --maker-ink letters, --maker-shine the lit lower
 * edge of a letter, --maker-edge outline, --maker-lift shadows,
 * --maker-screws their color or `transparent`, --maker-seal a filter on the
 * seal. Set text-align on the element to move the plate to one side. */
export class MakerPlate extends LitElement {
  static override styles = styles

  protected override render() {
    // The seal already carries the name for a screen reader.
    return html`<div class="plate"><company-seal></company-seal><span aria-hidden="true">${brand.company}</span></div>`
  }
}
customElements.define('maker-plate', MakerPlate)
