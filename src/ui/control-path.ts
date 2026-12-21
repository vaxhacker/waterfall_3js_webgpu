import { ownerIcon } from './app-activity'
import { LitElement, html } from 'lit'
import { settingLabel } from './catalog'
import { emit, type Field } from './fields'
import { inspectorGroup, pathFor } from './paths'
import focus from './styles/focus.css'
import styles from './styles/control-path.css'

/** A lightweight location hint for any control shown away from its panel. */
export class ControlPath extends LitElement {
  static override properties = { field: {}, path: {}, link: { type: Boolean } }
  static override styles = [focus, styles]
  declare field?: Field
  declare path?: string
  declare link?: boolean
  protected override render() {
    const source = this.path ?? (this.field ? pathFor(this.field) : '')
    const path = source.replace(/^Color\b/, 'Apps › K0LORS')
    const [panel] = source.split(' › ')
    const destination = panel === 'Input' || panel === 'Mixer' || panel === 'Color' || panel === 'Macros' || panel === 'Apps'
      ? panel.toLowerCase()
      : this.link || inspectorGroup(path) ? 'section' : undefined
    const label = this.field ? settingLabel(this.field) : 'this control'
    return html`${
      destination
        ? html`<button type="button" class="path" dir="auto"
            aria-label="${path} · ${label}"
            aria-description="Open ${label} in ${panel} and focus the control."
            @click=${() => emit(this, `open-${destination}`, this.field)}>${this.field ? ownerIcon(this.field, source) : null}${path}&nbsp;↗</button>`
        : html`<span class="path" dir="auto">${path}</span>`
    }<slot></slot>`
  }
}
customElements.define('control-path', ControlPath)
