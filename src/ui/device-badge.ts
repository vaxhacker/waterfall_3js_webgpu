import { html, LitElement } from 'lit'
import styles from './styles/device-badge.css'

/** Decorative front-panel lettering. The rack owns the accessible device name. */
export class DeviceBadge extends LitElement {
  static override styles = styles
  static override properties = { maker: {}, label: {} }
  declare maker: string
  declare label: string

  protected override render() {
    return html`
      <b>${this.maker}</b>
      <svg viewBox="0 0 100 67">
        <path d="M4 5H28C69 5 42 51 76 51H60C38 51 52 13 26 13H4ZM4 18H26C45 18 36 52 52 52H38C26 52 39 26 24 26H4Z"/>
        <circle cx="72" cy="18" r="13"/>
        <path d="M26 57H96M8 57H20M18 63H60M67 63H78" stroke="currentColor" stroke-width="3"/>
      </svg>
      <b>${this.label}</b>
    `
  }
}
customElements.define('device-badge', DeviceBadge)
