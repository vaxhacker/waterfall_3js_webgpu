import { html, LitElement } from 'lit'
import styles from '../styles/title-strip.css'
import { paintMasthead, wordmark } from './pictures/masthead'

/** The painted heading of the encyclopedia. Drawn once for each size. */
export class TitleStrip extends LitElement {
  static override styles = styles
  private readonly resize = new ResizeObserver(() => this.draw())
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
    if (!canvas || !width || !height) return
    const density = Math.min(2, devicePixelRatio)
    const w = Math.round(width * density)
    const h = Math.round(height * density)
    if (canvas.width === w && canvas.height === h) return
    canvas.width = w
    canvas.height = h
    const c = canvas.getContext('2d')
    if (!c) return
    c.scale(density, density)
    paintMasthead(c, width, height)
  }
  protected override render() {
    return html`<canvas role="img" aria-label=${`${wordmark}. The illustrated encyclopedia of waterfalls`}></canvas>`
  }
}
customElements.define('title-strip', TitleStrip)
