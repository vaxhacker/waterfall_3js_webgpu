import { html, LitElement, nothing } from 'lit'
import { type Broadcast, BroadcastWatch } from '@waterfallsim/studio/ui/broadcast'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { clock } from '@waterfallsim/studio/ui/on-air-clock'
import styles from './styles/on-air-light.css'

/** A small lamp in the toolbar while a stream runs. It dips each time data
 * has gone out, and opens ON AIR. Amber means no video is getting
 * through. A mark stays after a stream that failed. */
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
    if (!broadcast?.active && !broadcast?.failed) return nothing
    const { reading, onAir, failed } = broadcast
    if (reading !== this.seen) {
      this.seen = reading
      if (reading?.kbps) this.beat = 3 - (this.beat || 2)
    }
    const news = onAir ? `Live for ${clock(broadcast.since)}${reading ? ` · ${(reading.kbps / 1000).toFixed(1)} Mb/s` : ''}` : broadcast.status
    return html`<button aria-label=${failed ? 'Stream stopped' : onAir ? 'Live stream' : broadcast.recovering ? 'Stream, restoring graphics' : 'Stream, no video yet'} title=${`${news} · Open ON AIR`} @click=${() => {
      if (failed) broadcast.dismiss()
      emit(this, 'open-stream', undefined)
    }}>
      <i data-state=${onAir ? 'on' : failed ? 'failed' : 'wait'} data-beat=${onAir ? this.beat : 0}>${failed ? '!' : nothing}</i></button>`
  }
}
customElements.define('on-air-light', OnAirLight)
