import { html, LitElement, svg } from 'lit'
import { emit } from '../../controls/events'
import { PressDrag, snap } from '../../controls/press-drag'
import styles from './balance-pad.css'

/** Two amounts from 0 to 1. */
export interface Balance { left: number, right: number }

const share = (value: number) => snap(value, 0, 1, .001)
/** Where two amounts meet in a square that stands on its corner. Right and down, each from 0 to 1. */
export const balancePoint = ({ left, right }: Balance): readonly [x: number, y: number] =>
  [.5 + (right - left) / 2, 1 - (right + left) / 2]
/** The two amounts at a point. A point outside the diamond gives the nearest one on its edge. */
export const balanceAt = (x: number, y: number): Balance => ({ left: share(1.5 - x - y), right: share(.5 + x - y) })

/** Sets two amounts with one point. Nothing of either is at the foot of the
 * diamond, all of one at its left corner, all of the other at its right, and
 * both at the top. Put a picture inside it.
 *
 * It takes the pointer only. Give each amount its own slider beside it for the
 * keyboard and for screen readers.
 *
 * @fires balance both amounts
 * @cssprop --pad-ground color behind the diamond
 * @cssprop --pad-left, --pad-right width of the line to either amount. Raise
 *   it while the slider of that amount has the keyboard.
 */
export class BalancePad extends LitElement {
  static override properties = { left: { type: Number }, right: { type: Number }, hint: {} }
  static override styles = styles
  declare left: number
  declare right: number
  declare hint: string
  private readonly pull = new PressDrag()

  constructor() {
    super()
    this.left = this.right = 0
    this.hint = ''
  }
  private set({ left, right }: Balance) {
    if (left !== this.left || right !== this.right) emit(this, 'balance', { left, right })
  }
  private readonly grab = (event: PointerEvent) => {
    const { left, right } = this, before = { left, right }, [x, y] = balancePoint(before)
    const box = this.getBoundingClientRect(), { clientX, clientY } = event
    this.pull.start(event, {
      press: () => this.set(balanceAt((clientX - box.x) / box.width, (clientY - box.y) / box.height)),
      move: (across, down) => this.set(balanceAt(x + across / box.width, y + down / box.height)),
      undo: () => this.set(before),
    })
  }
  protected override render() {
    const { left, right, pull } = this, [x, y] = balancePoint(this).map(n => 100 * n) as [number, number]
    // Each line runs from the point to the edge where that amount can be read.
    const leg = (across: number, amount: number) => `M${x} ${y}L${50 + across * 50 * amount} ${100 - 50 * amount}`
    return html`<div class="pad" aria-hidden="true" data-tip=${this.hint}
        @pointerdown=${this.grab} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}><slot></slot></div>
      <svg viewBox="0 0 100 100" aria-hidden="true">${svg`<path class="left" d=${leg(-1, left)}/><path class="right" d=${leg(1, right)}/>`}</svg>
      <i style=${`left:${x}%;top:${y}%`}></i>`
  }
}
customElements.define('balance-pad', BalancePad)
