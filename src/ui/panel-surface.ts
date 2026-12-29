import { html, LitElement, nothing } from 'lit'
import type { Wallpaper } from '@waterfallsim/studio/scene/macro-look'
import { Density } from '@waterfallsim/studio/ui/hardware/density'
import { grain } from '@waterfallsim/studio/ui/hardware/grain'
import { isPainted, paint } from '@waterfallsim/studio/ui/hardware/scenery'
import looks from './styles/panel-looks.css'
import styles from './styles/panel-surface.css'

/** The texture each material has, down to single pixels of the screen. */
export const texture = (kind: Wallpaper | undefined) =>
  !kind || kind === 'Plain' || isPainted(kind) ? 'none'
    : grain(kind === 'Champagne' ? 'brushed' : 'painted', Math.min(3, devicePixelRatio))

/** What a panel is made of. It fills the space behind its content and hands
 * down the colours for print, keys, fields and lights. What is in its `bar` slot
 * keeps the theme of the window for the lists and menus that open from it. */
export class PanelSurface extends LitElement {
  static override styles = [looks, styles]
  static override properties = { kind: { reflect: true } }
  declare kind: Wallpaper
  private readonly density = new Density(this)
  /** A picture is painted once for each size of the panel, before it shows. */
  private readonly size = new ResizeObserver(() => this.picture())
  private painted = ''

  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
  }
  override disconnectedCallback() {
    this.size.disconnect()
    super.disconnectedCallback()
  }
  private picture() {
    const canvas = this.renderRoot.querySelector('canvas'), { kind, clientWidth: w, clientHeight: h, density: { now } } = this
    if (!canvas || !w || !h) return
    const key = [kind, w, h, now].join('/')
    if (key === this.painted) return
    this.painted = key
    paint(canvas, kind, w, h, now)
  }
  protected override updated() {
    this.style.setProperty('--panel-grain', texture(this.kind))
    // The canvas can be a new, empty one.
    this.painted = ''
    // What stands on the panel may still be on its way, so measuring now could
    // paint for a size that never shows. Observing again always reports the
    // size of the finished layout, even one that ends up as it was.
    this.size.unobserve(this)
    this.size.observe(this)
  }
  protected override render() {
    return html`${isPainted(this.kind) ? html`<canvas aria-hidden="true"></canvas>` : nothing}<slot name="bar"></slot><slot></slot>`
  }
}
customElements.define('panel-surface', PanelSurface)
