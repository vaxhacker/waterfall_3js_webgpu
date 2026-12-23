import { LitElement, html } from 'lit'
import { paintSlab } from './rock-painter'
import styles from './styles/stone-slab.css'

/** A slab of black rock for controls to be cut into. It is painted again
 * only when its size changes. */
export class StoneSlab extends LitElement {
  static override styles = styles
  private timer = 0
  private readonly watch = new ResizeObserver(() => {
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => this.paint(), 60)
  })
  override connectedCallback() {
    super.connectedCallback()
    this.watch.observe(this)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.watch.disconnect()
    clearTimeout(this.timer)
  }
  private paint() {
    const { width, height } = this.getBoundingClientRect(), canvas = this.renderRoot.querySelector('canvas')
    if (canvas && width > 40 && height > 20) paintSlab(canvas, width, height, Math.min(2, devicePixelRatio || 1), width < 510 ? .72 : 1)
  }
  protected override render() {
    return html`<canvas aria-hidden="true"></canvas><slot></slot>`
  }
}
customElements.define('stone-slab', StoneSlab)
