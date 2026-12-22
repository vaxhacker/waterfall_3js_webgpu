import { html, LitElement } from 'lit'
import type { Wallpaper } from '../sim/macro-look'
import { grain } from './hardware/grain'
import looks from './styles/panel-looks.css'
import styles from './styles/panel-surface.css'

/** The texture each material has, down to single pixels of the screen. */
export const texture = (kind: Wallpaper | undefined) =>
  !kind || kind === 'Plain' ? 'none' : grain(kind === 'Champagne' ? 'brushed' : 'painted', Math.min(3, devicePixelRatio))

/** What a panel is made of. It fills the space behind its content and hands
 * down the colours for print, keys, fields and lights. */
export class PanelSurface extends LitElement {
  static override styles = [looks, styles]
  static override properties = { kind: { reflect: true } }
  declare kind: Wallpaper
  protected override updated() {
    this.style.setProperty('--panel-grain', texture(this.kind))
  }
  protected override render() {
    return html`<slot></slot>`
  }
}
customElements.define('panel-surface', PanelSurface)
