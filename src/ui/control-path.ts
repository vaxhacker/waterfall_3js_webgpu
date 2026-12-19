import { LitElement, html } from 'lit'
import type { Field } from './fields'
import { pathFor } from './paths'
import styles from './styles/control-path.css'

/** A lightweight location hint for any control shown away from its panel. */
export class ControlPath extends LitElement {
  static override properties = { field: {}, path: {} }
  static override styles = styles
  declare field?: Field
  declare path?: string
  protected override render() {
    const path = this.path ?? (this.field ? pathFor(this.field) : '')
    return html`<span class="path" dir="auto">${path}</span><slot></slot>`
  }
}
customElements.define('control-path', ControlPath)
