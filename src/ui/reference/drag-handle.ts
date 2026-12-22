import { html, LitElement } from 'lit'
import { emit } from '../events'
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
    event.preventDefault()
    const input = event.currentTarget as HTMLInputElement
    input.focus({ preventScroll: true })
    input.setPointerCapture(event.pointerId)
    this.grab = { id: event.pointerId, x: event.clientX, y: event.clientY, value: this.value }
  }
  private readonly move = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    const unit = this.width / this.getBoundingClientRect().width
    const [ax, ay] = this.along
    const travel = ((event.clientX - grab.x) * ax + (event.clientY - grab.y) * ay) * unit
    const raw = grab.value + travel / (ax * ax + ay * ay)
    const next = Math.min(this.max, Math.max(this.min, this.min + Math.round((raw - this.min) / this.step) * this.step))
    if (next !== this.value) emit(this, 'adjust', next)
  }
  protected override render() {
    const turn = (Math.atan2(this.along[1], this.along[0]) * 180) / Math.PI
    return html`<div class="grip" style=${`left:${(100 * this.at[0]) / this.width}%;top:${(100 * this.at[1]) / this.height}%;--turn:${turn}deg`}>
        <svg viewBox="-14 -14 28 28" aria-hidden="true"><path d="M-10 0l5-5v3H5v-3l5 5-5 5V2H-5v3Z" /></svg>
        <input
          type="range"
          .min=${String(this.min)}
          .max=${String(this.max)}
          .step=${String(this.step)}
          .value=${String(this.value)}
          aria-label=${this.label}
          aria-valuetext=${this.text}
          aria-describedby="hint"
          data-hint=${this.hint}
          @input=${(e: Event) => emit(this, 'adjust', (e.currentTarget as HTMLInputElement).valueAsNumber)}
          @pointerdown=${this.start}
          @pointermove=${this.move}
          @pointerup=${() => delete this.grab}
          @pointercancel=${() => delete this.grab}
        />
      </div>
      <span id="hint" hidden>${this.hint}</span>`
  }
}
customElements.define('drag-handle', DragHandle)
