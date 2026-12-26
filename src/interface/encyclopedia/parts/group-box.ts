import { html, LitElement } from 'lit'
import styles from '../styles/group-box.css'

/** An etched frame with a name on its edge. */
export class GroupBox extends LitElement {
  static override styles = styles
  static override properties = { label: {} }
  declare label: string
  protected override render() {
    return html`<div role="group" aria-label=${this.label}><b aria-hidden="true">${this.label}</b><slot></slot></div>`
  }
}
customElements.define('group-box', GroupBox)
