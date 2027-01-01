import { html, LitElement, nothing } from 'lit'
import { glyph, type Glyph } from '@waterfallsim/studio/ui/console-glyphs'
import part from './styles/console-part.css'
import styles from './styles/drawer-button.css'

/** The handle of a drawer in a console. Its owner shows the contents in
 * place. `deeper` leads one level down and turns into the way back when
 * open. Otherwise the arrow points at the drawer. Listen for `click`. */
export class DrawerButton extends LitElement {
  static override properties = { label: {}, name: {}, glyph: {}, open: { type: Boolean, reflect: true }, deeper: { type: Boolean }, help: {} }
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override styles = [part, styles]
  declare label: string
  /** The accessible name when it should say more than the label. */
  declare name?: string | undefined
  declare glyph?: Glyph | undefined
  declare open: boolean
  declare deeper?: boolean
  declare help?: string | undefined
  constructor() {
    super()
    this.label = ''
    this.open = false
  }
  protected override render() {
    const mark = this.open && this.deeper ? 'back' : this.glyph
    return html`<button type="button" class="lit" data-entry aria-label=${this.name ?? nothing} aria-expanded=${this.open}
      aria-description=${this.help ?? nothing} data-tip=${this.help ?? nothing}>
      ${mark ? glyph(mark, 1.65) : nothing}<span part="label"><slot>${this.label}</slot></span>
      ${this.deeper ? this.open ? nothing : glyph('next') : glyph(this.open ? 'up' : 'down')}</button>`
  }
}
customElements.define('drawer-button', DrawerButton)
