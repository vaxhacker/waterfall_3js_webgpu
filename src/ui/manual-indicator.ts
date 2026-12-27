import { LitElement, html, nothing } from 'lit'
import type { Hold, SettingHold } from '../sim/drivers'
import type { Parameter } from '../sim/settings'
import { sliderLabel } from './catalog'
import styles from './styles/manual-indicator.css'

/** One lamp for every editor in this shell. Each hold releases its own
 * lamp, including when an editor disappears before pointerup. */
export class ManualIndicator extends LitElement {
  static override styles = styles
  private readonly held = new Map<Hold, Parameter>()

  track({ key, hold }: SettingHold) {
    const release = () => {
      if (this.held.delete(hold)) this.requestUpdate()
    }
    if (hold.value === undefined) return release()
    if (this.held.has(hold)) return
    this.held.set(hold, key)
    hold.signal?.addEventListener('abort', release, { once: true })
    this.requestUpdate()
  }

  protected override render() {
    const names = Array.from(new Set(this.held.values()), key => sliderLabel(key))
    const extra = names.length > 1 ? ' +' + (names.length - 1) : ''
    return html`<output role="status" aria-live="polite" aria-atomic="true">${names.length
      ? html`<b>Manual hold</b><span>${names[0]}${extra}</span>`
      : nothing}</output>`
  }
}
customElements.define('manual-indicator', ManualIndicator)
