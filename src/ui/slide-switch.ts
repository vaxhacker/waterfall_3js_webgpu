import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import part from './styles/console-part.css'
import styles from './styles/slide-switch.css'

/** A gilt thumb between two words. The word it stands by is the state. At
 * the end of a row that names it, leave both words empty: the slot lights up
 * while it is on. `help` is read to assistive technology; as a hover hint it
 * would cover whatever the instrument shows. `held` puts a pause mark on the
 * thumb. Fires `switch-change`. */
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
      aria-describedby=${this.help ? 'help' : nothing} @click=${() => emit(this, 'switch-change', !this.checked)}>
      ${this.off ? html`<span ?data-on=${!this.checked}>${this.off}</span>` : nothing}<i class="slot" ?data-lone=${!this.off && !this.on}><i class="thumb" ?data-held=${this.held && this.checked}></i></i>${
        this.on ? html`<span ?data-on=${this.checked}>${this.on}</span>` : nothing}
    </button>${this.help ? html`<span id="help" hidden>${this.help}</span>` : nothing}`
  }
}
customElements.define('slide-switch', SlideSwitch)
