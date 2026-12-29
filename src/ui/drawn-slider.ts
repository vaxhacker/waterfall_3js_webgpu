import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement } from 'lit'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import type { ValueScale } from '@waterfallsim/studio/scene/value-scale'
import { advice } from '@waterfallsim/studio/ui/advice'
import type { DragTarget, Place, Pull } from '@waterfallsim/studio/ui/drag-target'
import '@waterfallsim/studio/ui/drag-target'
import { emit } from '@waterfallsim/studio/ui/events'
import type { PreciseValue } from '@waterfallsim/studio/ui/precise-value'
import styles from './styles/drawn-slider.css'

/** Makes a drawing the slider for one setting. Tap a place to go there, or
 * drag from anywhere without a jump. The arrow keys move it by a hundredth
 * of its travel, Home and End take it to its ends, and Enter types a number.
 *
 * The drawing goes into the slot. An exact value that belongs to the drawing
 * goes into the slot called value: a tap on it starts the typing, and a drag
 * moves the setting like anywhere else.
 * @fires tune with the new value
 * @attr keyed while the keyboard is on it
 * @cssprop --reach the inset of the part that takes a finger, below zero to go outside its box */
export class DrawnSlider extends LitElement {
  static override styles = styles
  static override properties = {
    param: {}, label: {}, value: { type: Number }, text: {}, scale: { attribute: false }, at: { attribute: false }, upright: { type: Boolean, reflect: true },
  }
  declare param: Parameter
  declare label: string
  declare value: number
  /** The value as it is read out. */
  declare text: string
  declare scale: ValueScale
  /** What a place in the box means along the scale. All three go from 0 to
   * 1, right and down in the box. */
  declare at: (across: number, down: number) => number
  declare upright: boolean
  /** Where a drag began. The box can change under it, when a line of words
   * comes or goes, and the value must not jump then. */
  private grip = { x: 0, y: 0, position: 0, box: new DOMRect() }

  constructor() {
    super()
    this.at = across => across
    this.upright = false
  }
  private place({ x, y }: Place, box = this.getBoundingClientRect()) {
    return this.at((x - box.left) / box.width, (y - box.top) / box.height)
  }
  private set(value: number) {
    if (value !== this.value) emit(this, 'tune', { [this.param]: value })
  }
  private readonly press = ({ detail: place }: CustomEvent<Place | undefined>) => {
    const number = this.querySelector<PreciseValue>('precise-value')
    const tag = number?.closest('[slot]')?.getBoundingClientRect()
    if (!place || (tag && place.x >= tag.left && place.x <= tag.right && place.y >= tag.top && place.y <= tag.bottom)) void number?.edit()
    else this.set(this.scale.round(this.scale.from(this.place(place))))
  }
  private readonly start = ({ detail: { x, y } }: CustomEvent<Place>) => {
    const box = this.getBoundingClientRect()
    this.grip = { x, y, position: this.scale.to(this.value) - this.place({ x, y }, box), box }
  }
  private readonly pull = ({ detail: { across, up } }: CustomEvent<Pull>) => {
    const { x, y, position, box } = this.grip
    this.set(this.scale.round(this.scale.from(position + this.place({ x: x + across, y: y - up }, box))))
  }
  private readonly step = ({ detail: { across, up } }: CustomEvent<Pull>) => {
    const { scale, value } = this, way = across + up
    const next = scale.round(scale.from(scale.to(value) + way * .01))
    // A hundredth can be less than the smallest step.
    this.set(next === value ? scale.round(value + Math.sign(way) * scale.step) : next)
  }
  private readonly end = (event: KeyboardEvent) => {
    if (event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    this.set(event.key === 'Home' ? this.scale.min : this.scale.max)
  }
  /** Marks itself while the keyboard is on it, for the owner to show. */
  private readonly focused = (event: FocusEvent) => {
    const at = event.composedPath()[0]
    this.toggleAttribute('keyed', event.type === 'focusin' && at instanceof Element && at.matches(':focus-visible'))
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<DragTarget>('drag-target')?.focus(options)
  }
  protected override render() {
    return html`<drag-target data-setting=${this.param} .label=${this.label} .value=${this.value} .min=${this.scale.min} .max=${this.scale.max}
      .text=${this.text} .hint=${advice[this.param]} @press=${this.press} @pull-start=${this.start} @pull=${this.pull} @step=${this.step}
      @keydown=${inputDispatcher.focused(this.end)} @focusin=${this.focused} @focusout=${this.focused}><slot></slot></drag-target>
      <slot name="value"></slot>`
  }
}
customElements.define('drawn-slider', DrawnSlider)
