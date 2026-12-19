import { LitElement, css, html, nothing } from 'lit'
import type { Reading } from '../gpu/probe'
import { shared } from './shared'

class SceneProbe extends LitElement {
  static override properties = { reading: { attribute: false } }
  declare reading: Reading | undefined
  static override styles = [
    shared,
    css`
      :host {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 6;
      }
      section {
        position: absolute;
        padding: 9px 11px;
        display: grid;
        gap: 4px;
        width: 192px;
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        box-sizing: border-box;
        border-radius: 10px !important;
      }
      div {
        display: flex;
        align-items: center;
        gap: 7px;
      }
      i {
        width: 14px;
        height: 14px;
        border-radius: 4px;
        border: 1px solid #ffffff56;
      }
      span {
        margin-left: auto;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      small {
        font-size: 11px;
        color: var(--aqua);
      }
    `,
  ]
  protected override render() {
    const p = this.reading
    if (!p) return nothing
    const x = p.x * innerWidth,
      y = p.y * innerHeight
    const left = Math.max(6, x + 212 > innerWidth ? x - 208 : x + 16)
    const top = Math.max(6, y + 103 > innerHeight ? y - 98 : y + 14)
    return html`<section class="glass" style="left:${left}px;top:${top}px" aria-label="Scene probe">
      <div><i style="background:${p.hex}"></i><b>${p.hex}</b><span>${p.label}</span></div>
      <small>${p.detail}</small>${p.position}
    </section>`
  }
}
customElements.define('scene-probe', SceneProbe)
