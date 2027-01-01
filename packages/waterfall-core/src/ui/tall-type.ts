import { html, LitElement, nothing, svg } from 'lit'
import styles from './styles/tall-type.css'
import { tallText } from '@waterfallsim/studio/ui/tall-letters'

const height = 100

/** A word or a number in tall letters of a single line.
 *
 * @attr text capitals from OLD GROWTH, digits and spaces
 * @attr width of an O, in hundredths of the height
 * @attr quiet leaves it out for screen readers where the same words are near
 * @cssprop --tall-size height of the letters
 * @cssprop --tall-line thickness of the line, in hundredths of the height */
export class TallType extends LitElement {
  static override styles = styles
  static override properties = { text: {}, width: { type: Number }, quiet: { type: Boolean } }
  declare text: string
  declare width: number
  declare quiet: boolean
  constructor() {
    super()
    this.text = ''
    this.width = 16
    this.quiet = false
  }
  protected override render() {
    const { text, quiet } = this, line = tallText(text, { height, width: this.width })
    return html`<svg viewBox=${`0 0 ${line.width.toFixed(2)} ${height}`} role=${quiet ? nothing : 'img'}
      aria-label=${quiet ? nothing : text} aria-hidden=${quiet ? 'true' : nothing}>
      ${line.glyphs.map(({ x, path }) => svg`<path transform=${`translate(${x.toFixed(2)})`} d=${path}/>`)}</svg>`
  }
}
customElements.define('tall-type', TallType)
