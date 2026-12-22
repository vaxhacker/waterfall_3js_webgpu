import { ownerIcon } from './app-activity'
import { LitElement, html } from 'lit'
import { settingLabel } from './catalog'
import { emit, type Field } from './fields'
import { inspectorGroup, pathFor } from './paths'
import focus from './styles/focus.css'
import styles from './styles/control-path.css'

const windows = ['Input', 'Mixer', 'Color', 'Macros', 'Apps']
/** The window a path leads to, as the end of its open event: open-mixer. */
export function pathWindow(path: string) {
  const [panel = ''] = path.split(' › ')
  return windows.includes(panel) ? panel.toLowerCase() : undefined
}

/** The app a setting belongs to, as its window names itself. */
export const appPath = (path: string) => path.replace(/^Color\b/, 'Apps › K0LORS')

/** A lightweight location hint for any control shown away from its panel. */
export class ControlPath extends LitElement {
  static override properties = { field: {}, path: {}, link: { type: Boolean }, preview: { type: Boolean } }
  static override styles = [focus, styles]
  declare field?: Field
  declare path?: string
  declare link?: boolean
  declare preview?: boolean
  protected override render() {
    const source = this.path ?? (this.field ? pathFor(this.field) : '')
    const path = appPath(source)
    const [panel] = source.split(' › ')
    const destination = pathWindow(source) ?? (this.link || inspectorGroup(path) ? 'section' : undefined)
    const label = this.field ? settingLabel(this.field) : 'this control'
    return html`${
      destination
        ? html`<button type="button" class="path" dir="auto"
            aria-label="${path} · ${this.preview ? 'not in use' : label}"
            aria-description=${this.preview ? 'Preview this effect in the mixer without adding it.' : `Open ${label} in ${panel} and focus the control.`}
            @click=${() => emit(this, `open-${destination}`, this.field)}>${this.field ? ownerIcon(this.field, source) : null}${path}${this.preview ? ' · not in use' : ''}&nbsp;↗</button>`
        : html`<span class="path" dir="auto">${path}</span>`
    }<slot></slot>`
  }
}
customElements.define('control-path', ControlPath)
