import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { LitElement, type PropertyDeclarations, type PropertyValues } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from './styles/focus.css'
import styles from './styles/column-splitter.css'

const step = 16

/** The line between two columns. Drag it, or focus it and use the arrows,
 * Home and End. A double click asks for the usual width again.
 * With `rows` it is the line between two rows, and sizes are heights.
 *
 * It measures one of its neighbors, the one before it unless `trailing` is set.
 * The owner keeps `value` and applies it.
 *
 * @fires resize-column the new width in pixels, within `min` and `max`
 * @fires resize-end when a drag or a key press is done, to save it
 * @fires resize-reset
 */
export class ColumnSplitter extends LitElement {
  static override properties: PropertyDeclarations = {
    label: {},
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    trailing: { type: Boolean },
    rows: { type: Boolean, reflect: true },
  }
  static override styles = [focus, styles]
  /** What it resizes, for assistive technology. */
  declare label: string
  declare value: number
  declare min: number
  declare max: number
  /** The column it measures comes after it. */
  declare trailing: boolean
  /** It lies between two rows. */
  declare rows?: boolean
  private from: { at: number; value: number } | undefined

  constructor() {
    super()
    this.label = 'Column width'
    this.value = this.min = 0
    this.max = Number.POSITIVE_INFINITY
    this.trailing = false
    this.addEventListener('pointerdown', this.grab)
    this.addEventListener('pointermove', this.drag)
    this.addEventListener('lostpointercapture', this.drop)
    this.addEventListener('dblclick', () => emit(this, 'resize-reset', null))
    this.addEventListener('keydown', inputDispatcher.focused(this.keys))
  }
  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('role', 'separator')
    this.tabIndex = 0
  }
  protected override updated(_: PropertyValues<this>) {
    this.setAttribute('aria-orientation', this.rows ? 'horizontal' : 'vertical')
    this.setAttribute('aria-label', this.label)
    this.setAttribute('aria-valuenow', String(Math.round(this.value)))
    this.setAttribute('aria-valuemin', String(Math.round(this.min)))
    if (Number.isFinite(this.max)) this.setAttribute('aria-valuemax', String(Math.round(this.max)))
    this.setAttribute('aria-valuetext', `${Math.round(this.value)} pixels`)
  }
  private set(value: number) {
    const next = Math.round(Math.max(this.min, Math.min(this.max, value)))
    if (next !== Math.round(this.value)) emit(this, 'resize-column', next)
  }
  private readonly grab = (e: PointerEvent) => {
    if (e.button) return
    this.setPointerCapture(e.pointerId)
    this.from = { at: this.along(e), value: this.value }
    this.toggleAttribute('dragging', true)
  }
  private along(e: PointerEvent) {
    return this.rows ? e.clientY : e.clientX
  }
  private readonly drag = (e: PointerEvent) => {
    if (this.from) this.set(this.from.value + (this.along(e) - this.from.at) * (this.trailing ? -1 : 1))
  }
  private readonly drop = () => {
    if (!this.from) return
    this.from = undefined
    this.toggleAttribute('dragging', false)
    emit(this, 'resize-end', null)
  }
  private readonly keys = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const by = this.trailing ? -step : step
    const [less, more] = this.rows ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
    if (e.key === more) this.set(this.value + by)
    else if (e.key === less) this.set(this.value - by)
    else if (e.key === 'Home') this.set(this.min)
    else if (e.key === 'End') this.set(this.max)
    else return
    e.preventDefault()
    e.stopPropagation()
    emit(this, 'resize-end', null)
  }
}
customElements.define('column-splitter', ColumnSplitter)
