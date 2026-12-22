import { LitElement, html } from 'lit'
import './control-path'
import type { Field } from './fields'
import styles from './styles/linked-readout.css'

/** A value that another panel owns. It can be read here and changed only
 * there, so a setting never has two editors.
 * @fires the open events of control-path */
export class LinkedReadout extends LitElement {
  static override properties = { field: {}, label: {}, value: {} }
  static override styles = styles
  declare field: Field
  declare label: string
  declare value: string

  protected override render() {
    return html`<span class="name">${this.label}</span><output aria-label=${this.label} aria-live="off">${this.value}</output>
      <control-path .field=${this.field} link></control-path>`
  }
}
customElements.define('linked-readout', LinkedReadout)
