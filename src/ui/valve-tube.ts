import { html, LitElement } from 'lit'
import styles from './styles/valve-tube.css'

/** A momentary model selector. The owner supplies the accessible name,
 * normalized heater level and click handler. No audio or polling here. */
export class ValveTube extends LitElement {
  static override styles = styles
  static override properties = { label: {}, heat: { type: Number } }
  declare label: string
  declare heat?: number

  protected override render() {
    const heat = Math.min(1, Math.max(0, this.heat || 0))
    return html`<button type="button" aria-label=${this.label} aria-haspopup="listbox"
      style=${`--heat:${heat}`}>
      <svg viewBox="0 0 48 80" aria-hidden="true">
        <defs>
          <linearGradient id="glass">
            <stop stop-color="#a9cbdb" stop-opacity=".5"/>
            <stop offset=".18" stop-color="#f4fcff" stop-opacity=".18"/>
            <stop offset=".47" stop-color="#10161e" stop-opacity=".2"/>
            <stop offset=".84" stop-color="#435063" stop-opacity=".4"/>
            <stop offset="1" stop-color="#dfebf0" stop-opacity=".7"/>
          </linearGradient>
          <linearGradient id="metal">
            <stop stop-color="#423c38"/><stop offset=".28" stop-color="#dbd4c3"/>
            <stop offset=".63" stop-color="#756852"/><stop offset="1" stop-color="#272423"/>
          </linearGradient>
          <radialGradient id="halo">
            <stop stop-color="#ffbf54"/><stop offset=".48" stop-color="#ff731e" stop-opacity=".76"/>
            <stop offset="1" stop-color="#ff4200" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <path d="M14 69v8m7-8v9m6-9v9m7-9v8" stroke="#cfb584" stroke-width="3"/>
        <path d="M6 61V23Q6 9 18 8Q22 8 24 3Q26 8 30 8Q42 9 42 23V61Q42 69 24 69T6 61Z"
          fill="url(#glass)" stroke="#b8c4cd" stroke-width="1.2"/>
        <path d="M14 61V18m20 0v43M10 23h28M10 54h28" stroke="#ac9a7f" stroke-width="2"/>
        <path d="M16 25h16v27H16Z" fill="#100e0f"/>
        <path d="M20 59V27h8v32" stroke="#6a4b37" stroke-width="3" fill="none"/>
        <g class="heater">
          <ellipse cx="24" cy="39" rx="24" ry="38" fill="url(#halo)"/>
          <path d="M20 58V27h8v31" fill="none" stroke="#fff4ac" stroke-width="3"/>
          <path d="M13 23h22M13 54h22" stroke="#ffcd7c" stroke-width="2"/>
        </g>
        <path d="M15 29h18M15 34h18M15 39h18M15 44h18M15 49h18" stroke="#503524" stroke-width="1.6"/>
        <path d="M10 44V23Q10 14 18 13M38 20v12" fill="none" stroke="#faffff" stroke-opacity=".67"
          stroke-width="2.4" stroke-linecap="round"/>
        <rect x="6" y="60" width="36" height="11" rx="3" fill="url(#metal)"/>
        <path d="M6 63h36M6 68h36" stroke="#201b18" stroke-width="2"/>
      </svg>
    </button>`
  }
}
customElements.define('valve-tube', ValveTube)
