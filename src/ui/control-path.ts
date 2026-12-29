import { LitElement, html } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { appPath, inspectorGroup, pathFor, pathWindow } from '@waterfallsim/studio/ui/paths'
import '@waterfallsim/studio/ui/setting-jump'
import styles from './styles/control-path.css'

/** A lightweight location hint for any control shown away from its panel. */
export class ControlPath extends LitElement {
  static override properties = { field: {}, path: {}, scene: { attribute: false }, link: { type: Boolean }, preview: { type: Boolean } }
  static override styles = styles
  declare field?: Field
  declare path?: string
  declare scene?: Settings
  declare link?: boolean
  declare preview?: boolean
  protected override render() {
    const path = this.path ?? (this.field ? pathFor(this.field) : '')
    return html`${this.field && (pathWindow(path) || this.link || inspectorGroup(path))
      ? html`<setting-jump look="trail" .scene=${this.scene} .field=${this.field} .path=${path} .preview=${!!this.preview}></setting-jump>`
      : html`<span class="path" dir="auto">${appPath(path)}</span>`}<slot></slot>`
  }
}
customElements.define('control-path', ControlPath)
