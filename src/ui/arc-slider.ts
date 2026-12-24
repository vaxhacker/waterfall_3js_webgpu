import { html, LitElement, nothing, svg } from 'lit'
import { emit } from './events'
import { snap } from './press-drag'
import focus from './styles/focus.css'
import styles from './styles/arc-slider.css'

/** Degrees run clockwise from the top of the ring. */
export interface Arc { from: number, to: number }
export interface ArcMark { at: number, label: string }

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
/** Nine marks to each step of ten, as on a slide rule. The last one closes the scale. */
export function decadeMarks(decades: number) {
  const marks = Array.from({ length: decades * 9 }, (_, i) => {
    const digit = i % 9 + 1
    return { at: (Math.floor(i / 9) + Math.log10(digit)) / decades, digit }
  })
  return [...marks, { at: 1, digit: 1 }]
}

const place = (degrees: number, radius: number) => arcPoint(degrees, radius).map(n => n.toFixed(2)).join(' ')
const line = (degrees: number, from: number, to: number) => `M${place(degrees, from)}L${place(degrees, to)}`
function curve(radius: number, from: number, to: number) {
  return `M${place(from, radius)}A${radius} ${radius} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${to > from ? 1 : 0} ${place(to, radius)}`
}
const rim = 103, reach = { 1: 109, 5: 107 } as Record<number, number>

/** A slider bent around a ring. The host is the square around that ring and
 * lets every press through except those on the arc, so two arcs can share one
 * ring with a picture inside it.
 *
 * It holds a native range for the keyboard and for screen readers. Set `bare`
 * where another slider beside it already edits the same value.
 *
 * @fires arc-input the new value
 * @attr focused a slider elsewhere has the keyboard for this value
 * @cssprop --arc-ink color of the filled part and the knob
 * @cssprop --arc-ground color behind the ring, which sets the knob apart
 */
export class ArcSlider extends LitElement {
  static override properties = {
    value: { type: Number }, min: { type: Number }, max: { type: Number }, step: { type: Number },
    arc: { attribute: false }, marks: { attribute: false }, decades: { type: Number },
    label: {}, text: {}, hint: {}, bare: { type: Boolean },
  }
  static override styles = [focus, styles]
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  declare arc: Arc
  declare marks: readonly ArcMark[]
  /** Steps of ten between the ends, each with its nine marks. */
  declare decades: number
  declare label: string
  /** The value in words. */
  declare text?: string
  declare hint?: string
  declare bare: boolean
  private drag: { id: number, before: number } | undefined

  constructor() {
    super()
    this.value = this.min = 0
    this.max = 100
    this.step = 1
    this.arc = { from: -50, to: 50 }
    this.marks = []
    this.decades = 0
    this.label = ''
    this.bare = false
  }
  private set(value: number) {
    const next = snap(value, this.min, this.max, this.step)
    if (next !== this.value) emit(this, 'arc-input', next)
  }
  private readonly press = (event: PointerEvent) => {
    if (!event.isPrimary || event.button || this.drag) return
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
    const ticks = decadeMarks(this.decades), draw = (main: boolean) => ticks.filter(({ digit }) => (digit === 1) === main)
      .map(({ at, digit }) => line(along(arc, at), rim, reach[digit] ?? 105.5)).join('')
    return html`<svg viewBox="-100 -100 200 200" aria-hidden="true">
        ${this.decades ? svg`<path class="fine" d=${draw(false)}/><path class="main" d=${draw(true)}/>` : nothing}
        <path class="rail" d=${curve(rim, arc.from, arc.to)}/>
        <path class="fill" d=${curve(rim, arc.from, degrees)}/>
        <path class="hit" data-tip=${this.hint ?? nothing} d=${curve(rim + 2, arc.from, arc.to)}
          @pointerdown=${this.press} @pointermove=${this.move} @pointerup=${this.release} @pointercancel=${this.undo}/>
      </svg>
      ${this.marks.map(({ at, label }) => html`<span aria-hidden="true" style=${spot(...arcPoint(along(arc, at), 114))}>${label}</span>`)}
      ${this.bare ? nothing : html`<input type="range" min=${min} max=${max} step=${this.step} .value=${String(value)} style=${spot(x, y)}
        aria-label=${this.label} aria-valuetext=${this.text ?? nothing} aria-description=${this.hint ?? nothing} @keydown=${this.undo}
        @input=${(event: Event) => this.set((event.currentTarget as HTMLInputElement).valueAsNumber)}>`}
      <i style=${spot(x, y)}></i>`
  }
}
customElements.define('arc-slider', ArcSlider)
