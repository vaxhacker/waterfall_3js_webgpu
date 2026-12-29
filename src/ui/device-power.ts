import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/device-power.css'

/** A bypass switch edits the saved setting. The live signal can be
 * muted or dry for a moment without changing what the button will do.
 * Only devices that restore a dry blend on power-up supply a mix key. */
export function effectPower({ settings, field, mix, label, hint, onBypass }: {
  settings: Settings
  field: Parameter
  mix?: Parameter | undefined
  label: string
  hint?: string | undefined
  onBypass?: () => void
}) {
  const enabled = settings[field] < .5 && (!mix || settings[mix] > 0)
  return html`<device-power ?data-on=${enabled} .field=${field} .label=${label} .hint=${hint} .enabled=${enabled}
    @power-change=${(event: CustomEvent<boolean>) => {
      event.stopPropagation()
      const switcher = event.currentTarget as Element
      if (!switcher.isConnected) return
      const on = event.detail
      if (!on) onBypass?.()
      const patch: Partial<Settings> = { [field]: +!on }
      if (on && mix && !settings[mix]) patch[mix] = 100
      emit(switcher, 'tune', patch)
    }}></device-power>`
}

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
