import { html, LitElement, nothing, svg } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import styles from './styles/video-test-card.css'

const bars = ['#efefef', '#ebdd36', '#38d8e5', '#46db65', '#d146c8', '#e34436', '#394def', '#101519']
const greens = ['#c2cf57', '#c2cf57', '#88a93c', '#88a93c', '#345c34', '#345c34', '#172d2a', '#172d2a']
const chart = svg`<g id="chart">
  ${bars.map((color, i) => svg`<rect x=${20 * i} width="20" height="90" fill=${color}/>`)}
  <rect y="65" width="160" height="16" fill="url(#gray)"/>
  <rect y="81" width="160" height="9" fill="url(#pulse)"/>
  <g clip-path="url(#circle)">
    <rect width="160" height="90" fill="#e9edee"/>
    <rect y="20" width="160" height="12" fill="url(#pulse)"/>
    <rect y="34" width="160" height="22" fill="url(#rainbow)"/>
    <rect y="58" width="160" height="14" fill="url(#gray)"/>
    <path d="M80 0V90M0 45H160" stroke="#101519" stroke-width="1.5"/>
  </g>
  <circle cx="80" cy="45" r="38" stroke="#0b1218" stroke-width="1.5" fill="none"/>
  <path d="M4 15V4H15M145 4H156V15M4 75V86H15M145 86H156V75" stroke="white" fill="none"/>
</g>`

/** A small illustrated format key. Only the adjacent live monitor samples
 * the stage. Strength and block size can move without a second GPU feed. */
class VideoTestCard extends LitElement {
  static override properties = { format: {}, strength: { type: Number }, block: { type: Number } }
  static override styles = styles
  declare format: Settings['filter']
  declare strength: number
  declare block: number

  private example(size: number) {
    const format = this.format
    if (format === 'VHS') return svg`
      <use href="#chart" x="3" opacity=".45"/>
      <path d="M0 52H160M0 55H160M0 18H160" stroke="#fff" opacity=".5"/>`
    if (format === 'Game Boy') return svg`
      ${greens.map((color, i) => svg`<rect x=${20 * i} width="20" height="90" fill=${color}/>`)}
      <use href="#chart" opacity=".42" style="mix-blend-mode:luminosity"/>
      <rect width="160" height="90" fill="url(#cells)" opacity=".32"/>`
    // The halftone radius scales with the cell. A full cell has π(.43)² ≈ 58% ink
    // at any size, though a small dot can gain or lose coverage when rasterized.
    if (format === 'Halftone' || format === 'BBS ANSI') {
      return svg`<mask id="stencil">
          <rect width="160" height="90" fill="url(#ink)"/>
        </mask>
        ${format === 'Halftone'
          ? svg`<pattern id="ink" width=${size} height=${size} patternUnits="userSpaceOnUse" patternTransform="rotate(22)">
              <circle cx=${size / 2} cy=${size / 2} r=${size * .43} fill="white"/>
            </pattern>`
          : svg`<pattern id="ink" width=${size * 2.4} height=${size * 1.6} patternUnits="userSpaceOnUse" viewBox="0 0 12 8">
              <path d="M.5 7V2L2 .5H3L4.5 2V7M0 4.5H5M7.5 0V7M9.5 0V7M6 2.5H11M6 4.5H11" fill="none" stroke="white"/>
            </pattern>`}
        <rect width="160" height="90" fill=${format === 'Halftone' ? '#fff2cc' : '#0d1720'}/>
        <use href="#chart" mask="url(#stencil)"/>`
    }
    if (format === 'CRT' || format === 'Interlaced') {
      return svg`<rect width="160" height="90" fill="url(#lines)"/>
        ${format === 'CRT' ? svg`<rect width="160" height="90" fill="url(#cells)" opacity=".6"/>` : nothing}`
    }
    if (format === 'JPEG') return svg`<rect width="160" height="90" fill="url(#cells)" opacity=".6"/>`
    const count = format === 'DOS' ? 3 : format === 'VGA' ? 6 : 8
    // N output values need N − 1 intervals to include black and white. The GIF
    // illustration has 8 red × 8 green × 4 blue levels, or 256 possible colours.
    // The discrete filter assigns equally wide input bands to those values.
    const levels = Array.from({ length: count }, (_, i) => i / (count - 1)).join(' ')
    return svg`<filter id="palette" color-interpolation-filters="sRGB">
        <feComponentTransfer>
          <feFuncR type="discrete" tableValues=${levels}/>
          <feFuncG type="discrete" tableValues=${levels}/>
          <feFuncB type="discrete" tableValues=${format === 'GIF' ? '0 .33 .67 1' : levels}/>
        </feComponentTransfer>
      </filter>
      <use href="#chart" filter="url(#palette)"/>`
  }

  protected override render() {
    const size = Math.max(3, this.block)
    return html`<svg viewBox="0 0 160 90" aria-label="Illustrated video test card" role="img">
      <defs>
        <linearGradient id="gray"><stop stop-color="white"/><stop offset="1"/></linearGradient>
        <linearGradient id="rainbow" x1=".25" x2=".75">
          ${bars.map((color, i) => svg`<stop offset=${i / (bars.length - 1)} stop-color=${color}/>`)}
        </linearGradient>
        <clipPath id="circle"><circle cx="80" cy="45" r="38"/></clipPath>
        <pattern id="pulse" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="#f7f4e8"/><rect width="2" height="4" fill="#171c22"/>
        </pattern>
        <pattern id="lines" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="2" opacity=".55"/>
        </pattern>
        <pattern id="cells" width=${size} height=${size} patternUnits="userSpaceOnUse">
          <path d=${`M0 ${size}V0H${size}`} fill="none" stroke="#271a25" opacity=".56" stroke-width="2"/>
        </pattern>
        ${chart}
      </defs>
      <use href="#chart"/>
      ${this.format === 'None' ? nothing : svg`<g opacity=${this.strength}>${this.example(size)}</g>`}
    </svg>`
  }
}
customElements.define('video-test-card', VideoTestCard)
