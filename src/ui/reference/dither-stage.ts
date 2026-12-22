import { html, LitElement } from 'lit'
import styles from '../styles/dither-stage.css'
import { paintDither } from './dither'
import { tileNoise } from './noise'
import { mix } from './relief'

export type Shade = readonly [r: number, g: number, b: number]

/** A backdrop that runs between four corner colors, dithered to a few levels
 * a channel. It is painted once for each size. */
export class DitherStage extends LitElement {
  static override styles = styles
  static override properties = { corners: { attribute: false } }
  /** Upper left, upper right, lower left, lower right. */
  declare corners: readonly [Shade, Shade, Shade, Shade]
  private readonly resize = new ResizeObserver(() => this.draw())

  constructor() {
    super()
    this.corners = [[18, 34, 122], [10, 92, 128], [8, 74, 96], [70, 34, 118]]
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.resize.disconnect()
  }
  private draw() {
    const canvas = this.renderRoot.querySelector('canvas')
    const { clientWidth: width, clientHeight: height } = this
    if (!canvas || !width || !height || (canvas.width === width && canvas.height === height)) return
    const noise = tileNoise(389)
    const [a, b, c, d] = this.corners
    paintDither(canvas, width, height, 7, (u, v, rgb) => {
      // Slow ripples, as light falls through water.
      const swell = noise((u * width) / 900 % 1, (v * height) / 620 % 1, 5, 9, 3) - 0.5
      const lift = 1 + swell * 0.55
      for (let k = 0; k < 3; k++) rgb[k] = mix(mix(a[k]!, b[k]!, u), mix(c[k]!, d[k]!, u), v) * lift
    })
  }
  protected override updated() {
    this.draw()
  }
  protected override render() {
    return html`<canvas aria-hidden="true"></canvas><slot></slot>`
  }
}
customElements.define('dither-stage', DitherStage)
