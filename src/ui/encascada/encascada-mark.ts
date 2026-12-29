import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, LitElement, nothing } from 'lit'
import styles from '../styles/encascada-mark.css'

/** The Encascada mark: an E built from three rock ledges, with one river
 * stepping down them. `named` sets the name beside it. The water runs while
 * `flowing` is set and motion is welcome. */
export class EncascadaMark extends LitElement {
  static override styles = styles
  static override properties = {
    named: { type: Boolean, reflect: true }, flowing: { type: Boolean, reflect: true },
  }
  declare named: boolean
  declare flowing: boolean

  constructor() {
    super()
    this.named = this.flowing = false
  }
  protected override render() {
    return html`<svg viewBox="0 0 64 64" role=${this.named ? 'presentation' : 'img'} aria-label=${this.named ? nothing : appTitles.encascada} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#17616a"/><stop offset="1" stop-color="#062630"/></linearGradient>
        <linearGradient id="water" x2="0" y2="1"><stop stop-color="#e9fff8"/><stop offset="1" stop-color="#62cfd0"/></linearGradient>
        <clipPath id="plate"><rect x="2" y="2" width="60" height="60" rx="7"/></clipPath>
      </defs>
      <g clip-path="url(#plate)">
        <rect width="64" height="64" fill="url(#sky)"/>
        <circle cx="48" cy="17" r="8" fill="#ffb35e"/>
        <path fill="#fff1c7" d="M11 13H31V20H21V28H40V35H21V44H50V52H11Z"/>
        <path fill="#c9ab69" d="M11 49.5H50V52H11ZM21 33H40V35H21ZM21 18H31V20H21Z"/>
        <path fill="none" stroke="url(#water)" stroke-width="7" stroke-linejoin="round" d="M4 11.500H30Q34.500 11.500 34.500 16V26.500H39Q43.500 26.500 43.500 31V42.500H49Q53.500 42.500 53.500 47V66"/>
        <path class="strand" d="M4 10.500H31Q36 10.500 36 15V25.500H40Q45 25.500 45 30V41.500H50Q55 41.500 55 46V66"/>
        <path class="strand late" d="M4 13H29.500Q33 13 33 17V28H38.500Q42 28 42 32V44H48.500Q52 44 52 48V66"/>
      </g>
      <rect x="2.750" y="2.750" width="58.500" height="58.500" rx="6.500" fill="none" stroke="#edcc86" stroke-width="1.500"/>
    </svg>${this.named ? html`<span>Encascada</span>` : nothing}`
  }
}
customElements.define('encascada-mark', EncascadaMark)
