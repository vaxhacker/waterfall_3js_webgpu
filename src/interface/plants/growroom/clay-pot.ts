import { html, LitElement } from 'lit'
import styles from './styles/growroom-prop.css'

/** A terracotta pot with moist soil, open at the top for a drawn plant. */
export class ClayPot extends LitElement {
  static override styles = styles

  protected override render() {
    return html`<svg viewBox="0 0 120 78" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="clay" x2="1"><stop stop-color="#b4562f"/><stop offset=".26" stop-color="#ef9a63"/><stop offset=".55" stop-color="#bb5a30"/><stop offset="1" stop-color="#4b1c0f"/></linearGradient>
        <linearGradient id="damp" x2="0" y2="1"><stop stop-color="#3b140a" stop-opacity=".55"/><stop offset=".3" stop-color="#3b140a" stop-opacity="0"/><stop offset=".8" stop-color="#e9d5bb" stop-opacity=".16"/><stop offset="1" stop-color="#2c100a" stop-opacity=".5"/></linearGradient>
      </defs>
      <ellipse cx="64" cy="75" rx="52" ry="4.5" fill="#0008"/>
      <path d="M12 22H108L95 72Q60 80 25 72Z" fill="url(#clay)"/><path d="M12 22H108L95 72Q60 80 25 72Z" fill="url(#damp)"/>
      <ellipse cx="60" cy="9" rx="56" ry="8" fill="#6d2c17"/>
      <ellipse cx="60" cy="10" rx="50" ry="6" fill="#1b120c"/>
      <path d="M17 11Q22 6 31 8T47 6 62 8 79 6 93 8 103 11Q60 17 17 11Z" fill="#33231a"/>
      <g fill="#d9d0b8" opacity=".75"><circle cx="33" cy="10" r="1.3"/><circle cx="47" cy="8.6" r=".9"/><circle cx="76" cy="9.4" r="1.4"/><circle cx="89" cy="10" r="1"/><circle cx="66" cy="11.4" r=".9"/></g>
      <path d="M4 9C4 13.4 29 17 60 17S116 13.4 116 9V21C116 27 92 31 60 31S4 27 4 21Z" fill="url(#clay)"/>
      <path d="M4 9.6C5 14 30 17.6 60 17.6S115 14 116 9.6" fill="none" stroke="#ffc897" stroke-opacity=".75" stroke-width="1.4"/>
      <path d="M22 37Q25 55 32 69" fill="none" stroke="#ffd7ae" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
    </svg>`
  }
}
customElements.define('clay-pot', ClayPot)
