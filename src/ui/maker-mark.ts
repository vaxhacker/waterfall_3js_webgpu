import { html, LitElement } from 'lit'
import { brand } from '../brand'
import styles from './styles/maker-mark.css'

/** The maker's name on an app's own hardware. It takes its ink, lettering and
 * relief from the app, so it can be engraved, embossed or printed there.
 *
 * @cssprop --maker-ink colour of the emblem and the name
 * @cssprop --maker-shadow one shadow (x y blur colour) for relief
 * @cssprop --maker-font font family of the name
 * @cssprop --maker-weight font weight of the name
 * @cssprop --maker-size height of the lettering
 * @cssprop --maker-spacing letter spacing
 * @cssprop --maker-case text-transform of the name
 * @csspart emblem the small waterfall
 * @csspart name the lettering
 */
export class MakerMark extends LitElement {
  static override styles = styles

  protected override render() {
    return html`<svg part="emblem" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M1 4.5H8.5Q12 4.5 12 8V13.5M1 8.5H6Q8 8.5 8 10.5V13.5M16 1V13.5"/>
        <path d="M2 17.5Q4.7 15.5 7.3 17.5T12.6 17.5T18 17.5"/>
      </svg><span part="name">${brand.name}</span>`
  }
}
customElements.define('maker-mark', MakerMark)
