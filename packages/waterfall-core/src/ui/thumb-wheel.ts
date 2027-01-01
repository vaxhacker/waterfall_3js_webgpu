import { html, LitElement, nothing } from 'lit'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { advice } from '@waterfallsim/studio/ui/advice'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from './styles/focus.css'
import styles from './styles/thumb-wheel.css'

const { PI, abs, cos, sin, round, min, max, sign } = Math
/** Pixels of rim that cross the whole range. */
const travel = 640

/** A knurled wheel set edge-on into the panel. Drag its rim, scroll over it
 * or use the keyboard. Let go in motion and it coasts to a stop. The value
 * always rests on a step of the setting. Without a setting it is a blank drum.
 *
 * @cssprop --wheel-face the plate around the drum
 */
export class ThumbWheel extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    param: {}, label: {},
    value: { type: Number },
    upright: { type: Boolean, reflect: true },
    /** Dragging toward you raises the value, as for depth. */
    toward: { type: Boolean },
  }
  declare param?: Parameter | undefined
  declare label: string
  declare value: number
  declare upright?: boolean
  declare toward?: boolean
  /** Where the rim is, in unrounded units, while it moves. */
  private rim = 0
  /** The step the rim last came to. Any other value came from elsewhere. */
  private own: number | undefined
  private speed = 0
  private frame = 0
  private grab?: { id: number; last: number; time: number } | undefined

  constructor() {
    super()
    this.label = ''
    this.value = 0
    this.addEventListener('wheel', this.spinBy, { passive: false })
  }
  override disconnectedCallback() {
    this.halt()
    this.grab = undefined
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    if (changed.has('value') && this.value !== this.own) {
      this.own = undefined
      this.halt()
    }
    if (changed.has('param')) {
      this.own = undefined
      this.halt()
      this.grab = undefined
    }
  }
  private get perPixel() {
    if (!this.param) return 0
    const [, low, high] = controls[this.param]
    return (high - low) / travel * (this.upright && !this.toward ? -1 : 1)
  }
  private halt() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.speed = 0
  }
  /** Turn the rim and report the nearest step. */
  private turn(units: number) {
    if (!this.param) return
    const [, low, high, step] = controls[this.param], places = String(step).split('.')[1]?.length ?? 0
    this.rim = min(high, max(low, this.rim + units))
    const next = Number((low + round((this.rim - low) / step) * step).toFixed(places))
    this.own = next
    if (next !== this.value) {
      this.value = next
      emit(this, 'tune', { [this.param]: next })
    }
    if (this.rim === low || this.rim === high) this.speed = 0
  }
  private coast = (before: number) => {
    this.frame = requestAnimationFrame(now => {
      // Folded, covered up or left in the background: stay where it is.
      if (now - before > 250 || !this.checkVisibility()) return this.halt()
      const dt = min(50, now - before)
      this.turn(this.speed * dt)
      this.speed *= .994 ** dt
      if (abs(this.speed) > abs(this.perPixel) * .02) this.coast(now)
      else this.halt()
    })
  }
  private along(event: PointerEvent) { return this.upright ? event.clientY : event.clientX }
  private readonly start = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return
    // A native range would jump to the press. Chrome also does that on touchstart.
    event.preventDefault()
    this.halt()
    const input = event.currentTarget as HTMLInputElement
    input.focus({ preventScroll: true })
    input.setPointerCapture(event.pointerId)
    this.rim = this.value
    this.grab = { id: event.pointerId, last: this.along(event), time: event.timeStamp }
  }
  private readonly move = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    const at = this.along(event), units = (at - grab.last) * this.perPixel * (event.shiftKey ? .1 : 1), dt = max(1, event.timeStamp - grab.time)
    this.speed += (units / dt - this.speed) * min(1, dt / 40)
    grab.last = at
    grab.time = event.timeStamp
    this.turn(units)
  }
  private readonly drop = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    this.grab = undefined
    const rested = event.timeStamp - grab.time > 60 || event.type === 'pointercancel'
    if (rested || matchMedia('(prefers-reduced-motion: reduce)').matches || abs(this.speed) < abs(this.perPixel) * .06) this.halt()
    else this.coast(performance.now())
  }
  private readonly spinBy = (event: WheelEvent) => {
    if (!this.param || event.ctrlKey) return
    const [, , , step] = controls[this.param], delta = event.deltaY || event.deltaX
    if (!delta) return
    event.preventDefault()
    this.halt()
    // One notch moves at least one step. The small steps of a trackpad add up.
    const units = -delta * abs(this.perPixel) * .25
    if (abs(delta) >= 40 || this.own !== this.value) this.rim = this.value
    this.turn(abs(delta) >= 40 ? sign(units) * max(step, abs(units)) : units)
  }
  /** The ridges crowd together where the drum turns away. */
  private ridges() {
    const { param, value, upright } = this, count = upright ? 19 : 17
    const [, low = 0] = param ? controls[param] : []
    const turned = param ? (value - low) / (this.perPixel * 13) : .5, phase = turned - Math.floor(turned)
    return Array.from({ length: count }, (_, i) => {
      const a = (i + phase) / count * PI, t = sin(a)
      return html`<i style=${`${upright ? 'top' : 'left'}:${(50 - 50 * cos(a)).toFixed(2)}%;${upright ? 'height' : 'width'}:${(1 + 2 * t).toFixed(2)}px;opacity:${(.35 + .65 * t).toFixed(2)}`}></i>`
    })
  }
  protected override render() {
    const { param, label, value } = this
    if (!param) return html`<span class="drum blank" aria-hidden="true"></span>`
    const [, low, high, step] = controls[param]
    return html`<span class="drum" aria-hidden="true">${this.ridges()}</span>
      <input type="range" min=${low} max=${high} step=${step} .value=${String(value)}
        aria-label=${label} aria-orientation=${this.upright ? 'vertical' : nothing} aria-valuetext=${displayValue(param, value)}
        aria-description=${`${advice[param]} Drag or scroll to turn. Hold Shift to turn slowly.`} data-tip=${advice[param]}
        @input=${(e: Event) => {
          this.halt()
          this.value = (e.currentTarget as HTMLInputElement).valueAsNumber
          emit(this, 'tune', { [param]: this.value })
        }}
        @touchstart=${(e: TouchEvent) => e.preventDefault()} @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.drop} @pointercancel=${this.drop}>`
  }
}
customElements.define('thumb-wheel', ThumbWheel)
