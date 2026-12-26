import { html, LitElement, nothing } from 'lit'
import { type Broadcast, BroadcastWatch } from './broadcast'
import { clock } from './on-air-clock'
import { foundation } from '../../controls/foundation'
import './on-air-lamp'
import styles from './on-air-badge.css'

/** The way to stop a stream while the toolbar and its light are hidden. It has
 * the attribute `active` while there is one, so that names make room for it. */
export class OnAirBadge extends LitElement {
  static override properties = { broadcast: { attribute: false } }
  static override styles = [...foundation, styles]
  declare broadcast?: Broadcast
  constructor() {
    super()
    new BroadcastWatch(this, () => this.broadcast)
  }
  protected override updated() {
    this.toggleAttribute('active', !!this.broadcast?.active)
  }
  protected override render() {
    const { broadcast } = this
    if (!broadcast?.active) return nothing
    const live = broadcast.onAir
    return html`<div class="glass" role="group" aria-label="Live stream">
      <on-air-lamp .state=${live ? 'on' : 'wait'}></on-air-lamp>
      <span>${live ? clock(broadcast.since) : broadcast.state === 'retrying' ? 'Reconnecting…' : broadcast.recovering ? 'Restoring…' : broadcast.state === 'live' ? 'No video yet' : 'Connecting…'}</span>
      <button @click=${() => broadcast.stop()}>Stop stream</button>
    </div>`
  }
}
customElements.define('on-air-badge', OnAirBadge)
