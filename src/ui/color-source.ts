import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/color-source.css'

/** A scene sample has exactly one visible destination. */
export class ColorSource extends LitElement {
  static override properties = { destination: {}, hint: {} }
  static override styles = [...foundation, styles]
  declare destination: string
  declare hint: string
  focusPick() { this.renderRoot.querySelector('button')?.focus({ preventScroll: true }) }
  protected override render() {
    return html`<button type="button" aria-label=${'Sample scene for ' + this.destination}
      data-tip=${this.hint} aria-description=${this.hint} @click=${() => emit(this, 'sample-color', null)}>
      ${icon('probe', 15)} Pick ${this.destination.startsWith('band ') ? 'hue' : 'color'}
    </button>`
  }
}
customElements.define('color-source', ColorSource)
