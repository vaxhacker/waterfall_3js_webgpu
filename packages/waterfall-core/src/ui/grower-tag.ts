import { html, LitElement } from 'lit'
import { signLetters } from '@waterfallsim/studio/ui/sign-letters'
import { tapeLabel } from '@waterfallsim/studio/ui/track-lettering'
import '@waterfallsim/studio/ui/hemp-mark'
import styles from './styles/grower-tag.css'

/** A paper tag on a string: printed by the brand, filled in by hand. */
export class GrowerTag extends LitElement {
  static override styles = styles
  static override properties = { name: {} }
  declare name: string
  constructor() {
    super()
    this.name = ''
  }

  protected override render() {
    return html`<div>
      <hemp-mark plain></hemp-mark>
      <svg class="print" viewBox="0 0 76 7" aria-hidden="true">${signLetters('WATERFALL CO.', 38, 0.4, 6)}</svg>
      <span class="hand">${tapeLabel(this.name)}</span>
    </div>`
  }
}
customElements.define('grower-tag', GrowerTag)
