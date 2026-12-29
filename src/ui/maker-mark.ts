import { html, LitElement, nothing } from 'lit'
import { brand } from '@waterfallsim/studio/app/brand'
import styles from './styles/maker-mark.css'

/** The company behind every app, as it signs its products. */
export const maker = brand.company.replace(/^The /, '')
export const ownedByline = `A wholly owned subsidiary of ${maker}`

/** The maker's emblem and name on an app's own hardware. It takes its ink,
 * lettering and relief from the app, so it can be engraved, embossed or
 * printed there. Screen readers always get the English name.
 *
 * @attr byline small print under the name, for example `ownedByline`
 * @attr japanese the company name in Japanese, shown in place of the English
 *   one. Leave it out where no Japanese font is available.
 * @cssprop --maker-ink colour of the emblem and the lettering
 * @cssprop --maker-shadow one shadow (x y blur colour) for relief
 * @cssprop --maker-font font family
 * @cssprop --maker-weight font weight of the name
 * @cssprop --maker-size height of the name
 * @cssprop --maker-spacing letter spacing of the name
 * @cssprop --maker-case text-transform of the name
 * @cssprop --maker-byline-size height of the byline
 * @csspart emblem the small waterfall
 * @csspart name the name
 * @csspart byline the small print
 */
export class MakerMark extends LitElement {
  static override properties = { byline: {}, japanese: {} }
  static override styles = styles
  declare byline?: string
  declare japanese?: string

  protected override willUpdate() {
    this.setAttribute('role', 'img')
    this.setAttribute('aria-label', this.byline ? `${maker} ${this.byline}` : maker)
  }
  protected override render() {
    return html`<svg part="emblem" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M1 4.5H8.5Q12 4.5 12 8V13.5M1 8.5H6Q8 8.5 8 10.5V13.5M16 1V13.5"/>
        <path d="M2 17.5Q4.7 15.5 7.3 17.5T12.6 17.5T18 17.5"/>
      </svg><span>${this.japanese ? html`<b part="name" lang="ja">${this.japanese}</b>` : html`<b part="name">${maker}</b>`}
        ${this.byline ? html`<small part="byline">${this.byline}</small>` : nothing}</span>`
  }
}
customElements.define('maker-mark', MakerMark)
