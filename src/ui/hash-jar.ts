import { html, LitElement, svg } from 'lit'
import { markLeaf } from '@waterfallsim/studio/ui/hemp-mark'
import { signLetters } from '@waterfallsim/studio/ui/sign-letters'
import styles from './styles/growroom-prop.css'

const balls = [[25, 101], [43, 104], [61, 101], [18, 87], [35, 89], [53, 88], [68, 86], [27, 74], [45, 75], [62, 73], [36, 62], [53, 61]] as const

/** A clip-top jar of hash with the brand's paper label. */
export class HashJar extends LitElement {
  static override styles = styles

  protected override render() {
    return html`<svg viewBox="0 0 86 120" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="ball" cx=".34" cy=".26" r=".8"><stop stop-color="#d99a4e"/><stop offset=".45" stop-color="#8a4e20"/><stop offset="1" stop-color="#35190b"/></radialGradient>
        <linearGradient id="glass" x2="1"><stop stop-color="#e9fff4" stop-opacity=".62"/><stop offset=".13" stop-color="#d4fff0" stop-opacity=".1"/><stop offset=".8" stop-color="#8fd0bd" stop-opacity=".08"/><stop offset="1" stop-color="#d8fff0" stop-opacity=".42"/></linearGradient>
        <linearGradient id="lid" x2="1"><stop stop-color="#8c969a"/><stop offset=".2" stop-color="#fff"/><stop offset=".5" stop-color="#a9b4b4"/><stop offset="1" stop-color="#4a5658"/></linearGradient>
        <clipPath id="body"><path d="M13 27H73C80 32 82 38 82 45V106Q82 115 72 115H14Q4 115 4 106V45C4 38 6 32 13 27Z"/></clipPath>
      </defs>
      <ellipse cx="45" cy="115" rx="46" ry="5" fill="#0007"/>
      <g clip-path="url(#body)">
        <path d="M0 20H86V120H0Z" fill="#17302b" opacity=".72"/>
        ${balls.map(([x, y]) => svg`<circle cx=${x} cy=${y} r="11" fill="url(#ball)"/>`)}
        <path d="M0 20H86V120H0Z" fill="url(#glass)"/>
      </g>
      <g transform="rotate(-1.4 43 80)">
        <path d="M13 58H73V101H13Z" fill="#f3e4bf"/><path d="M13 58H73V101H13Z" fill="none" stroke="#1d4a3b" stroke-width="1.4" transform="translate(4.3 7.9) scale(.9)"/>
        <g fill="#1d4a3b">${signLetters('WATERFALL CO.', 43, 65, 4.1)}${signLetters('HASH', 43, 86, 9)}
          <path transform="translate(43 81) scale(.22)" d=${markLeaf}/></g>
      </g>
      <path d="M13 27H73C80 32 82 38 82 45V106Q82 115 72 115H14Q4 115 4 106V45C4 38 6 32 13 27Z" fill="none" stroke="#cdeee0" stroke-opacity=".5" stroke-width="1.3"/>
      <path d="M11 41Q8 60 10 97" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M12 21H74V28H12Z" fill="#c96f3d"/><path d="M12 25H74V28H12Z" fill="#7c3516"/>
      <path d="M10 10Q43 2 76 10V21H10Z" fill="url(#glass)" stroke="#d8f3e6" stroke-opacity=".6"/>
      <path d="M8 24V14Q8 6 18 5M78 24V14Q78 6 68 5M18 5H68M37 5V34H49V5M8 24H37M49 24H78" fill="none" stroke="url(#lid)" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`
  }
}
customElements.define('hash-jar', HashJar)
