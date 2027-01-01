import { LitElement, html, nothing } from 'lit'
import type { Hold, SettingHold } from '@waterfallsim/studio/scene/drivers'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { sliderLabel } from '@waterfallsim/studio/ui/catalog'
import styles from './styles/manual-indicator.css'

/** One lamp for every editor in this shell. Each hold releases its own
 * lamp, including when an editor disappears before pointerup. */
export class ManualIndicator extends LitElement {
  static override styles = styles
  private readonly held = new Map<Hold, Parameter>()
  private listeners = new AbortController()

  override disconnectedCallback() {
    this.listeners.abort()
    this.listeners = new AbortController()
    if (this.held.size) {
      this.held.clear()
      this.requestUpdate()
    }
    super.disconnectedCallback()
  }

  track({ key, hold }: SettingHold) {
    const release = () => {
      if (this.held.delete(hold)) this.requestUpdate()
    }
    if (hold.value === undefined || hold.signal?.aborted) return release()
    if (this.held.has(hold)) return
    this.held.set(hold, key)
    hold.signal?.addEventListener('abort', release, { once: true, signal: this.listeners.signal })
    this.requestUpdate()
  }

  protected override render() {
    const names = Array.from(new Set(this.held.values()), key => sliderLabel(key))
    return html`<output role="status" aria-live="polite" aria-atomic="true">${names.length
      ? html`<b>Manual hold</b> <span>${names.join(', ')}</span>
          ${names.length > 1 ? html`<small aria-hidden="true">${names.length}</small>` : nothing}`
      : nothing}</output>`
  }
}
customElements.define('manual-indicator', ManualIndicator)
