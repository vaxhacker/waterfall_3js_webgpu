import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing, type PropertyValues } from 'lit'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { emit } from '@waterfallsim/studio/ui/events'
import { snap } from '@waterfallsim/studio/ui/press-drag'
import focus from './styles/focus.css'
import styles from './styles/arc-slider.css'

/** Degrees run clockwise from the top of the ring. */
export interface Arc { from: number, to: number }
export interface ArcMark { at: number, label?: string }

const clamp = (share: number) => Math.min(1, Math.max(0, share))
const along = ({ from, to }: Arc, share: number) => from + (to - from) * share
/** A point on the ring, right and down from its middle. */
export function arcPoint(degrees: number, radius: number): readonly [x: number, y: number] {
  const angle = degrees * Math.PI / 180
  return [radius * Math.sin(angle), -radius * Math.cos(angle)]
}
/** How far along the arc a point lies, seen from the middle. Anything past an end counts as that end. */
export function arcShare({ from, to }: Arc, x: number, y: number) {
  const middle = (from + to) / 2, away = Math.atan2(x, -y) * 180 / Math.PI - middle
  return clamp(.5 + (away - 360 * Math.round(away / 360)) / (to - from))
}
const place = (degrees: number, radius: number) => arcPoint(degrees, radius).map(n => n.toFixed(2)).join(' ')
const line = (degrees: number, from: number, to: number) => `M${place(degrees, from)}L${place(degrees, to)}`
function curve(radius: number, from: number, to: number) {
  return `M${place(from, radius)}A${radius} ${radius} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${to > from ? 1 : 0} ${place(to, radius)}`
}
/** The ring, and how far its short and long ticks reach out from it. */
const rim = 103, short = 105.5, long = 109

/** A slider bent around a ring. The host is the square around that ring and
 * lets every press through except those on the arc, so two arcs can share one
 * ring with a picture inside it.
 *
 * It holds a native range for the keyboard and for screen readers. Set `bare`
 * where another slider beside it already edits the same value.
 *
 * @fires arc-input the new value
 * @attr disabled shows the value and takes no press
 * @cssprop --arc-ink color of the filled part and the knob
 * @cssprop --arc-knob width of the knob. Raise it while a slider elsewhere has
 *   the keyboard for this value.
 * @cssprop --arc-ground color behind the ring, which sets the knob apart
 */
export class ArcSlider extends ScenePart {
  static override properties = {
    value: { type: Number }, min: { type: Number }, max: { type: Number }, step: { type: Number },
    arc: { attribute: false }, marks: { attribute: false }, ticks: { type: Number },
    param: {}, label: {}, text: {}, hint: {}, bare: { type: Boolean }, disabled: { type: Boolean, reflect: true },
  }
  static override styles = [focus, styles]
  declare param?: Parameter
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  declare arc: Arc
  /** Places from 0 to 1 with a long tick, and a name where it helps. */
  declare marks: readonly ArcMark[]
  /** Even steps between the ends. */
  declare ticks: number
  declare label: string
  /** The value in words. */
  declare text?: string
  declare hint?: string
  declare bare: boolean
  declare disabled: boolean
  private drag: { id: number; target: Element; axis: GestureAxis } | undefined

  constructor() {
    super()
    this.value = this.min = 0
    this.max = 100
    this.step = 1
    this.arc = { from: -50, to: 50 }
    this.marks = []
    this.ticks = 0
    this.label = ''
    this.bare = this.disabled = false
    this.addEventListener('keydown', inputDispatcher.focused(this.key))
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!this.hasUpdated) return
    const arc = changed.get('arc')
    if (changed.has('disabled') || changed.has('param') || changed.has('bare') ||
      changed.has('min') || changed.has('max') || changed.has('step') ||
      (arc && (arc.from !== this.arc.from || arc.to !== this.arc.to))) {
      this.gestures.retire()
      this.hands.endAll()
    }
  }
  private set(next: number) {
    if (this.disabled || !Number.isFinite(next) || next === this.value) return
    if (this.param) this.hands.move(this.param, next)
    emit(this, 'arc-input', next)
  }
  private readonly press = (event: PointerEvent) => {
    if (!event.isPrimary || event.button || event.ctrlKey || this.drag || this.disabled ||
      this.arc.from === this.arc.to || this.max <= this.min || this.step <= 0) return
    event.preventDefault()
    const focus = this.renderRoot.querySelector('input') ?? this
    focus.focus({ preventScroll: true })
    if (this.param && !this.hands.begin(event, this.param, this.value)) return
    this.drag = { id: event.pointerId, target: event.currentTarget as Element, axis: new GestureAxis(this.value) }
    const drag = this.drag
    this.gestures.capture(event, () => { if (this.drag === drag) this.release() })
    this.move(event)
  }
  private readonly move = (event: PointerEvent) => {
    if (this.drag?.id !== event.pointerId) return
    const box = this.getBoundingClientRect()
    if (!box.width || !box.height) return
    const share = arcShare(this.arc, event.clientX - box.x - box.width / 2, event.clientY - box.y - box.height / 2)
    const next = snap(this.min + share * (this.max - this.min), this.min, this.max, this.step)
    this.set(this.drag.axis.move(next, this.value))
  }
  private readonly release = (event?: PointerEvent | KeyboardEvent) => {
    const drag = this.drag
    if (!drag || (event && 'pointerId' in event && drag.id !== event.pointerId)) return
    this.drag = undefined
    // A scene change drops the hand. Only a genuine cancellation can
    // restore a value, and only while it is still the one this arc wrote.
    if (event?.type === 'pointercancel' || event?.type === 'keydown') this.set(drag.axis.cancel(this.value))
    if (this.param) this.hands.end(this.param)
    if (drag.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id)
  }
  private readonly key = (event: KeyboardEvent) => {
    if (this.disabled) return
    if (this.drag && event.key === 'Escape') {
      event.stopPropagation()
      event.preventDefault()
      this.release(event)
    } else if (!this.bare && this.param) this.hands.begin(event, this.param, this.value)
  }
  protected override render() {
    const { arc, min, max, value } = this
    const at = max > min ? clamp((value - min) / (max - min)) : 0, degrees = along(arc, at)
    const [x, y] = arcPoint(degrees, rim), spot = (px: number, py: number) => `left:${(50 + px / 2).toFixed(2)}%;top:${(50 + py / 2).toFixed(2)}%`
    // Names stand under their marks, or over them on an upper arc, as far away on a small ring as on a large one.
    const beside = (degrees: number) => {
      const [across, down] = arcPoint(degrees, 1)
      return `${spot(...arcPoint(degrees, 100))};translate:calc(${(12 * across).toFixed(1)}px - 50%) calc(${(34 * down).toFixed(1)}px - 50%)`
    }
    const fine = Array.from({ length: this.ticks && this.ticks + 1 }, (_, i) => line(along(arc, i / this.ticks), rim, short)).join('')
    const main = this.marks.map(mark => line(along(arc, mark.at), rim, long)).join('')
    return html`<svg viewBox="-100 -100 200 200" aria-hidden="true">
        <path class="fine" d=${fine}/><path class="main" d=${main}/>
        <path class="rail" d=${curve(rim, arc.from, arc.to)}/>
        <path class="fill" d=${curve(rim, arc.from, degrees)}/>
        <path class="hit" data-tip=${this.hint ?? nothing} d=${curve(rim + 2, arc.from, arc.to)}
          @pointerdown=${this.press} @pointermove=${this.move} @pointerup=${this.release} @pointercancel=${this.release}/>
      </svg>
      ${this.marks.map(({ at, label }) => label && html`<span aria-hidden="true" style=${beside(along(arc, at))}>${label}</span>`)}
      ${this.bare ? nothing : html`<input type="range" min=${min} max=${max} step=${this.step} .value=${String(value)} style=${spot(x, y)}
        aria-label=${this.label} aria-valuetext=${this.text ?? nothing} aria-description=${this.hint ?? nothing} ?disabled=${this.disabled}
        @input=${(event: Event) => this.set((event.currentTarget as HTMLInputElement).valueAsNumber)}>`}
      <i style=${spot(x, y)}></i>`
  }
}
customElements.define('arc-slider', ArcSlider)
