import { html, nothing, type PropertyDeclarations } from 'lit'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'

/** A device that edits the authored scene and shows the moving one beside
 * it. A dial that an LFO moves prints its live value under the control. */
export abstract class LivePanel extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    ...super.properties,
    live: { attribute: false }, running: { type: Boolean }, readTime: { attribute: false },
  }
  declare live?: Settings
  declare running?: boolean
  declare readTime?: () => number

  constructor() {
    super()
    this.compactSliders = true
  }
  protected get shown() { return this.live ?? this.settings }
  /** Why a dial would do nothing in this scene. It stays adjustable. */
  protected idleReason(_key: Parameter): string | undefined { return undefined }

  protected field(key: Parameter, label: string = controls[key][0], dial = false) {
    const s = this.shown, tip = this.idleReason(key)
    const mapped = this.settings.routes[key] || s[key] !== this.settings[key]
    const value = Number(s[key].toFixed(4)) + controls[key][4]
    return html`<div class=${dial ? 'dial' : 'rail'} ?data-idle=${!!tip} data-tip=${tip ?? nothing}>
      ${this.slider(key, label, undefined, dial)}
      <output aria-live="off" data-tip=${mapped ? label + ' · live ' + value : nothing}>${mapped ? '→ ' + value : ''}</output>
    </div>`
  }
}
