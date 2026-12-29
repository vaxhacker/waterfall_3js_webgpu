import { html, LitElement } from 'lit'
import { boulderHints, boulderShapes, type BoulderShape } from '@waterfallsim/studio/scene/boulder-shapes'
import type { BoulderLayout } from '@waterfallsim/studio/ui/boulder-view'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './styles/boulder-shelf.css'

export interface ShapeGrab { shape: BoulderShape; event: PointerEvent }

/** The names under the five boulders on the ledge. Each covers its boulder,
 * which the falls draw.
 * @fires shape-grab when a pointer goes down on one, to drag it from there
 * @fires shape-tap when the keyboard or a screen reader presses one */
export class BoulderShelf extends LitElement {
  static override styles = styles
  static override properties = { layout: { attribute: false } }
  declare layout: BoulderLayout

  private grab(event: PointerEvent, shape: BoulderShape) {
    if (event.button) return
    // The boulder follows the pointer wherever it goes.
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    emit<ShapeGrab>(this, 'shape-grab', { shape, event })
  }
  protected override render() {
    if (!this.layout) return
    const { first, step, names, phone, falls: { floor } } = this.layout, top = floor - (phone ? 14 : 18)
    return html`<div role="group" aria-label="Boulders to add">${boulderShapes.map((shape, i) => html`<button type="button" data-shape=${shape}
      data-setting="rocks" aria-label=${`Add a ${shape.toLowerCase()} boulder`} title=${boulderHints[shape]}
      style="left:${first + step * (i - .5)}px;width:${step}px;top:${top}px;height:${names - top}px"
      @pointerdown=${(e: PointerEvent) => this.grab(e, shape)}
      @click=${(e: MouseEvent) => { if (!e.detail) emit(this, 'shape-tap', shape) }}><span>${shape}</span></button>`)}</div>`
  }
}
customElements.define('boulder-shelf', BoulderShelf)
