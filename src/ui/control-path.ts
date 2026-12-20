import { LitElement, html } from 'lit'
import { emit, type Field } from './fields'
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
    const mixer = path.startsWith('Mixer')
    return html`${
      mixer
        ? html`<button class="path" dir="auto" data-tip="Open this control in the mixer"
      @click=${() => emit(this, 'open-mixer', this.field)}>${path} ↗</button>`
        : html`<span class="path" dir="auto">${path}</span>`
    }<slot></slot>`
  }
}
customElements.define('control-path', ControlPath)
