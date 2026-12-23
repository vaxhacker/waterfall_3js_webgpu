import { html, LitElement, nothing } from 'lit'
import { type Broadcast, BroadcastWatch } from './broadcast'
import { emit } from './events'
import { foundation } from './foundation'
import { clock } from './on-air-clock'
import styles from './styles/on-air-light.css'

/** A small lamp in the toolbar while a stream runs. It dips each time data
 * has gone out, and opens ON AIR. Amber means there is no connection. */
export class OnAirLight extends LitElement {
  static override properties = { broadcast: { attribute: false } }
  static override styles = [...foundation, styles]
  declare broadcast?: Broadcast
  private beat = 0
  private seen: unknown

  constructor() {
    super()
    new BroadcastWatch(this, () => this.broadcast)
  }
  protected override render() {
    const { broadcast } = this
    if (!broadcast?.active) return nothing
    const { reading, state } = broadcast, live = state === 'live'
    if (reading !== this.seen) {
      this.seen = reading
      if (reading?.kbps) this.beat = 3 - (this.beat || 2)
    }
    const news = live ? `Live on Twitch for ${clock(broadcast.since)}${reading ? ` · ${(reading.kbps / 1000).toFixed(1)} Mb/s` : ''}`
      : state === 'retrying' ? 'Reconnecting to Twitch' : 'Connecting to Twitch'
    return html`<button aria-label="Twitch stream" title=${`${news} · Open ON AIR`} @click=${() => emit(this, 'open-stream', undefined)}>
      <i data-state=${live ? 'on' : 'wait'} data-beat=${live ? this.beat : 0}></i></button>`
  }
}
customElements.define('on-air-light', OnAirLight)
