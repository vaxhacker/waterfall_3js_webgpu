import { html, LitElement, nothing } from 'lit'
import { emit } from './events'
import { arrowStep, PressDrag, wheelStep } from './press-drag'
import styles from './styles/drag-target.css'

export interface Pull { across: number, up: number }
/** Where the pointer went down, in the window. */
export interface Place { x: number, y: number }

/** An invisible, finger-sized control over a picture. The slot holds its
 * mark or label. It can be pressed, pulled in two directions, stepped with
 * the arrow keys and turned with the wheel. The owner decides what moves.
 *
 * @fires press with the place, or nothing from the keyboard
 * @fires pull-start with the place
 * @fires pull with the distance from the start, right and up, in CSS pixels
 * @fires pull-end
 * @fires step with whole steps, right and up */
export class DragTarget extends LitElement {
  static override styles = styles
  static override properties = {
    gesture: { attribute: false },
    label: {}, value: { type: Number }, min: { type: Number }, max: { type: Number }, text: {}, hint: {}, expanded: { type: Boolean }, quiet: { type: Boolean },
  }
  declare label: string
  declare value: number
  declare min: number
  declare max: number
  declare text: string
  declare hint: string
  declare expanded: boolean
  /** A second handle for something that another control already offers to
   * the keyboard and to screen readers. */
  declare quiet: boolean
  /** A mark and its handle can share one drag so the same hand keeps control. */
  declare gesture: PressDrag

  constructor() {
    super()
    this.gesture = new PressDrag()
    this.label = this.text = this.hint = ''
    this.value = this.min = 0
    this.max = 1
    this.expanded = this.quiet = false
  }
  private press(place?: Place) { emit(this, 'press', place) }
  private readonly start = (event: PointerEvent) => {
    const place: Place = { x: event.clientX, y: event.clientY }
    this.gesture.start(event, {
      press: () => this.press(place),
      begin: () => emit(this, 'pull-start', place),
      move: (across, down) => emit<Pull>(this, 'pull', { across, up: -down }),
      end: () => emit(this, 'pull-end', undefined),
    })
  }
  private readonly key = (event: KeyboardEvent) => {
    const step = arrowStep(event)
    if (step) emit<Pull>(this, 'step', { across: step[0], up: step[1] })
    else if (event.key === 'Enter' || event.key === ' ') this.press()
    else return
    event.preventDefault()
    event.stopPropagation()
  }
  private readonly wheel = (event: WheelEvent) => {
    const up = wheelStep(event)
    if (!up) return
    event.preventDefault()
    emit<Pull>(this, 'step', { across: 0, up })
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLElement>('div')?.focus(options)
  }
  protected override render() {
    return html`<div part="target" ?data-entry=${!this.quiet} role=${this.quiet ? nothing : 'slider'} tabindex=${this.quiet ? nothing : 0} aria-hidden=${this.quiet || nothing}
      aria-label=${this.label} aria-valuenow=${this.value} aria-valuemin=${this.min} aria-valuemax=${this.max}
      aria-valuetext=${this.text} aria-description=${this.hint || nothing} aria-expanded=${this.expanded} data-tip=${this.hint || nothing}
      @click=${(e: MouseEvent) => { if (!e.detail) this.press() }} @keydown=${this.key} @wheel=${this.wheel}
      @pointerdown=${this.start} @pointermove=${this.gesture.move} @pointerup=${this.gesture.end} @pointercancel=${this.gesture.cancel}
    ><slot></slot></div>`
  }
}
customElements.define('drag-target', DragTarget)
