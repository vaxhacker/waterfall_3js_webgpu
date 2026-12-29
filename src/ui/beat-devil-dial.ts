import { html, svg } from 'lit'
import { signs } from '@waterfallsim/studio/scene/beat-devil-design'
import { beatDevilApp } from '@waterfallsim/studio/ui/beat-devil-app'
import { MoodDial } from '@waterfallsim/studio/ui/mood-dial'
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
// accessible range input. Only the pointer rotates.
class BeatDevilDial extends MoodDial {
  static override styles = [...super.styles, ...styles]
  protected override face(live: number) {
    return html`<svg class="wheel" viewBox="-196 -196 392 392" aria-hidden="true">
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
          <text transform="translate(0 183) rotate(${a > 90 && a < 270 ? 180 : 0})">${signs[i]![0]}</text>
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
      <g fill="none" stroke="url(#brass)" stroke-linecap="round" stroke-linejoin="round">
        <circle r="64" stroke-width="1.6"/>
        <path d=${beatDevilApp.glyph} transform="scale(5) translate(-12 -12)" stroke-width=".8"/>
      </g>
      <g transform="rotate(${360 * this.value / marks.length})">
        <path d="M0 118L-9 89 0 73 9 89Z" fill="#ff592c" stroke="#ffdc98" stroke-width="2"/>
        <path d="M0 112V85" stroke="#fff4c9" stroke-width="2"/>
      </g>
    </svg>`
  }
}
customElements.define('beat-devil-dial', BeatDevilDial)
