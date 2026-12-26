import type { Parameter } from '../../simulation/settings/settings'
import { html, LitElement, nothing } from 'lit'
import { emit } from '../controls/events'
import { foundation } from '../controls/foundation'
import styles from './device-power.css'

/** Power always controls the signal at the named device. Selecting a strip
 * or opening an editor never turns a processor on. */
export class DevicePower extends LitElement {
  static override properties = { field:{}, label: {}, accessible:{}, enabled: { type: Boolean }, hint: {} }
  static override styles = [...foundation, styles]
  declare field?:Parameter
  declare label: string
  declare accessible?: string
  declare enabled: boolean
  declare hint?: string

  protected override render() {
    return html`<button type="button" role="switch" data-setting=${this.field??nothing} aria-label=${this.accessible ?? this.label}
      aria-checked=${!!this.enabled}
      aria-description=${this.hint ?? 'Turn this device on or off. Keep its settings.'}
      @click=${() => emit(this, 'power-change', !this.enabled)}>
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
        <path d="M8 1.6V8M4.5 3.8a5.9 5.9 0 1 0 7 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      </svg>
      <span>${this.label}</span> <strong>${this.enabled ? 'On' : 'Off'}</strong>
    </button>`
  }
}
customElements.define('device-power',DevicePower)
