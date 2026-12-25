import { html, LitElement, nothing } from 'lit'
import { emit } from '../../controls/events'
import { snap } from '../../controls/press-drag'
import focus from '../../controls/focus.css'
import styles from './arc-slider.css'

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
export class ArcSlider extends LitElement {
  static override properties = {
    value: { type: Number }, min: { type: Number }, max: { type: Number }, step: { type: Number },
    arc: { attribute: false }, marks: { attribute: false }, ticks: { type: Number },
    label: {}, text: {}, hint: {}, bare: { type: Boolean }, disabled: { type: Boolean, reflect: true },
  }
  static override styles = [focus, styles]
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
  private drag: { id: number, before: number } | undefined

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
  }
  private set(value: number) {
    const next = snap(value, this.min, this.max, this.step)
    if (next !== this.value) emit(this, 'arc-input', next)
  }
  private readonly press = (event: PointerEvent) => {
    if (!event.isPrimary || event.button || this.drag || this.disabled) return
    event.preventDefault()
    this.renderRoot.querySelector('input')?.focus({ preventScroll: true })
    ;(event.currentTarget as Element).setPointerCapture(event.pointerId)
    this.drag = { id: event.pointerId, before: this.value }
    this.move(event)
  }
  private readonly move = (event: PointerEvent) => {
    if (this.drag?.id !== event.pointerId) return
    const box = this.getBoundingClientRect()
    const share = arcShare(this.arc, event.clientX - box.x - box.width / 2, event.clientY - box.y - box.height / 2)
    this.set(this.min + share * (this.max - this.min))
  }
  private readonly release = (event: PointerEvent) => {
    if (this.drag?.id === event.pointerId) this.drag = undefined
  }
  private readonly undo = (event: Event) => {
    if (!this.drag || (event instanceof KeyboardEvent && event.key !== 'Escape')) return
    event.stopPropagation()
    const { before } = this.drag
    this.drag = undefined
    this.set(before)
  }
  protected override render() {
    const { arc, min, max, value } = this
    const at = clamp((value - min) / (max - min)), degrees = along(arc, at)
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
          @pointerdown=${this.press} @pointermove=${this.move} @pointerup=${this.release} @pointercancel=${this.undo}/>
      </svg>
      ${this.marks.map(({ at, label }) => label && html`<span aria-hidden="true" style=${beside(along(arc, at))}>${label}</span>`)}
      ${this.bare ? nothing : html`<input type="range" min=${min} max=${max} step=${this.step} .value=${String(value)} style=${spot(x, y)}
        aria-label=${this.label} aria-valuetext=${this.text ?? nothing} aria-description=${this.hint ?? nothing} ?disabled=${this.disabled} @keydown=${this.undo}
        @input=${(event: Event) => this.set((event.currentTarget as HTMLInputElement).valueAsNumber)}>`}
      <i style=${spot(x, y)}></i>`
  }
}
customElements.define('arc-slider', ArcSlider)
