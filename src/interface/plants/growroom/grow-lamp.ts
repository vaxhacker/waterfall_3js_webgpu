import { html, LitElement } from 'lit'
import styles from './styles/growroom-prop.css'

/** An enamel lamp on a cord. The glow is part of the lamp, so it moves with it. */
export class GrowLamp extends LitElement {
  static override styles = styles

  protected override render() {
    return html`<svg viewBox="0 0 100 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="enamel" x2="1"><stop stop-color="#1b5c50"/><stop offset=".28" stop-color="#a9dcc2"/><stop offset=".5" stop-color="#2c7768"/><stop offset="1" stop-color="#082b28"/></linearGradient>
        <radialGradient id="bulb"><stop stop-color="#fffdf0"/><stop offset=".22" stop-color="#ffe6a6" stop-opacity=".9"/><stop offset="1" stop-color="#ffcf73" stop-opacity="0"/></radialGradient>
      </defs>
      <path d="M50-60V12" stroke="#071f1d" stroke-width="3"/>
      <ellipse cx="50" cy="52" rx="74" ry="34" fill="url(#bulb)" opacity=".75"/>
      <path d="M41 11H59L62 22Q88 30 97 48Q50 58 3 48Q12 30 38 22Z" fill="url(#enamel)"/>
      <path d="M41 11H59L60 15H40Z" fill="#d3a659"/>
      <path d="M12 41Q22 28 41 24" fill="none" stroke="#effff4" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="50" cy="48.6" rx="45" ry="5" fill="#fff4cf"/><ellipse cx="50" cy="48.6" rx="26" ry="2.7" fill="#fff"/>
    </svg>`
  }
}
customElements.define('grow-lamp', GrowLamp)
