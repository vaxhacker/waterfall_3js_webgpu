import { html, LitElement } from 'lit'
import { emit } from './events'
import { PressDrag, snap } from './press-drag'
import styles from './styles/poppy-life.css'

/** Where each age begins on Bloom stage, in percent. */
const ages = [['Bud', 0], ['Flower', 30], ['Petals fall', 58], ['Green pod', 68], ['Dry pod', 90]] as const
/** Half the width of the band when the ages are fully mixed. */
const reach = 50
const inside = (value: number) => Math.min(100, Math.max(0, value))

/** The life of a poppy from bud to dry pod. A line marks the age of the field
 * and the band around it how far apart the stems are. The ends of the band
 * can be dragged. A slider laid over the strip moves the line. */
export class PoppyLife extends LitElement {
  static override styles = styles
  static override properties = { stage: { type: Number }, mixed: { type: Number }, set: { type: Number } }
  /** What the scene shows now, after automation. */
  declare stage: number
  declare mixed: number
  /** The value a drag starts from. */
  declare set: number
  private readonly pull = new PressDrag()

  private grab(event: PointerEvent, side: -1 | 1) {
    const start = this.set, width = this.renderRoot.querySelector('.strip')!.clientWidth
    const change = (value: number) => {
      const mixed = snap(value, 0, 100, 1)
      if (mixed !== this.set) emit(this, 'tune', { poppyAges: mixed })
    }
    this.pull.start(event, {
      axis: 'x',
      move: across => change(start + side * across / width * 100 * 100 / reach),
      undo: () => change(start),
    })
  }
  private end(side: -1 | 1) {
    const { pull } = this
    return html`<span class="end" data-side=${side} aria-hidden="true" data-tip="Drag to mix the ages of the stems."
      @pointerdown=${(e: PointerEvent) => this.grab(e, side)} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}></span>`
  }
  protected override render() {
    const { stage, mixed } = this, half = mixed / 100 * reach
    return html`<div class="strip" style=${`--at:${inside(stage)};--from:${inside(stage - half)};--to:${inside(stage + half)}`}>
        <slot></slot>
        <div class="veil"></div><div class="veil" data-side="1"></div><i></i>
        ${this.end(-1)}${this.end(1)}
      </div>
      <div class="names" aria-hidden="true">
        ${ages.map(([name, from], i) => html`<span ?data-now=${stage >= from && stage < (ages[i + 1]?.[1] ?? 101)}
          style=${`--from:${from};--to:${ages[i + 1]?.[1] ?? 100}`}>${name}</span>`)}
      </div>`
  }
}
customElements.define('poppy-life', PoppyLife)
