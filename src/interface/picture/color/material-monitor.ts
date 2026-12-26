import { html, LitElement, type PropertyValues } from 'lit'
import type { ScopeFeed } from './color-scope'
import styles from './styles/material-monitor.css'

/** Shares the meter's 192×112 sample. Paused, folded and backgrounded
 * views never start a second render loop. */
export class MaterialMonitor extends LitElement {
  static override properties = { feed: { attribute: false } }
  static override styles = [styles]
  declare feed?: ScopeFeed
  private current: ScopeFeed | undefined

  override connectedCallback() {
    super.connectedCallback()
    this.attach(this.feed)
  }

  override disconnectedCallback() {
    this.attach()
    super.disconnectedCallback()
  }

  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('feed')) this.attach(this.feed)
    this.draw()
  }

  private attach(feed?: ScopeFeed) {
    if (this.current === feed) return
    this.current?.removeEventListener('reading', this.draw)
    this.current = feed
    feed?.addEventListener('reading', this.draw)
    this.draw()
  }

  private readonly draw = () => {
    const canvas = this.renderRoot?.querySelector('canvas')
    if (!canvas) return
    const image = this.current?.reading?.image
    if (!image) {
      if (!this.current?.reading) canvas.hidden = true
      return
    }
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) return
    const frame = context.createImageData(192, 112)
    frame.data.set(image.pixels)
    context.putImageData(frame, 0, 0)
    canvas.style.aspectRatio = String(image.aspect)
    canvas.hidden = false
  }

  protected override render() {
    return html`<canvas width="192" height="112" hidden role="img" aria-label="Live color before film and lens effects"></canvas>`
  }
}
customElements.define('material-monitor', MaterialMonitor)
