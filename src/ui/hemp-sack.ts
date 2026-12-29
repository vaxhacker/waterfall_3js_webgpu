import { html, LitElement } from 'lit'
import { markFalls, markLeaf } from '@waterfallsim/studio/ui/hemp-mark'
import { signLetters } from '@waterfallsim/studio/ui/sign-letters'
import styles from './styles/growroom-prop.css'

/** A tied hemp sack, stamped in green ink. */
export class HempSack extends LitElement {
  static override styles = styles

  protected override render() {
    const body = 'M29 27C16 41 5 62 5 92C5 112 9 122 16 125C40 130 80 130 100 125C107 121 109 109 108 90C106 61 95 41 82 27Z'
    return html`<svg viewBox="0 0 112 132" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cloth" x2="1" y2=".25"><stop stop-color="#e2c58c"/><stop offset=".4" stop-color="#c79f62"/><stop offset="1" stop-color="#6d4a26"/></linearGradient>
        <pattern id="weave" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(3)">
          <path d="M0 .7H3M.7 0V3" stroke="#5b3a17" stroke-opacity=".34" stroke-width=".8"/><path d="M0 2H3M2 0V3" stroke="#fff0c8" stroke-opacity=".2" stroke-width=".7"/>
        </pattern>
      </defs>
      <ellipse cx="60" cy="126" rx="58" ry="6" fill="#0008"/>
      <path d="M31 25C25 14 24 7 22 3C34 8 41 1 51 5C61 0 70 8 87 3C83 11 84 17 80 25Z" fill="url(#cloth)"/>
      <path d="M31 25C25 14 24 7 22 3C34 8 41 1 51 5C61 0 70 8 87 3C83 11 84 17 80 25Z" fill="url(#weave)"/>
      <path d=${body} fill="url(#cloth)"/><path d=${body} fill="url(#weave)"/>
      <path d="M36 29C28 47 19 66 19 88M75 29C82 45 92 62 93 87M50 31C48 39 45 47 43 52M62 31C64 38 67 44 70 49M12 112Q30 120 50 119M100 104Q92 116 74 120" fill="none" stroke="#5b3a17" stroke-opacity=".45" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M28 25Q55 34 83 25" fill="none" stroke="#7a5226" stroke-width="5" stroke-linecap="round"/>
      <path d="M28 24Q55 32 83 24M70 29Q82 36 77 49M68 29Q74 40 66 47" fill="none" stroke="#f0dca9" stroke-width="2" stroke-linecap="round"/>
      <g fill="#1c4a36" opacity=".86" transform="rotate(-1.5 56 84)">
        ${signLetters('WATERFALL CO.', 56, 55, 7)}
        <g transform="translate(35 60) scale(.35)"><path transform="translate(60 66) scale(1.12)" d=${markLeaf}/><path d=${markFalls}/></g>
        ${signLetters('HEMP', 56, 101, 14)}
      </g>
    </svg>`
  }
}
customElements.define('hemp-sack', HempSack)
