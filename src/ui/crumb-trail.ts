import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/crumb-trail.css'

export interface Crumb {
  readonly id: string
  readonly label: string
}

/** Where you are, from the top down. Every part goes there. In a narrow
 * space the earlier parts shorten first, and it never scrolls or wraps.
 *
 * @fires choose-crumb the id of the part
 */
export class CrumbTrail extends LitElement {
  static override properties = { crumbs: { attribute: false }, label: {} }
  static override styles = [...keyStyles, styles]
  declare crumbs: readonly Crumb[]
  /** Names the trail for assistive technology. */
  declare label: string

  constructor() {
    super()
    this.crumbs = []
    this.label = 'Path'
  }
  protected override render() {
    const last = this.crumbs.length - 1
    return html`<nav aria-label=${this.label}><ol>${this.crumbs.map(({ id, label }, i) => html`<li>
      ${i ? icon('right', 11) : ''}<button type="button" title=${label} aria-current=${i === last ? 'page' : 'false'}
        @click=${() => emit(this, 'choose-crumb', id)}><span>${label}</span></button></li>`)}</ol></nav>`
  }
}
customElements.define('crumb-trail', CrumbTrail)
