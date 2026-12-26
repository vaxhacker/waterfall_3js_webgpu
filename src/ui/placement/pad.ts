import { html, LitElement } from 'lit'
import { Detent } from '../../placement/feel'
import { arrowStep, PressDrag, snap } from '../press-drag'
import styles from './pad.css'

/** A device-local XY control. Values are bipolar with +Y at the top.
 * The parent chooses the art, labels, units and scene edit. */
export class PlacementPad extends LitElement {
  static override styles = styles
  static override properties = {
    x: { type: Number }, y: { type: Number }, label: {}, step: { type: Number },
    owner: { attribute: false }, put: { attribute: false },
  }
  declare x: number
  declare y: number
  declare step: number
  declare label: string
  declare owner?: object
  declare put: (x: number, y: number) => void
  private readonly hand = new PressDrag()
  override disconnectedCallback() {
    this.hand.drop()
    super.disconnectedCallback()
  }
  private tune(x: number, y: number) {
    this.put(snap(x,-1,1,this.step), snap(y,-1,1,this.step))
  }
  private readonly grab = (e: PointerEvent) => {
    const { x, y, owner } = this, box = this.getBoundingClientRect()
    const a = new Detent(), b = new Detent()
    const u = (e.clientX - box.left) / box.width * 2 - 1
    const v = 1 - (e.clientY - box.top) / box.height * 2
    const pin = Math.hypot((x-u)*box.width, (y-v)*box.height) < 44
    const move = (dx: number, dy: number) => {
      if (owner !== this.owner) return this.hand.drop()
      const side = a.track((pin ? x : u) + 2 * dx / box.width, .5, .05)
      const depth = b.track((pin ? y : v) - 2 * dy / box.height, .5, .05)
      this.toggleAttribute('caught-x', a.caught)
      this.toggleAttribute('caught-y', b.caught)
      this.tune(side, depth)
    }
    const release = () => {
      this.removeAttribute('caught-x')
      this.removeAttribute('caught-y')
    }
    this.hand.start(e, {
      absolute: true,
      press: () => { if (!pin) move(0,0); release() },
      move, undo: () => { if (this.owner === owner) this.put(x,y) },
      end: release,
    })
  }
  private readonly key = (e: KeyboardEvent) => {
    if (this.hand.escape(e)) return
    const d = arrowStep(e)
    if (!d || this.hand.active) return
    e.stopPropagation()
    e.preventDefault()
    this.tune(this.x + d[0]*this.step,this.y + d[1]*this.step)
  }
  protected override render() {
    return html`<div tabindex="0" role="group" aria-label=${this.label} style=${'--x:' + ((1+this.x)*50) + '%;--y:' + ((1-this.y)*50) + '%'}
      @pointerdown=${this.grab} @pointermove=${this.hand.move} @pointerup=${this.hand.end}
      @pointercancel=${this.hand.cancel} @lostpointercapture=${this.hand.cancel} @keydown=${this.key}>
      <span><slot></slot></span></div>`
  }
}
customElements.define('placement-pad', PlacementPad)
