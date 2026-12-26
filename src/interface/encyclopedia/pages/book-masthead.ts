import { html, LitElement } from 'lit'
import { brand } from '../../brand'
import type { Ink } from '../reference/brush'
import styles from '../styles/book-masthead.css'
import { broadFall, columnWall, melt, tallFall } from './pictures/montage'
import '../company-seal'
import '../reference/figure-canvas'
import './encascada-mark'

const size = { width: 640, height: 116 } as const

/** Three falls side by side, each melting into the next. */
function paint(c: Ink) {
  const { width, height } = size
  const scene = (x: number, wide: number, up: number, tall: number, draw: (ink: Ink, w: number, h: number) => void) =>
    melt(c, { x, y: 0, width: wide, height, left: 0.34, right: x + wide < width ? 0.3 : 0 }, (ink, w) => {
      ink.translate(0, -tall * up)
      draw(ink, w, tall)
    })
  scene(0, 250, 0.09, 300, tallFall)
  scene(420, 220, 0.12, 250, (ink, w, h) => columnWall(ink, w, h, 7))
  scene(170, 310, 0.13, 210, broadFall)
}

/** The heading of the front page: the name, painted falls and the seal of
 * the company that publishes it. */
export class BookMasthead extends LitElement {
  static override styles = styles
  static override properties = { flowing: { type: Boolean } }
  declare flowing: boolean

  constructor() {
    super()
    this.flowing = false
  }
  protected override render() {
    return html`<header>
      <figure-canvas aria-hidden="true" .width=${size.width} .height=${size.height} .paint=${paint}></figure-canvas>
      <div>
        <encascada-mark named .flowing=${this.flowing}></encascada-mark>
        <p>The illustrated encyclopedia of waterfalls</p>
        <small>Published by ${brand.company}</small>
      </div>
      <company-seal></company-seal>
    </header>`
  }
}
customElements.define('book-masthead', BookMasthead)
