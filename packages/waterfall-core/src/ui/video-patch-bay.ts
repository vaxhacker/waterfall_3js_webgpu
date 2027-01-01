import { html, LitElement, nothing } from 'lit'
import { rackWires } from '@waterfallsim/studio/scene/video-rack'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Lead, PatchCords } from '@waterfallsim/studio/ui/patch-cords'
import '@waterfallsim/studio/ui/patch-cords'
import styles from './styles/video-patch-bay.css'

// Three sockets per plate. The five normalled video links follow the signal
// chain in videoRackFS. The gold lead engages one optional circuit at a time.
const fixed: Lead[] = [
  [2, 6, '#e14d39', 41],
  [8, 3, '#4d99e2', 53],
  [5, 9, '#20bfa4', 28],
  [11, 12, '#ac88eb', 35],
  [14, 15, '#e876a2', 42],
]
const bus = 17
const taps = [bus, 7, 10, 16, 13, 1, 0, 4]
const labels = ['Link', 'X-col', 'Bias', 'Loop', 'Key', 'Lock', 'H₂O', 'Ring']
const gold = '#ffb414'
type Drag = { id: number; x: number; y: number; board: PatchCords; at?: readonly [number, number] }

/** The patch is playable without a second menu. A tap or a keyboard
 * activation moves the jumper just as a drop would. */
export class VideoPatchBay extends LitElement {
  static override styles = styles
  static override properties = { wire: { type: Number } }
  declare wire: number
  private drag: Drag | undefined
  private skipClick = false
  private patch(i: number) {
    if (i !== this.wire) emit(this, 'tune', { rackWire: i })
  }
  private start(e: PointerEvent, i: number) {
    if (e.button || !e.isPrimary) return
    this.skipClick = false
    if (i !== this.wire && i !== 0) return
    const el = e.currentTarget as HTMLElement
    const board = this.renderRoot.querySelector<PatchCords>('patch-cords')
    if (!board) return
    el.setPointerCapture(e.pointerId)
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, board }
  }
  private move(e: PointerEvent) {
    const drag = this.drag
    if (!drag || drag.id !== e.pointerId) return
    if (!drag.at && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return
    drag.at = drag.board.localPoint(e.clientX, e.clientY)
    this.requestUpdate()
  }
  private drop(e: PointerEvent) {
    if (!this.drag || this.drag.id !== e.pointerId) return
    if (this.drag.at) {
      this.skipClick = true
      const end = (this.renderRoot as ShadowRoot).elementFromPoint(e.clientX, e.clientY)?.closest('button')
      if (end) this.patch(Number(end.dataset.tap))
    }
    this.cancel()
  }
  private cancel() {
    if (!this.drag) return
    this.drag = undefined
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.cancel()
    super.disconnectedCallback()
  }
  private terminal(index: number) {
    const cord = fixed.find(([a,b]) => index === a || index === b)
    if (cord) return html`<div aria-hidden="true" style=${'--rubber:' + cord[2]}>
      ${index === cord[0] ? 'Out' : 'In'}<patch-jack plugged></patch-jack>
    </div>`
    const tap = taps.indexOf(index)
    const connected = tap === 0 || this.wire === tap
    const [name, help] = rackWires[tap] ?? rackWires[0]
    const title = tap === 0 ? 'Through · remove the gold lead' : name
    return html`<button type="button" data-tap=${tap} data-setting=${tap === 0 ? 'rackWire' : nothing}
      aria-label=${title} aria-description=${help} data-tip=${title + ' · ' + help}
      aria-pressed=${tap === this.wire} ?data-grip=${connected}
      @pointerdown=${(e: PointerEvent) => this.start(e,tap)}
      @pointermove=${this.move} @pointerup=${this.drop}
      @lostpointercapture=${this.cancel} @pointercancel=${this.cancel}
      @click=${(e: MouseEvent) => {
        if (!this.skipClick || !e.detail) this.patch(tap === this.wire ? 0 : tap)
        this.skipClick = false
      }}>
        ${labels[tap]}<patch-jack ?plugged=${connected && (tap === 0 || !this.drag?.at)}></patch-jack>
    </button>`
  }
  protected override render() {
    const loose = this.drag?.at
    const leads = [...fixed]
    const end = loose ? -1 : taps[this.wire]
    if (end !== undefined && end !== bus) leads.push([bus, end, gold, this.wire === 3 ? 38 : 63])
    return html`<patch-cords .leads=${leads} .loose=${loose} ?data-drag=${!!loose} style=${'--rubber:' + gold}>
      ${Array.from({ length: 18 }, (_, i) => this.terminal(i))}
    </patch-cords>`
  }
}
customElements.define('video-patch-bay', VideoPatchBay)
