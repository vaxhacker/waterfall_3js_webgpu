import { html, LitElement } from 'lit'
import { Detent } from '../../placement/feel'
import { arrowStep, PressDrag, snap } from '../press-drag'
import styles from './dial.css'

/** Relative rotary control. Drag across or up without hitting a narrow arc.
 * The host owns the value and can refuse a move that doesn't fit. */
export class PlacementDial extends LitElement {
  static override styles = styles
  static override properties = {
    value: { type: Number }, min: { type: Number }, max: { type: Number }, step: { type: Number },
    notch: { type: Number }, label: {}, unit: {}, owner: { attribute: false }, turn: { attribute: false },
  }
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  declare notch: number
  declare label: string
  declare unit?: string
  declare owner?: object
  declare turn: (value: number) => boolean | void
  private readonly drag = new PressDrag()
  override disconnectedCallback() {
    this.drag.drop()
    super.disconnectedCallback()
  }
  private readonly grab = (event: PointerEvent) => {
    const start = this.value, owner = this.owner, stop = new Detent()
    this.drag.start(event, {
      move: (x,y) => {
        if (this.owner !== owner) return this.drag.drop()
        const v = start + (x - y) / 180 * (this.max - this.min)
        const held = stop.turn(v, this.notch, this.notch * .11)
        const accepted = this.turn(snap(held, this.min, this.max, this.step))
        this.toggleAttribute('caught', stop.caught && accepted !== false)
      },
      undo: () => { if (this.owner === owner) this.turn(start) },
      end: () => this.removeAttribute('caught'),
    })
  }
  private readonly key = (e: KeyboardEvent) => {
    if (this.drag.escape(e)) return
    const dir = arrowStep(e)
    const v = dir ? this.value + (dir[0] || dir[1]) * this.step :
      e.key === 'Home' ? this.min : e.key === 'End' ? this.max : undefined
    if (v === undefined) return
    e.stopPropagation()
    e.preventDefault()
    this.turn(snap(v, this.min, this.max, this.step))
  }
  protected override render() {
    const deg = -148 + 296 * (this.value - this.min) / (this.max - this.min)
    return html`<div class="wheel" role="slider" tabindex="0" aria-label=${this.label} aria-valuemin=${this.min}
      aria-valuemax=${this.max} aria-valuenow=${this.value} aria-valuetext=${this.value + (this.unit ?? '')}
      style=${'--angle:' + deg + 'deg'} @pointerdown=${this.grab} @pointermove=${this.drag.move}
      @pointerup=${this.drag.end} @lostpointercapture=${this.drag.cancel} @pointercancel=${this.drag.cancel} @keydown=${this.key}>
      <i></i></div><span>${this.label}</span>`
  }
}
customElements.define('placement-dial', PlacementDial)
