import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { skyboxEntry } from '../sim/skybox-programs'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { SettingsPanel } from './fields'

/** Dials with the live value of a mapped control under the authored one.
 * The bodies and the clock share it, so each key has the same editor. */
export abstract class SkyPanel extends SettingsPanel {
  static override properties = {
    ...super.properties, running: { type: Boolean }, readTime: { attribute: false }, live: { attribute: false },
  }
  declare running?: boolean
  declare readTime?: () => number
  /** Settings after mapping. */
  declare live?: Settings
  constructor() {
    super()
    this.compactSliders = true
  }
  protected get shown() { return this.live ?? this.settings }
  protected get seconds() { return this.readTime?.() ?? 0 }

  protected knob(key: Parameter, label: string = controls[key][0], rotary = false) {
    const s = this.shown
    const [name, , , , unit] = controls[key]
    const mapped = this.settings.routes[key] || s[key] !== this.settings[key]
    const value = Number(s[key].toFixed(5)) + unit
    return html`<div class=${rotary ? 'dial' : 'rail'} ?data-idle=${!!skyboxEntry(key, s)?.hint}>
      ${this.slider(key, label, undefined, rotary)}
      ${mapped ? html`<output aria-live="off" data-tip=${name + ' · live ' + value}>→ ${value}</output>` : nothing}
    </div>`
  }
  protected rails(keys: readonly Parameter[]) {
    return repeat(keys, key => key, key => this.knob(key))
  }
  protected pair(a: Parameter, b: Parameter, first: string, second: string) {
    return html`<div class="pair">${this.knob(a, first, true)}${this.knob(b, second, true)}</div>`
  }
}
