import { html, LitElement, svg } from 'lit'
import { leafPath } from '@waterfallsim/studio/ui/growroom-leaf'
import styles from './styles/hemp-mark.css'

// The leaf shares its outline with the plants. Its stalk is the waterfall.
const leaf = { size: 48, width: 0.125, teeth: 7 }
const halves = ([-1, 1] as const).map(half => leafPath({ ...leaf, half }))
export const markLeaf = leafPath(leaf)
export const markFalls = 'M57 60H63C64 76 71 85 75 98H45C49 85 56 76 57 60Z'

/**
 * The hemp mark: the leaf stands on the lip of the falls in front of the sun.
 * Fine lines drop out below 40 pixels. `plain` prints it in the current color,
 * for a stencil or a stamp.
 */
export class HempMark extends LitElement {
  static override styles = styles
  static override properties = { plain: { type: Boolean, reflect: true } }
  declare plain?: boolean

  protected override render() {
    if (this.plain) return html`<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" stroke-width="5"/>
      <g fill="currentColor"><path transform="translate(60 66) scale(1.12)" d=${markLeaf}/><path d=${markFalls}/>
        <path d="M31 97Q38 92 45 97T60 97 75 97 89 97L84 103Q79 99 72 103T58 103 46 103 36 103Z"/></g>
    </svg>`
    return html`<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="disc"><circle cx="60" cy="60" r="53"/></clipPath>
        <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0f6a72"/><stop offset=".55" stop-color="#37b9b3"/><stop offset="1" stop-color="#b9ecd2"/></linearGradient>
        <linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffd27e"/><stop offset=".5" stop-color="#ffb35e"/><stop offset="1" stop-color="#f37848"/></linearGradient>
        <linearGradient id="fall" x2="0" y2="1"><stop stop-color="#e2f7b4"/><stop offset=".3" stop-color="#fffdf0"/><stop offset="1" stop-color="#bff4f2"/></linearGradient>
        <linearGradient id="ring" x2=".3" y2="1"><stop stop-color="#ffe9ae"/><stop offset=".45" stop-color="#d8a955"/><stop offset=".7" stop-color="#f6d592"/><stop offset="1" stop-color="#9a6b2c"/></linearGradient>
      </defs>
      <circle cx="60" cy="60" r="59" fill="#0a2931"/>
      <g clip-path="url(#disc)">
        <path fill="url(#sky)" d="M0 0H120V120H0Z"/>
        <circle cx="60" cy="45" r="30" fill="url(#sun)"/>
        <g class="fine" stroke="#fff1c7" stroke-width="1.6" stroke-linecap="round" opacity=".8">
          <path d="M9 40H27M6 46H20M96 34H112M99 40H110"/>
        </g>
        <path fill="#0c4951" d="M0 70L15 60 28 64 41 58 52 66 57 104H0ZM120 70L106 59 93 65 80 58 68 66 63 104H120Z"/>
        <path fill="#0a2931" d="M0 82L17 71 33 76 50 66H70L88 77 104 71 120 82V108H0Z"/>
        <path fill="#1b737b" d="M0 96H120V120H0Z"/>
        <path fill="url(#fall)" d=${markFalls}/>
        <g class="fine" fill="none" stroke="#37b9b3" stroke-width="1.5" stroke-linecap="round">
          <path d="M59 70Q58 82 53 95M61 72Q62 84 66 96M60 84V96"/>
        </g>
        <path fill="#fffdf0" d="M36 99Q38 92 45 95 49 89 55 94 60 88 65 94 71 89 75 95 82 92 84 99 60 105 36 99Z"/>
        <g class="fine" fill="none" stroke="#b9ecd2" stroke-width="1.8" stroke-linecap="round">
          <path d="M20 104Q30 100 40 104T60 104 80 104 100 104M34 110Q44 106 54 110T74 110 88 110"/>
        </g>
        <g class="leaf" stroke-linejoin="round">
          <path d=${markLeaf} fill="#0a2931" stroke="#0a2931" stroke-width="5"/>
          <path d=${halves[0]} fill="#d5ee7e"/><path d=${halves[1]} fill="#79c257"/>
          <g class="fine" stroke="#f8ffd0" stroke-width=".9" stroke-linecap="round">
            ${[[0, 43], [32, 39], [-32, 39], [66, 29], [-66, 29]].map(([angle, long]) => svg`<path transform=${`rotate(${angle})`} d=${`M0-3V-${long}`}/>`)}
          </g>
        </g>
      </g>
      <circle cx="60" cy="60" r="55" fill="none" stroke="url(#ring)" stroke-width="5"/>
      <circle class="fine" cx="60" cy="60" r="51.6" fill="none" stroke="#0a2931" stroke-width="1.4" opacity=".7"/>
    </svg>`
  }
}
customElements.define('hemp-mark', HempMark)
