import { html, LitElement, nothing } from 'lit'
import { type Broadcast, BroadcastWatch } from './broadcast'
import { clock } from './on-air-clock'
import { foundation } from './foundation'
import './on-air-lamp'
import styles from './styles/on-air-badge.css'

/** The way to stop a stream while the toolbar and its light are hidden. */
export class OnAirBadge extends LitElement {
  static override properties = { broadcast: { attribute: false } }
  static override styles = [...foundation, styles]
  declare broadcast?: Broadcast
  constructor() {
    super()
    new BroadcastWatch(this, () => this.broadcast)
  }
  protected override render() {
    const { broadcast } = this
    if (!broadcast?.active) return nothing
    const live = broadcast.state === 'live'
    return html`<div class="glass" role="group" aria-label="Twitch stream">
      <on-air-lamp .state=${live ? 'on' : 'wait'}></on-air-lamp>
      <span>${live ? clock(broadcast.since) : broadcast.state === 'retrying' ? 'Reconnecting…' : 'Connecting…'}</span>
      <button @click=${() => broadcast.stop()}>Stop stream</button>
    </div>`
  }
}
customElements.define('on-air-badge', OnAirBadge)
