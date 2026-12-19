import { LitElement, css, html, unsafeCSS } from 'lit'
import sheet from '../../renders/Gallery.webp'
import { presets } from '../sim/settings'
import thumbnail from './styles/thumbnail.css'

// Two pixels of bleed protection surround each 256 × 144 frame. The full
// catalog fits in a single decoded texture smaller than 4096 × 4096.
const columns = 15
const width = columns * 260
const height = Math.ceil(presets.length / columns) * 148

/** The scene library and tour picker share a single background. Embed it
 * directly for offline use, where it exceeds the CSS custom property limit. */
export class SceneThumb extends LitElement {
  static override properties = { index: { type: Number } }
  static override styles = [
    thumbnail,
    css`
      span {
        background-image: url('${unsafeCSS(sheet)}');
        background-size: ${(width / 256) * 100}% ${(height / 144) * 100}%;
      }
    `,
  ]
  declare index: number
  protected override render() {
    const x = ((this.index % columns) * 260 + 2) / (width - 256)
    const y = (Math.floor(this.index / columns) * 148 + 2) / (height - 144)
    return html`<span aria-hidden="true" style=${`background-position:${x * 100}% ${y * 100}%`}></span
      ><slot></slot>`
  }
}
customElements.define('scene-thumb', SceneThumb)
