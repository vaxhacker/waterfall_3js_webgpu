import { html, LitElement, type PropertyValues } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import styles from '../styles/drag-handle.css'

/** A grip on the picture itself. It moves one value along one direction.
 * Inside is a native range, so it is also a slider for the keyboard. */
export class DragHandle extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    label: {},
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    text: {},
    hint: {},
    at: { attribute: false },
    along: { attribute: false },
    width: { type: Number },
    height: { type: Number },
  }
  declare label: string
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  declare text: string
  declare hint: string
  /** Position in picture units, and the shift in those units that adds one
   * to the value. */
  declare at: readonly [x: number, y: number]
  declare along: readonly [x: number, y: number]
  declare width: number
  declare height: number
  private grab?: { id: number; x: number; y: number; value: number }
  private asked?: { from: number; to: number } | undefined

  constructor() {
    super()
    this.min = 0
    this.max = 1
    this.step = 0.01
    this.value = 0
    this.at = [0, 0]
    this.along = [1, 0]
    this.width = 640
    this.height = 400
    this.label = this.text = this.hint = ''
  }
  private readonly start = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return
    // A native range would jump to the press. Chrome also does that on touchstart.
    event.preventDefault()
    const input = event.currentTarget as HTMLInputElement
    input.focus({ preventScroll: true })
    input.setPointerCapture(event.pointerId)
    this.grab = { id: event.pointerId, x: event.clientX, y: event.clientY, value: this.value }
  }
  private readonly move = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    const { width } = this.getBoundingClientRect()
    if (!width) return
    const unit = this.width / width
    const [ax, ay] = this.along
    const travel = ((event.clientX - grab.x) * ax + (event.clientY - grab.y) * ay) * unit
    const raw = grab.value + travel / (ax * ax + ay * ay)
    const next = Math.min(this.max, Math.max(this.min, this.min + Math.round((raw - this.min) / this.step) * this.step))
    if (next === this.value) return
    this.asked = { from: this.value, to: next }
    emit(this, 'adjust', next)
  }
  // Something gave way and the value went back. The pointer is now far past
  // it, so let go before the next move does it again.
  protected override updated(changed: PropertyValues<this>) {
    const { asked } = this
    if (!asked || !changed.has('value')) return
    this.asked = undefined
    if ((this.value - asked.from) * (asked.to - asked.from) < 0) delete this.grab
  }
  protected override render() {
    const turn = (Math.atan2(this.along[1], this.along[0]) * 180) / Math.PI
    return html`<div class="grip" part="grip" style=${`left:${(100 * this.at[0]) / this.width}%;top:${(100 * this.at[1]) / this.height}%;--turn:${turn}deg`}>
        <svg viewBox="-14 -14 28 28" aria-hidden="true"><path d="M-10 0l5-5v3H5v-3l5 5-5 5V2H-5v3Z" /></svg>
        <input
          type="range"
          .min=${String(this.min)}
          .max=${String(this.max)}
          .step=${String(this.step)}
          .value=${String(this.value)}
          aria-label=${this.label}
          aria-valuetext=${this.text}
          aria-description=${this.hint}
          data-tip=${this.hint}
          @input=${(e: Event) => emit(this, 'adjust', (e.currentTarget as HTMLInputElement).valueAsNumber)}
          @touchstart=${(e: TouchEvent) => e.preventDefault()}
          @pointerdown=${this.start}
          @pointermove=${this.move}
          @pointerup=${() => delete this.grab}
          @pointercancel=${() => delete this.grab}
        />
      </div>`
  }
}
customElements.define('drag-handle', DragHandle)
