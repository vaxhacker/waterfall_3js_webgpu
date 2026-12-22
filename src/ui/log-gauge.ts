import { html, LitElement, svg } from 'lit'
import styles from './styles/log-gauge.css'

const sweep = 230
/** Share of the scale. Zero has its own mark, then each decade is equal. */
export function decade(value: number, top: number) {
  return Math.min(1, Math.log1p(Math.max(0, value)) / Math.log1p(top))
}
function ray(share: number, radius: number) {
  const a = ((share - 0.5) * sweep * Math.PI) / 180
  return `${(100 + radius * Math.sin(a)).toFixed(2)} ${(92 - radius * Math.cos(a)).toFixed(2)}`
}
const arc = (from: number, to: number, r: number) =>
  `M${ray(from, r)}A${r} ${r} 0 ${(to - from) * sweep > 180 ? 1 : 0} 1 ${ray(to, r)}`

/** A clockwork dial for a count that spans several decades. The long hand is
 * the reading. The short one marks a second value to compare it with. */
export class LogGauge extends LitElement {
  static override properties = {
    label: {}, caption: {}, value: { type: Number }, marker: { type: Number }, top: { type: Number }, text: {}, hint: {},
  }
  static override styles = styles
  declare label: string
  declare caption: string
  declare value: number
  declare marker?: number
  declare top: number
  declare text: string
  declare hint: string

  constructor() {
    super()
    this.value = 0
    this.top = 10000
    this.label = this.caption = this.text = this.hint = ''
  }
  private face() {
    const { top } = this
    const marks = [0]
    for (let n = 1; n < top; n *= 10) for (let i = 1; i < 10 && i * n <= top; i++) marks.push(i * n)
    if (marks.at(-1) !== top) marks.push(top)
    return marks.map((n) => {
      const major = !n || Number.isInteger(Math.log10(n) + 1e-9) || /^10*$/.test(String(n))
      const at = decade(n, top)
      return svg`<path class=${major ? 'major' : 'minor'} d=${`M${ray(at, 71)}L${ray(at, major ? 61 : 66)}`}/>
        ${major && n ? svg`<text x=${ray(at, 50).split(' ')[0]} y=${Number(ray(at, 50).split(' ')[1]) + 4}>${n >= 1000 ? `${n / 1000}k` : n}</text>` : null}`
    })
  }
  protected override render() {
    const turn = (n: number) => `rotate(${((decade(n, this.top) - 0.5) * sweep).toFixed(2)} 100 92)`
    return html`<svg viewBox="0 0 200 158" role="meter" aria-label=${this.label} aria-valuemin="0" aria-valuemax=${this.top}
      aria-valuenow=${this.value} aria-valuetext=${this.text} data-tip=${this.hint}>
      <defs>
        <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0c2"/><stop offset=".3" stop-color="#bd8c47"/>
          <stop offset=".55" stop-color="#6a4720"/><stop offset=".8" stop-color="#d7a95e"/><stop offset="1" stop-color="#7c5426"/></linearGradient>
        <radialGradient id="dial" cx=".42" cy=".3" r=".8"><stop stop-color="#fbf0d3"/><stop offset=".7" stop-color="#e6d2a4"/>
          <stop offset="1" stop-color="#ad8f5c"/></radialGradient>
      </defs>
      <path class="case" fill="url(#rim)" d="M100 5a87 87 0 0 1 66 143l-10 8H44l-10-8A87 87 0 0 1 100 5Z"/>
      <circle cx="100" cy="92" r="79.5" fill="#2a190b"/>
      <circle cx="100" cy="92" r="77" fill="url(#dial)"/>
      <path class="track" d=${arc(0, 1, 71)}/>
      ${this.face()}
      <text class="caption" x="100" y="121">${this.caption}</text>
      <rect x="69" y="127" width="62" height="19" rx="2"/>
      <text class="amount" x="100" y="141">${this.value.toLocaleString('en')}</text>
      ${this.marker === undefined ? null : svg`<g class="marker" transform=${turn(this.marker)}><path d="M100 20l-4.5-8h9Z"/></g>`}
      <g class="hand" transform=${turn(this.value)}><path d="M100 25l-2.1 46-1.8 34h7.8l-1.8-34Z"/><circle cx="100" cy="109" r="4"/></g>
      <circle class="boss" cx="100" cy="92" r="7" fill="url(#rim)"/>
      <path class="glint" d="M44 62A64 64 0 0 1 122 28Q74 32 44 62Z"/>
    </svg>`
  }
}
customElements.define('log-gauge', LogGauge)
