import { LitElement, html } from 'lit'
import { settingLabel } from './catalog'
import { emit, type Field } from './fields'
import { inspectorGroup, pathFor } from './paths'
import focus from './styles/focus.css'
import styles from './styles/control-path.css'

/** A lightweight location hint for any control shown away from its panel. */
export class ControlPath extends LitElement {
  static override properties = { field: {}, path: {} }
  static override styles = [focus, styles]
  declare field?: Field
  declare path?: string
  protected override render() {
    const path = this.path ?? (this.field ? pathFor(this.field) : '')
    const [panel] = path.split(' › ')
    const destination = panel === 'Mixer' || panel === 'Color' || panel === 'Macros'
      ? panel.toLowerCase()
      : inspectorGroup(path) ? 'section' : undefined
    const label = this.field ? settingLabel(this.field) : 'this control'
    return html`${
      destination
        ? html`<button type="button" class="path" dir="auto"
            aria-label="${path} · ${label}"
            aria-description="Open ${label} in ${panel} and focus the control."
            @click=${() => emit(this, `open-${destination}`, this.field)}>${path}&nbsp;↗</button>`
        : html`<span class="path" dir="auto">${path}</span>`
    }<slot></slot>`
  }
}
customElements.define('control-path', ControlPath)
