import { html, LitElement } from 'lit'
import { rockMaterialNames, rockMaterials, type RockMaterial } from '../sim/placed-rocks'
import { rockHints, rockShapes, type RockShape } from '../sim/rock-shapes'
import { emit } from './events'
import './rock-picture'
import styles from './styles/rock-shelf.css'

export interface ShapeDrag { shape: RockShape; x: number; y: number; stage: 'move' | 'drop' | 'cancel' }

/** A stone of its own for each shape on the shelf, so that they are easy to
 * tell apart. The marked shape shows the stone it will really have. */
const samples: Readonly<Record<RockShape, RockMaterial>> = {
  Pebble: 'Slate', Disc: 'Sandstone', Oval: 'Marble', Wedge: 'Lava rock', Tile: 'Mossy basalt', Cobble: 'Sandstone', Ledge: 'Slate', Dome: 'Mossy basalt',
} as Record<RockShape, RockMaterial>

/** Every shape to grab and every stone to cut it from.
 * @fires shape-pick when a shape is tapped
 * @fires shape-drag while one is dragged off the shelf, in screen pixels
 * @fires material-pick with the name of a stone */
export class RockShelf extends LitElement {
  static override styles = styles
  static override properties = { shape: {}, material: {}, full: { type: Boolean } }
  /** The shape to mark, if any. */
  declare shape?: RockShape | undefined
  declare material: RockMaterial
  /** No room for another rock. */
  declare full: boolean
  private drag: { shape: RockShape; id: number; x: number; y: number; away: boolean } | undefined
  private dragged = false

  constructor() {
    super()
    this.material = 'Slate'
    this.full = false
  }
  private readonly grab = (event: PointerEvent) => {
    const button = event.currentTarget as HTMLElement
    this.dragged = false
    if (event.button || this.full) return
    button.setPointerCapture(event.pointerId)
    this.drag = { shape: button.dataset.shape as RockShape, id: event.pointerId, x: event.clientX, y: event.clientY, away: false }
  }
  private readonly pull = (event: PointerEvent) => {
    const { drag } = this
    if (drag?.id !== event.pointerId) return
    if (!drag.away && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 7) return
    drag.away = this.dragged = true
    this.tell(event, 'move')
  }
  private readonly release = (event: PointerEvent) => {
    if (this.drag?.id !== event.pointerId) return
    if (this.drag.away) this.tell(event, event.type === 'pointerup' ? 'drop' : 'cancel')
    this.drag = undefined
  }
  private tell(event: PointerEvent, stage: ShapeDrag['stage']) {
    emit(this, 'shape-drag', { shape: this.drag!.shape, x: event.clientX, y: event.clientY, stage } satisfies ShapeDrag)
  }
  private readonly tap = (event: Event) => {
    // The click that ends a drag is not a tap.
    if (!this.dragged) emit(this, 'shape-pick', (event.currentTarget as HTMLElement).dataset.shape as RockShape)
    this.dragged = false
  }

  protected override render() {
    const { bounce } = rockMaterials[this.material]
    return html`<div class="shapes" role="group" aria-label="Rock shapes">
        ${rockShapes.map(shape => html`<button type="button" data-shape=${shape} aria-pressed=${shape === this.shape}
          title=${rockHints[shape]} aria-description=${`${rockHints[shape]} Drag it onto the falls, or choose it and then tap the falls.`}
          @pointerdown=${this.grab} @pointermove=${this.pull} @pointerup=${this.release} @pointercancel=${this.release} @click=${this.tap}>
          <rock-picture .shape=${shape} .material=${shape === this.shape ? this.material : samples[shape]}></rock-picture><span>${shape}</span></button>`)}
      </div>
      <div class="stones"><div class="balls" role="group" aria-label="Stone">
        ${rockMaterialNames.map(name => html`<button type="button" style=${`--stone:${rockMaterials[name].color}`} data-material=${name}
          aria-pressed=${name === this.material} aria-label=${`${name}, bounces ${Math.round(rockMaterials[name].bounce * 100)}%`} title=${name}
          @click=${() => emit(this, 'material-pick', name)}></button>`)}</div>
        <p><b>${this.material}</b> <span>bounces ${Math.round(bounce * 100)}%</span></p></div>`
  }
}
customElements.define('rock-shelf', RockShelf)
