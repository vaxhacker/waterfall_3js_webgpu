import { LitElement, html } from 'lit'
import { loupePixels, tileSide, type Area, type ProbeTile } from '@waterfallsim/studio/scene/eyedropper'
import styles from './styles/probe-loupe.css'

/** One canvas for 121 cells. The source tile is immutable once mapped.
 * Changing the aperture only moves the outline over those same pixels. */
export class ProbeLoupe extends LitElement {
  static override properties = { tile: { attribute: false }, area: { type: Number } }
  static override styles = styles
  declare tile: ProbeTile
  declare area: Area

  protected override updated(changes: Map<PropertyKey, unknown>) {
    if (!changes.has('tile')) return
    const context = this.renderRoot.querySelector('canvas')!.getContext('2d')
    context?.putImageData(new ImageData(loupePixels(this.tile), tileSide), 0, 0)
  }

  protected override render() {
    const t = this.tile, r = (this.area - 1) / 2
    const pad = (n: number) => ((tileSide - 1) / 2 - Math.min(n, r)) * 100 / tileSide + '%'
    const inset = [t.y, t.width - 1 - t.x, t.height - 1 - t.y, t.x].map(pad).join(' ')
    return html`<canvas width=${tileSide} height=${tileSide}
      aria-label=${`${t.source} magnifier at pixel ${t.x}, ${t.y}`}></canvas>
      <div style=${'--pitch:' + 100 / tileSide + '%'}></div>
      <i style=${'inset:' + inset}></i>`
  }
}
customElements.define('probe-loupe', ProbeLoupe)
