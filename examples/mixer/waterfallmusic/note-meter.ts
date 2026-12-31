import { css, html, LitElement } from 'lit'

/** One level of note velocity, from 0 to 127. The owner sets `value` while the
 * song plays, and only a changed value draws. */
export class MusicNoteMeter extends LitElement {
  static override properties = { label: {}, value: { type: Number }, tone: { reflect: true } }
  static override styles = css`
    :host {
      display: block;
      min-width: 0;
      --glow: var(--lit, #7ce6cd);
    }
    :host([tone="out"]) {
      --glow: var(--accent, #ffc781);
    }
    div {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 6px;
      align-items: center;
      font: 600 11px / 1 monospace;
      color: var(--glow);
    }
    i {
      height: 8px;
      border-radius: 1px;
      background: linear-gradient(to right, var(--glow) var(--level), #30434680 var(--level));
      mask-image: repeating-linear-gradient(to right, #000 0 4px, transparent 4px 6px);
    }
    @media (pointer: coarse) {
      div {
        font-size: 12px;
      }
    }
    @media (forced-colors: active) {
      i {
        forced-color-adjust: none;
        background: linear-gradient(to right, CanvasText var(--level), GrayText var(--level));
      }
    }
  `
  declare label: string
  declare value: number
  /** `in` or `out`, in the colors of the mixer's velocity meter. */
  declare tone: 'in' | 'out'
  constructor() {
    super()
    this.label = ''
    this.value = 0
    this.tone = 'in'
  }
  protected override render() {
    const { label, value } = this
    return html`<div role="meter" aria-label=${label} aria-valuemin="0" aria-valuemax="127" aria-valuenow=${value}
      title=${label + ' · velocity'} style=${`--level:${(value * 100) / 127}%`}>
      <i></i><span aria-hidden="true">${String(value).padStart(3, '0')}</span></div>`
  }
}
if (!customElements.get('music-note-meter')) customElements.define('music-note-meter', MusicNoteMeter)
