import { html, LitElement } from 'lit'
import styles from '../styles/plate-frame.css'

export interface PlateSize {
  width: number
  height: number
  /** White margin above and below the picture for printed labels. */
  margin: number
}
/** Size of the printed plate, margins and all. */
export const plateHeight = ({ height, margin }: PlateSize) => height + 2 * margin

/** A picture printed on a white plate, with its caption underneath. The
 * overlay slot covers the margins too, so labels can sit outside the art. */
export class PlateFrame extends LitElement {
  static override styles = styles
  static override properties = { size: { attribute: false } }
  declare size: PlateSize

  constructor() {
    super()
    this.size = { width: 640, height: 400, margin: 0 }
  }
  protected override render() {
    const { width, height, margin } = this.size
    const tall = plateHeight(this.size)
    return html`<figure>
      <div class="plate" style=${`aspect-ratio:${width}/${tall}`}>
        <div class="art" style=${`top:${(100 * margin) / tall}%;height:${(100 * height) / tall}%`}><slot></slot></div>
        <slot name="over"></slot>
      </div>
      <figcaption><slot name="caption"></slot></figcaption>
    </figure>`
  }
}
customElements.define('plate-frame', PlateFrame)
