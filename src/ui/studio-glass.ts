import { html, LitElement, type PropertyValues } from 'lit'
import { GlassMonitor, type GlassFeed } from '../gpu/glass-monitor'
import { watchGlass } from './window-stack'
import style from './styles/studio-glass.css'

// Nonzero winding makes intersections a union. Trace clockwise, including
// boxes that extend beyond the viewport or have been dragged partly outside.
export function windowOutline({ left: x, top: y, right, bottom, width, height }: DOMRect, radius: number) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2))
  const corner = `A${r} ${r} 0 0 1 `
  return `M${x+r} ${y}H${right-r}${corner}${right} ${y+r}V${bottom-r}${corner}${right-r} ${bottom}` +
    `H${x+r}${corner}${x} ${bottom-r}V${y+r}${corner}${x+r} ${y}Z`
}

/** A single low-resolution layer between the waterfall and the windows.
 * Moving a window changes its clip, never the simulation or its frame size.
 * The capture, probe, magnifier and video feeds see only the original stage. */
class StudioGlass extends LitElement {
  static override styles = style
  static override properties = { watch: { attribute: false } }
  declare watch?: GlassFeed
  private readonly reduce = matchMedia('(prefers-reduced-transparency: reduce)')
  private unwatch?: () => void
  private unsubscribe?: () => void
  private monitor?: GlassMonitor
  private shape = ''

  override connectedCallback() {
    super.connectedCallback()
    this.reduce.addEventListener('change', this.connect)
    if (this.hasUpdated) this.connect()
  }

  override disconnectedCallback() {
    this.reduce.removeEventListener('change', this.connect)
    this.disconnect()
    super.disconnectedCallback()
  }

  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('watch')) this.connect()
  }

  private readonly connect = () => {
    this.disconnect()
    const root = this.parentNode
    if (this.watch && root instanceof ShadowRoot && !this.reduce.matches &&
        CSS.supports('clip-path', 'path("M0 0H1V1Z")')) {
      this.unwatch = watchGlass(root, this.layout)
    }
  }

  private disconnect() {
    this.unwatch?.()
    delete this.unwatch
    this.stop()
  }

  private stop() {
    this.removeAttribute('layered')
    if (!this.monitor) return
    this.unsubscribe?.()
    delete this.unsubscribe
    this.monitor.close()
    delete this.monitor
    this.removeAttribute('active')
  }

  private readonly layout = (windows: readonly DOMRect[], blur: number, radius: number) => {
    const vw = innerWidth, vh = innerHeight
    const boxes = windows.filter(b => b.right > 0 && b.left < vw && b.bottom > 0 && b.top < vh)
    if (!vw || !vh || !boxes.length || !this.watch || blur < 8) {
      this.stop()
      return
    }
    this.toggleAttribute('layered', boxes.some((box, i) => boxes.slice(i+1).some(other =>
      other.left < box.right && other.right > box.left && other.top < box.bottom && other.bottom > box.top)))
    const width = Math.max(1, Math.round(2 * vw / blur))
    const height = Math.max(1, Math.round(2 * vh / blur))
    // A stack often fits within the mixer. Keep this common case on
    // the compositor's native rounded-rectangle clip without a path mask.
    const bounds = boxes.filter((box, i) => !boxes.some((other, j) => i !== j &&
      other.left <= box.left && other.right >= box.right && other.top <= box.top && other.bottom >= box.bottom &&
      (i < j || other.width > box.width || other.height > box.height)))
    const single = bounds.length === 1 ? bounds[0] : undefined
    const shape = single
      ? `inset(${single.top}px ${vw-single.right}px ${vh-single.bottom}px ${single.left}px round ${radius}px)`
      : `path("${bounds.map(box => windowOutline(box, radius)).join('')}")`
    if (shape !== this.shape) {
      this.shape = shape
      this.style.clipPath = shape
    }
    this.monitor ??= new GlassMonitor(this.renderRoot.querySelector('canvas')!, ok => this.toggleAttribute('active', ok))
    // Preserve the original sample grid, even on a fractional CSS edge.
    const x = width / vw, y = height / vh
    const refresh = this.monitor.resize(width, height, {
      left: Math.min(...bounds.map(b => b.left)) * x,
      top: Math.min(...bounds.map(b => b.top)) * y,
      right: Math.max(...bounds.map(b => b.right)) * x,
      bottom: Math.max(...bounds.map(b => b.bottom)) * y,
    })
    if (!refresh) return bounds
    // Re-register to request a single fresh frame even while paused.
    this.unsubscribe?.()
    this.unsubscribe = this.watch(this.monitor)
    return bounds
  }

  protected override render() {
    return html`<canvas aria-hidden="true"></canvas>`
  }
}
customElements.define('studio-glass', StudioGlass)
