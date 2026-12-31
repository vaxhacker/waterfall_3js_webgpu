import { css, html, LitElement } from 'lit'
import { loadPicture } from '@waterfallmusic/sdk/page-picture'

/** Frosted glass over the picture behind the page, drawn once. A backdrop
 * filter would blur again on every frame that something on the glass moves.
 * The picture has to fill the window, centred, as a desktop picture does.
 * @cssprop --glass-tint The colour of the glass over the frosted picture.
 */
export class StillGlass extends LitElement {
  static override properties = { picture: {} }
  /** The address of the picture behind the page. */
  declare picture: string | undefined
  private readonly size = new ResizeObserver(() => void this.paint())
  private readonly moved = () => void this.paint()

  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
    window.addEventListener('resize', this.moved)
  }
  override disconnectedCallback() {
    this.size.disconnect()
    window.removeEventListener('resize', this.moved)
    super.disconnectedCallback()
  }
  protected override updated() {
    void this.paint()
  }
  async paint() {
    const { picture } = this
    const image = picture ? await loadPicture(picture) : undefined
    await this.updateComplete
    const box = this.getBoundingClientRect()
    if (!box.width || picture !== this.picture) return
    const canvas = this.renderRoot.querySelector('canvas')!
    if (!image) {
      // No picture, or none that can be drawn. A new width wipes the last one.
      canvas.width = 0
      return
    }
    const g = canvas.getContext('2d')!
    // A copy at 1/26 of the size, stretched again, is the frost.
    const small = document.createElement('canvas')
    const s = small.getContext('2d')!
    const k = Math.max(innerWidth / image.naturalWidth, innerHeight / image.naturalHeight)
    const [w, h] = [image.naturalWidth * k, image.naturalHeight * k]
    small.width = Math.ceil(box.width / 26)
    small.height = Math.ceil(box.height / 26) + 1
    s.imageSmoothingQuality = g.imageSmoothingQuality = 'high'
    s.drawImage(
      image,
      ((innerWidth - w) / 2 - box.left) / 26,
      ((innerHeight - h) / 2 - box.top) / 26,
      w / 26,
      h / 26,
    )
    canvas.width = Math.ceil(box.width / 4)
    canvas.height = Math.ceil(box.height / 4)
    g.drawImage(small, 0, 0, canvas.width, canvas.height)
    g.globalCompositeOperation = 'overlay'
    g.globalAlpha = 0.6
    g.drawImage(small, 0, 0, canvas.width, canvas.height)
  }
  protected override render() {
    return html`<canvas aria-hidden="true"></canvas>`
  }
  static override styles = css`
    :host {
      display: block;
      position: relative;
      overflow: hidden;
      background: #04262b;
    }
    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    :host::after {
      content: '';
      position: absolute;
      inset: 0;
      background: var(--glass-tint, linear-gradient(#0a464a99, #04262bc9 44%, #021519eb));
    }
    /* A plain sheet in the page's own colour. No picture shows behind text there. */
    @media (forced-colors: active) {
      :host {
        background: Canvas;
      }
      canvas,
      :host::after {
        display: none;
      }
    }
  `
}

if (!customElements.get('still-glass')) customElements.define('still-glass', StillGlass)
