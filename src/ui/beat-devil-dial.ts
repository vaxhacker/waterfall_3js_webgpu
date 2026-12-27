import { html, svg } from 'lit'
import { MoodDial } from './mood-dial'
import styles from './styles/beat-devil-dial.css'

// Salt, Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn and Neptune.
// Engrave the marks directly so the positions never depend on a symbol font.
const marks = [
  'M-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0M-10 0H10',
  'M-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0M-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
  'M5-11a11 11 0 1 0 0 22Q-8 0 5-11Z',
  'M-6-12Q0-3 6-12M-6-2a6 6 0 1 0 12 0a6 6 0 1 0-12 0M0 4v8M-4 8H4',
  'M-7-4a7 7 0 1 0 14 0a7 7 0 1 0-14 0M0 3v9M-5 8H5',
  'M-11 3a8 8 0 1 0 16 0a8 8 0 1 0-16 0M3-3l8-8M3-11h8v8',
  'M-9-4C-12-14 9-13-8 5H10M5-10V11',
  'M-6-12V5Q-1-6 5-2C12 3 1 9 7 11M-11-7H0',
  'M-10-9Q-10 2 0 2T10-9M0-12V12M-5 8H5M-12-6L-10-10-7-7M7-7L10-10L12-6M-3-9L0-12L3-9',
]

// The inherited dial keeps pointer capture, cancellation, touch and the
// accessible range input. Only the pointer rotates, keeping the crest upright.
class BeatDevilDial extends MoodDial {
  static override styles = [...super.styles, ...styles]
  protected override face(live: number) {
    return html`<svg class="wheel" viewBox="-180 -180 360 360" aria-hidden="true">
      <defs>
        <linearGradient id="brass" x1="0" x2=".28" y2="1">
          <stop stop-color="#f7d99b"/><stop offset=".32" stop-color="#b67943"/>
          <stop offset=".53" stop-color="#f4c278"/><stop offset=".74" stop-color="#84502f"/><stop offset="1" stop-color="#dfaa65"/>
        </linearGradient>
        <radialGradient id="iron" cx=".38" cy=".23" r=".8">
          <stop stop-color="#51403b"/><stop offset=".5" stop-color="#271d1e"/><stop offset=".9" stop-color="#100e11"/><stop offset="1" stop-color="#362220"/>
        </radialGradient>
        <radialGradient id="coal">
          <stop stop-color="#401a13"/><stop offset="1" stop-color="#110d10"/>
        </radialGradient>
      </defs>
      <circle r="177" fill="#100d10" stroke="#98643d"/>
      <circle r="173" fill="none" stroke="#583725"/>
      <circle r="125" fill="url(#coal)" stroke="#705038"/>
      ${marks.map((d, i) => {
        const a = 360 * i / marks.length
        return svg`<g transform="rotate(${a})" class="sign" ?data-on=${live === i}>
          <path class="spoke" d="M49 133l5 16"/>
          <circle class="socket" cx="0" cy="149" r="20"/>
          <path class="glyph" transform="translate(0 149) rotate(${-a})" d=${d}/>
          <circle class="bulb" cy="121" r="3.4"/>
        </g>`
      })}
      <circle r="112" fill="url(#brass)" stroke="#180d09" stroke-width="4"/>
      <circle r="105" fill="#1a1213" stroke="#76482f" stroke-width="2"/>
      <circle r="101" fill="url(#iron)" stroke="#b37c4f"/>
      ${Array.from({length: 72}, (_, i) => svg`<path d=${i % 8 ? 'M0 91v6' : 'M0 85v13'}
        stroke=${i % 8 ? '#846143' : '#f4cc8b'} transform="rotate(${i * 5})"/>`)}
      <circle r="81" fill="url(#coal)" stroke="#95603d"/>
      <circle r="77" fill="none" stroke="#462a20"/>
      <g fill="none" stroke="#7d3826" stroke-width=".9">
        <path d="M0-73 63 36H-63Z M0 73 63-36H-63Z"/>
        <circle r="52"/>
      </g>
      <g fill="url(#brass)" stroke="#120d0e" stroke-width="2" stroke-linejoin="round">
        ${[1, -1].map(side => svg`<g transform="scale(${side} 1)">
          <path d="M11-26C43-26 51-46 47-62Q71-37 40-7L29-10Z"/>
          <path d="M25 1L62-14Q56 9 34 19Z"/>
        </g>`)}
        <path d="M0-32L16-27 30-31 39-11 31 8 33 22 16 33 10 50 0 61-10 50-16 33-33 22-31 8-39-11-30-31-16-27Z"/>
      </g>
      <g fill="#200f0d">
        <path d="M0-21L14-8 0-13-14-8ZM-34-10L-3 5-8 16-24 11ZM34-10L3 5 8 16 24 11Z"/>
        <path d="M0 3L7 23 0 20-7 23ZM-18 22Q0 33 18 22L6 39 0 51-6 39Z"/>
        <path d="M-30 15L-16 18-12 25ZM30 15L16 18 12 25Z"/>
      </g>
      <path class="eyes" d="M-25 0L-8 7Q-18 13-25 0M25 0L8 7Q18 13 25 0"/>
      <g transform="rotate(${360 * this.value / marks.length})">
        <path d="M0 118L-9 89 0 73 9 89Z" fill="#ff592c" stroke="#ffdc98" stroke-width="2"/>
        <path d="M0 112V85" stroke="#fff4c9" stroke-width="2"/>
      </g>
    </svg>`
  }
}
customElements.define('beat-devil-dial', BeatDevilDial)
