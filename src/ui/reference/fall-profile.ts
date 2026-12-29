import { html, LitElement, svg } from 'lit'
import { gravity } from '@waterfallsim/studio/encyclopedia/models/falling'
import { section, type Result } from '@waterfallsim/studio/encyclopedia/models/waterfall'
import styles from '../styles/fall-profile.css'

const length = (n: number) => `${Number(n.toPrecision(3))} m`

/** A side elevation with equal scales. Distances follow the center line.
 * The stroke and the water beneath it are illustrative. */
export class FallProfile extends LitElement {
  static override styles = styles
  static override properties = { result: { attribute: false }, fraction: { type: Number } }
  declare result: Result
  declare fraction: number

  protected override render() {
    const { start, end } = this.result
    const scale = Math.min(277 / end.x, 155 / end.drop)
    const span = end.x * scale
    const height = end.drop * scale
    const x = 124 + (277 - span) * 0.32
    const y = 183 - height
    const point = section(start, end.drop * this.fraction)
    const path = `M0 0 Q${span / 2} ${start.uy * end.t * scale / 2} ${span} ${height}`
    return html`<svg viewBox="0 0 470 231" role="img"
      aria-label=${`Side profile at equal scales. Drop ${length(end.drop)}, throw ${length(end.x)}. At ${length(point.drop)} down, the water is ${length(point.x)} out.`}>
      <defs>
        <pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18V0H18" stroke="#34616b" fill="none"/></pattern>
        <linearGradient id="pool" x2="0" y2="1"><stop stop-color="#187b81"/><stop offset="1" stop-color="#0b3948"/></linearGradient>
        <linearGradient id="stream" x2="0" y2="1"><stop stop-color="#54cbc3"/><stop offset="1" stop-color="#defbfa"/></linearGradient>
      </defs>
      <rect width="470" height="231" fill="#0d3541"/>
      <rect width="470" height="231" fill="url(#grid)" opacity=".7"/>
      <g transform=${`translate(${x} ${y})`}>
        <path fill="#244957" d=${`M-255 0H-5 L-15 ${0.42 * height} L-4 ${0.45 * height} L-19 ${0.82 * height} L-8 ${height} H-255Z`}/>
        ${[0.19, 0.37, 0.63, 0.79].map(f => svg`<path stroke="#436370" d=${`M-24 ${height * f}l-210 11`}/>`)}
        <path d="M-244 -7H0V1H-244Z" fill="#5ccfc9"/>
        <path d="M-244 -7H0" stroke="#cef8ed"/>
        <path d=${path} stroke="url(#stream)" stroke-width="10" opacity=".45" fill="none"/>
        <path d=${path} stroke="#aefff5" stroke-width="3" fill="none"/>
        ${Array.from({ length: 9 }, (_, i) => {
          const t = (i + 1) * end.t / 10
          return svg`<circle cx=${start.ux * t * scale} cy=${(start.uy * t + gravity * t ** 2 / 2) * scale} r="2.7" fill="#f9ffff" stroke="#12787b"/>`
        })}
        <g class="dimension"><path d=${`M-44 0H-32M-38 0V${height}m-6 0h12`}/></g>
        <text x="-49" y=${height / 2 + 5} text-anchor="end">${length(end.drop)}</text>
        <text x="-10" y="-13" text-anchor="end">Lip</text>
      </g>
      <rect y="183" width="470" height="48" fill="url(#pool)"/>
      <path d="M0 183H470" stroke="#8be1de" stroke-width="2"/>
      <g transform=${`translate(${x + span} 183)`}>
        <path d="M-42 1Q-15 -1 -20 -12Q-8 -11 -4 -3Q7 -16 19 -12Q12 -5 39 1Q0 9 -42 1" fill="#d0f9ee"/>
        <path d="M-39 6h23m32 0h28m-52 4h18" stroke="#90e5d7"/>
      </g>
      <g class="dimension"><path d=${`M${x} 190v10m0 -5h${span}m0 -5v10`}/></g>
      <text x=${x + span / 2} y="219" text-anchor="middle">Throw ${length(end.x)}</text>
      <circle cx=${x + point.x * scale} cy=${y + point.drop * scale} r="6" fill="#ffcb68" stroke="#182e37" stroke-width="2"/>
    </svg>`
  }
}
customElements.define('fall-profile', FallProfile)
