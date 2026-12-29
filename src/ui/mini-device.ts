import { html, LitElement } from 'lit'
import styles from './styles/mini-device.css'

/** Compact rack shell. Slotted controls belong to the device that owns
 * their settings, events, focus and history. */
export class MiniDevice extends LitElement {
  static override styles = styles
  static override properties = { position: { type: Number }, label: {} }
  declare position: number
  declare label: string
  protected override render() {
    return html`<article aria-label=${this.label}>
      <header>
        <b aria-hidden="true">${String(this.position).padStart(2, '0')}</b>
        <slot name="power"><strong>${this.label}</strong></slot>
        <slot name="presets"></slot>
      </header>
      <slot></slot>
    </article>`
  }
}
customElements.define('mini-device', MiniDevice)
