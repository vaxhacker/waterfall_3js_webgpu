import { html, LitElement, nothing } from 'lit'
import { emit } from './events'
import part from './styles/console-part.css'
import styles from './styles/slide-switch.css'

/** A gilt thumb between two words. The word it stands by is the state.
 * `held` puts a pause mark on the thumb. Fires `switch-change`. */
export class SlideSwitch extends LitElement {
  static override properties = { label: {}, off: {}, on: {}, checked: { type: Boolean, reflect: true }, held: { type: Boolean }, help: {} }
  static override styles = [part, styles]
  declare label: string
  declare off: string
  declare on: string
  declare checked: boolean
  declare held?: boolean
  declare help?: string | undefined
  constructor() {
    super()
    this.label = ''
    this.off = 'Off'
    this.on = 'On'
    this.checked = false
  }
  protected override render() {
    return html`<button type="button" class="lit" role="switch" data-entry aria-label=${this.label} aria-checked=${this.checked}
      aria-description=${this.help ?? nothing} data-tip=${this.help ?? nothing} @click=${() => emit(this, 'switch-change', !this.checked)}>
      <span ?data-on=${!this.checked}>${this.off}</span><i class="slot"><i class="thumb" ?data-held=${this.held && this.checked}></i></i><span ?data-on=${this.checked}>${this.on}</span>
    </button>`
  }
}
customElements.define('slide-switch', SlideSwitch)
