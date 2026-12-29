import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './styles/size-grip.css'

/** How far the corner of the window should move, in pixels. */
export interface CornerMove {
  readonly x: number
  readonly y: number
}

const hint = 'Drag or use arrow keys to resize. Hold Shift for larger steps. Double-click or press Home for the usual size.'

/** The corner to drag a window larger or smaller by. Put it in the bottom right
 * of what a `studio-window` shows, and that window can be resized. It works with
 * the arrow keys too. A window without one keeps its size.
 *
 * Colors: `--grip-shade` and `--grip-light`.
 *
 * @fires size-window a `CornerMove`, or null for the usual size
 * @fires size-window-end when a drag or a key press is done, to save it
 */
export class SizeGrip extends LitElement {
  static override styles = styles
  /** Mouse and touch can both be primary. Only the first press owns the grip. */
  private held: (CornerMove & { pointer: number }) | undefined

  constructor() {
    super()
    this.addEventListener('pointerdown', this.grab)
    this.addEventListener('pointermove', this.drag)
    this.addEventListener('pointerup', this.drop)
    this.addEventListener('pointercancel', this.drop)
    this.addEventListener('lostpointercapture', this.drop)
    this.addEventListener('dblclick', this.reset)
    this.addEventListener('keydown', inputDispatcher.focused(this.keys))
  }
  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('role', 'group')
    this.setAttribute('aria-label', 'Resize the window')
    this.setAttribute('aria-description', hint)
    this.dataset.tip = hint
    this.tabIndex = 0
  }
  override disconnectedCallback() {
    // A cached window may detach before capture loss reaches the grip.
    this.held = undefined
    super.disconnectedCallback()
  }
  private readonly grab = (e: PointerEvent) => {
    if (this.held || !e.isPrimary || e.button) return
    const { left, top } = this.getBoundingClientRect()
    this.setPointerCapture(e.pointerId)
    this.held = { pointer: e.pointerId, x: e.clientX - left, y: e.clientY - top }
  }
  // Measured from where the grip is now. At the smallest or largest size it
  // stays behind, and picks up again where the pointer comes back to it.
  private readonly drag = (e: PointerEvent) => {
    if (this.held?.pointer !== e.pointerId) return
    const { left, top } = this.getBoundingClientRect()
    emit<CornerMove>(this, 'size-window', { x: e.clientX - this.held.x - left, y: e.clientY - this.held.y - top })
  }
  private readonly drop = (event: PointerEvent) => {
    if (this.held?.pointer !== event.pointerId) return
    this.held = undefined
    emit(this, 'size-window-end', null)
  }
  private readonly reset = () => {
    emit(this, 'size-window', null)
    emit(this, 'size-window-end', null)
  }
  private readonly keys = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const by = e.shiftKey ? 48 : 8
    const moves: Readonly<Record<string, CornerMove | null>> = {
      ArrowLeft: { x: -by, y: 0 }, ArrowRight: { x: by, y: 0 }, ArrowUp: { x: 0, y: -by }, ArrowDown: { x: 0, y: by }, Home: null,
    }
    const move = moves[e.key]
    if (move === undefined) return
    e.preventDefault()
    e.stopPropagation()
    emit(this, 'size-window', move)
    emit(this, 'size-window-end', null)
  }
}
customElements.define('size-grip', SizeGrip)
