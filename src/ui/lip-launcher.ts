import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement } from 'lit'
import { placeOnLip, type LipLine } from '@waterfallsim/studio/scene/surge-view'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './styles/lip-launcher.css'

/** A push to send over the lip, from -1 at its left end to 1 at its right. */
export interface SentSurge { across: number, size: number }

/** Taps on the falls. A marker as wide as the push waits over the lip. A tap
 * sends one down from there, and a drag along the lip lays one beside the
 * other. The keyboard moves the marker with the arrows and sends with Enter.
 * @fires send-surge */
export class LipLauncher extends LitElement {
  static override styles = styles
  static override properties = {
    line: { attribute: false }, size: { type: Number }, width: { type: Number }, words: {}, bare: { type: Boolean, reflect: true }, place: { state: true },
  }
  declare line: LipLine
  declare size: number
  /** Half of the push, on the same scale as the places. */
  declare width: number
  declare words: string
  /** Shows no marker until the keyboard is on it. */
  declare bare: boolean
  declare private place: number
  /** The finger that lays surges, and where it left the last one. */
  private hand: { id: number, last: number } | undefined

  constructor() {
    super()
    this.place = 0
    this.bare = false
  }
  private at(event: PointerEvent) {
    return placeOnLip(this.line, event.clientX - this.getBoundingClientRect().left)
  }
  private send() {
    emit<SentSurge>(this, 'send-surge', { across: this.place, size: this.size })
    const marker = this.renderRoot.querySelector('i')
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) marker?.animate([{ translate: '0 0' }, { translate: '0 9px', offset: .3 }, { translate: '0 0' }], 240)
  }
  private readonly start = (event: PointerEvent) => {
    if (!event.isPrimary || event.button) return
    const range = event.currentTarget as HTMLElement
    // The range would move its own thumb. Chrome also does that on touchstart.
    event.preventDefault()
    range.focus({ preventScroll: true })
    range.setPointerCapture(event.pointerId)
    this.place = this.at(event)
    this.hand = { id: event.pointerId, last: this.place }
    this.send()
  }
  private readonly move = (event: PointerEvent) => {
    if (!event.isPrimary) return
    this.place = this.at(event)
    // The next one starts where the last one ends.
    if (this.hand?.id !== event.pointerId || Math.abs(this.place - this.hand.last) < 1.6 * this.width) return
    this.hand.last = this.place
    this.send()
  }
  private readonly key = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    // A held key is one push.
    if (!event.repeat) this.send()
  }
  protected override render() {
    if (!this.line) return
    const { place, width } = this, { x, y } = this.line(place)
    const wide = Math.max(14, Math.abs(this.line(place + width).x - this.line(place - width).x))
    const where = Math.abs(place) < .05 ? 'Middle' : `${Math.round(100 * Math.abs(place))}% ${place < 0 ? 'left' : 'right'}`
    return html`<input type="range" min="-1" max="1" step=".05" .value=${String(place)} aria-label="Place on the lip" aria-valuetext=${where}
        aria-description="Press Enter to send a surge down from here."
        @input=${(e: Event) => { this.place = (e.target as HTMLInputElement).valueAsNumber }} @keydown=${inputDispatcher.focused(this.key)}
        @touchstart=${(e: TouchEvent) => e.preventDefault()} @pointerdown=${this.start} @pointermove=${this.move} @lostpointercapture=${() => { this.hand = undefined }}/>
      <p>${this.words}</p>
      <i style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${wide.toFixed(1)}px"></i>`
  }
}
customElements.define('lip-launcher', LipLauncher)
