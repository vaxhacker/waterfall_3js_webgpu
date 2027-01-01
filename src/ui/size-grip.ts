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

const heightHint = 'Drag up or down or use the Up and Down arrows. Hold Shift for larger steps. Double-click or press Home for the usual height.'

/** The corner to drag a window larger or smaller by. Put it in the bottom right
 * of what a `studio-window` shows, and that window can be resized. It works with
 * the arrow keys too. With `height-only` the grip spans the bottom edge.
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

  private frame: number | undefined
  private target: CornerMove | undefined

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
  private get heightOnly() { return this.hasAttribute('height-only') }
  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('role', 'group')
    this.setAttribute('aria-label', this.heightOnly ? 'Resize window height' : 'Resize the window')
    this.dataset.tip = this.heightOnly ? heightHint : hint
    this.setAttribute('aria-description', this.dataset.tip)
    this.tabIndex = 0
  }
  override disconnectedCallback() {
    // A cached window may detach before capture loss reaches the grip.
    this.held = undefined
    this.target = undefined
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    super.disconnectedCallback()
  }
  private readonly grab = (e: PointerEvent) => {
    if (this.held || !e.isPrimary || e.button) return
    const { left, top } = this.getBoundingClientRect()
    this.setPointerCapture(e.pointerId)
    this.held = { pointer: e.pointerId, x: e.clientX - left, y: e.clientY - top }
  }
  // Both the grip and its owner need layout. Keep the last absolute
  // target between paints so a burst never measures a half-resized panel.
  private readonly drag = (e: PointerEvent) => {
    if (this.held?.pointer !== e.pointerId) return
    this.target = { x: e.clientX - this.held.x, y: e.clientY - this.held.y }
    this.frame ??= requestAnimationFrame(this.resize)
  }
  private readonly resize = () => {
    this.frame = undefined
    const target = this.target
    this.target = undefined
    if (!target) return
    // At a limit the grip stays behind until the pointer comes back.
    const { left, top, width, height } = this.getBoundingClientRect()
    const x = this.heightOnly ? 0 : target.x - left
    const y = target.y - top
    if (width && height && (!this.heightOnly || y)) emit<CornerMove>(this, 'size-window', { x, y })
  }
  private flush() {
    if (this.frame === undefined) return
    cancelAnimationFrame(this.frame)
    this.resize()
  }
  private readonly drop = (event: PointerEvent) => {
    if (this.held?.pointer !== event.pointerId) return
    this.held = undefined
    this.flush()
    emit(this, 'size-window-end', null)
  }
  private readonly reset = () => {
    this.flush()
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
    if (move === undefined || (this.heightOnly && move?.x)) return
    e.preventDefault()
    e.stopPropagation()
    this.flush()
    emit(this, 'size-window', move)
    emit(this, 'size-window-end', null)
  }
}
customElements.define('size-grip', SizeGrip)
