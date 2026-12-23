import { html, LitElement } from 'lit'
import { brassDefs, dot, line, spark } from './brass-art'
import { emit } from './events'
import focus from './styles/focus.css'
import styles from './styles/brass-switch.css'

/** A lit lever with a name and a word for its state. `switch-press` asks for
 * the other position. Its owner decides what that takes. */
export class BrassSwitch extends LitElement {
  static override properties = { label: {}, state: {}, on: { type: Boolean }, hue: {} }
  static override styles = [focus, styles]
  declare label: string
  declare state: string
  declare on: boolean
  declare hue: string
  constructor() {
    super()
    this.on = false
    this.hue = '#ffac71'
  }
  protected override render() {
    const { on } = this, color = on ? this.hue : '#d1c8c4', x = on ? 52 : 23
    return html`<button type="button" role="switch" aria-label=${this.label} aria-checked=${on} style=${`--light:${color}`} @click=${() => emit(this, 'switch-press', !on)}>
      <svg aria-hidden="true" viewBox="0 0 75 48"><defs>${brassDefs}</defs>
        <rect x="3" y="6" width="69" height="36" rx="18" fill="#0b0810" stroke="url(#rim)" stroke-width="2"/>${line('M22 24h30', on ? color : '#554853', 4)}
        ${dot(x, 24, 15, 'url(#rim)', '#171018')}${dot(x, 24, 12, 'url(#face)', '#fde2ae', 0.9)}${dot(x, 24, 5, color)}${spark(x, 24, 5, '#fffce4')}</svg>
      <span>${this.label}<small>${this.state}</small></span></button>`
  }
}
customElements.define('brass-switch', BrassSwitch)
