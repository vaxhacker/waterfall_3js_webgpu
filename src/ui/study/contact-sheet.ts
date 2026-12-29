import styles from '../styles/contact-sheet.css'
import { PictureChoice } from '@waterfallsim/studio/ui/picture-choice'

/** Numbered stills with an optional corner badge. Inherit PictureChoice's
 * keyboard handling, single tab stop and choose event. Each picture can
 * provide a background on its i element and an optional SVG badge. */
export class ContactSheet extends PictureChoice {
  static override styles = [...PictureChoice.styles, ...styles]
}
customElements.define('contact-sheet', ContactSheet)
