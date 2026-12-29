import { html, LitElement, svg } from 'lit'
import { markFalls, markLeaf } from '@waterfallsim/studio/ui/hemp-mark'
import { sequence } from '@waterfallsim/studio/ui/growroom-leaf'
import { signLetters } from '@waterfallsim/studio/ui/sign-letters'
import styles from './styles/growroom-prop.css'

const rand = sequence(31)
// Bare wood shows through where the stencil brush ran dry.
const worn = Array.from({ length: 70 }, () => [12 + rand() * 146, 16 + rand() * 66, 0.3 + rand() ** 3 * 2.2] as const)
const grain = Array.from({ length: 3 }, (_, row) => Array.from({ length: 6 }, (_, i) =>
  `M${8 + rand() * 60} ${11 + row * 27 + i * 3.6 + rand() * 2}q${20 + rand() * 20} ${rand() * 4 - 2} ${50 + rand() * 36} 0`).join('')).join('')

/** A slatted shipping crate with the brand stenciled across the boards. */
export class StencilCrate extends LitElement {
  static override styles = styles

  protected override render() {
    return html`<svg viewBox="0 0 170 98" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="wood" x2=".2" y2="1"><stop stop-color="#d9a866"/><stop offset=".55" stop-color="#a8743a"/><stop offset="1" stop-color="#6b4420"/></linearGradient>
        <linearGradient id="post" x2="1"><stop stop-color="#e2b676"/><stop offset="1" stop-color="#7a4f26"/></linearGradient>
        <mask id="dry"><path fill="#fff" d="M0 0H170V98H0Z"/>${worn.map(([x, y, r]) => svg`<circle cx=${x} cy=${y} r=${r} fill="#000"/>`)}</mask>
      </defs>
      <ellipse cx="88" cy="95" rx="88" ry="4.5" fill="#0008"/>
      <path d="M4 5H166V94H4Z" fill="#23140a"/>
      ${[7, 34, 61].map(y => svg`<path d=${`M3 ${y}H167V${y + 24.6}H3Z`} fill="url(#wood)"/><path d=${`M3 ${y}H167`} stroke="#ffe3ac" stroke-opacity=".5"/>`)}
      <path d=${grain} fill="none" stroke="#4d2d10" stroke-opacity=".36" stroke-width=".8" stroke-linecap="round"/>
      <g fill="#17302b" opacity=".88" mask="url(#dry)">
        ${signLetters('WATERFALL CO.', 85, 13.6, 12)}${signLetters('HEMP & HASH', 85, 40.6, 12)}
        <g transform="translate(69 63) scale(.2)"><path transform="translate(60 66) scale(1.6)" d=${markLeaf}/><path d=${markFalls}/></g>
        <path d="M22 73H62V75H22ZM100 73H148V75H100Z"/>
      </g>
      ${[1, 157].map(x => svg`<path d=${`M${x} 2H${x + 12}V95H${x}Z`} fill="url(#post)"/>
        ${[13, 27, 41, 54, 67, 81].map(y => svg`<circle cx=${x + (y & 2 ? 4 : 8)} cy=${y} r="1.3" fill="#3c2410"/>`)}`)}
    </svg>`
  }
}
customElements.define('stencil-crate', StencilCrate)
