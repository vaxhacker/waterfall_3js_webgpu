import { svg, type TemplateResult } from 'lit'
import { arcMark, inlayMetal, markSpan } from './makers-mark'

const rad = Math.PI / 180
export const spot = (r: number, a: number) => ({ x: r * Math.sin(a * rad), y: -r * Math.cos(a * rad) })
export const point = (r: number, a: number) => {
  const { x, y } = spot(r, a)
  return `${x.toFixed(2)} ${y.toFixed(2)}`
}
export const rotate = (a: number) => 'rotate(' + a.toFixed(3) + ')'
export function marks(n: number, r: number, length: (i: number) => number) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i * 360) / n
    return 'M' + point(r, a) + 'L' + point(r - length(i), a)
  }).join('')
}
export function gear(n: number, r: number, depth: number) {
  const d = 360 / n
  return 'M' + Array.from({ length: n }, (_, i) => [
    point(r - depth, d * (i - .4)), point(r + depth, d * (i - .13)),
    point(r + depth, d * (i + .13)), point(r - depth, d * (i + .4)),
  ].join('L')).join('L') + 'Z'
}

/** Radii of the parts, in a view box of 400. The styles cut the metal rings
 * to the same figures. */
export const rim = { mark: 189.5, scale: 168, dial: 145, opening: 34 }
/** One path for each body, far enough apart that no two handles share a
 * center in a conjunction. */
export const tracks = { moon: 47, planet: 65, lunar: 83, sun: 101, B: 118, C: 134 } as const
/** A planet that circles the Sun does so on a small ring around it. */
export const epicycle = 27

const arc = (r: number, from: number, to: number) =>
  `M${point(r, from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(r, to)}`

// A quiet gold leaf sky. The figures come from a fixed sequence, so the
// dial is the same dial every time it is opened.
const leaf = (() => {
  const sizes: [string, string, string] = ['', '', '']
  for (let i = 1; i < 118; i++) {
    const r = 38 + 104 * Math.sqrt((i * .7548776662) % 1), a = 360 * ((i * .5698402909) % 1)
    sizes[i % 13 === 0 ? 2 : i % 4 === 0 ? 1 : 0] += `M${point(r, a)}h0`
  }
  return sizes
})()

const quarters = [0, 90, 180, 270].map(a => `M${point(rim.opening + 4, a)}L${point(rim.dial - 1, a)}`).join('')
const span = markSpan(rim.mark, .92) / 2 + 4

export type DialScale = 'bearing' | 'longitude' | 'hours'
/** Figures in the lower half turn over, so all of them read upright. */
const numeral = (label: string | number, a: number, size = 11.5) => {
  const low = Math.cos(a * rad) < -.1
  return svg`<text transform=${`${rotate(low ? a + 180 : a)} translate(0 ${low ? 162 : -153})`}
    font-size=${size} text-anchor="middle" stroke="none" y=${low ? 0 : 1.2}>${label}</text>`
}
const thirty = Array.from({ length: 12 }, (_, i) => i * 30)
const degreeTicks = marks(180, 147.5, i => i % 15 === 0 ? -4.5 : i % 5 === 0 ? -3.6 : -2)
const hourTicks = marks(144, 147.5, i => i % 6 === 0 ? -4.5 : i % 3 === 0 ? -3.4 : -1.8)

/** Three printings of the enamel ring. Bearings and hours read clockwise.
 * Longitude reads the way the bodies travel, counterclockwise from above. */
const scales: Readonly<Record<DialScale, TemplateResult>> = {
  bearing: svg`<path d=${degreeTicks}/>${thirty.map(a => numeral(a <= 180 ? a : a - 360, a))}`,
  longitude: svg`<path d=${degreeTicks}/>${thirty.map(a => numeral(a, -a))}`,
  hours: svg`<path d=${hourTicks}/>${Array.from({ length: 12 }, (_, i) => numeral(i * 2, i * 30, 12.5))}`,
}
export const scaleRing = (scale: DialScale) => svg`<g class="scale" fill="#1d1612" stroke="none">
  <g stroke="#1d1612" stroke-width=".75">${scales[scale]}</g></g>`

/** Everything that never changes. Moving hands leave these nodes alone. */
export const plate = svg`
  <defs>
    ${inlayMetal}
    <linearGradient id="brass" x1=".1" y1="0" x2=".9" y2="1">
      <stop stop-color="#f7e6b6"/><stop offset=".3" stop-color="#c39a55"/><stop offset=".52" stop-color="#ecd296"/>
      <stop offset=".78" stop-color="#8f6630"/><stop offset="1" stop-color="#d9b56e"/>
    </linearGradient>
    <linearGradient id="wheel" x1=".2" y1="0" x2=".8" y2="1">
      <stop stop-color="#c39a57"/><stop offset=".45" stop-color="#7e5a2a"/>
      <stop offset=".6" stop-color="#a47b40"/><stop offset="1" stop-color="#5c3f1b"/>
    </linearGradient>
    <radialGradient id="well"><stop offset=".55" stop-color="#1c130a"/><stop offset="1" stop-color="#050302"/></radialGradient>
    <radialGradient id="gilt" cx=".36" cy=".3" r=".78">
      <stop stop-color="#fff6cf"/><stop offset=".34" stop-color="#f7c95c"/><stop offset=".78" stop-color="#a9691d"/><stop offset="1" stop-color="#583008"/>
    </radialGradient>
    <radialGradient id="copper" cx=".36" cy=".3" r=".78">
      <stop stop-color="#ffe3c4"/><stop offset=".34" stop-color="#ef9450"/><stop offset=".8" stop-color="#8a3c16"/><stop offset="1" stop-color="#421706"/>
    </radialGradient>
    <radialGradient id="steel" cx=".36" cy=".3" r=".78">
      <stop stop-color="#f4f8ff"/><stop offset=".36" stop-color="#9fbdeb"/><stop offset=".8" stop-color="#40608f"/><stop offset="1" stop-color="#172843"/>
    </radialGradient>
    <radialGradient id="enamel" cx=".36" cy=".3" r=".78">
      <stop stop-color="#e2fff5"/><stop offset=".32" stop-color="#5cc4aa"/><stop offset=".8" stop-color="#175f55"/><stop offset="1" stop-color="#06302c"/>
    </radialGradient>
    <radialGradient id="pearl" cx=".36" cy=".3" r=".78">
      <stop stop-color="#fffafc"/><stop offset=".4" stop-color="#ecc3d2"/><stop offset=".82" stop-color="#94667a"/><stop offset="1" stop-color="#452a37"/>
    </radialGradient>
    <radialGradient id="silver" cx=".36" cy=".3" r=".8">
      <stop stop-color="#ffffff"/><stop offset=".5" stop-color="#dde2e8"/><stop offset="1" stop-color="#8d949e"/>
    </radialGradient>
  </defs>
  <g fill="none" stroke="#d9b877" stroke-width=".55" opacity=".8">
    <path d=${arc(183.5, 180 + span, 540 - span)}/>
  </g>
  ${arcMark(rim.mark, .92)}
  <g fill="none" stroke="#e5c989" stroke-linecap="round">
    <path d=${leaf[0]} stroke-width=".8" opacity=".55"/>
    <path d=${leaf[1]} stroke-width="1.2" opacity=".66"/>
    <path d=${leaf[2]} stroke-width="1.8" opacity=".8"/>
  </g>
  <path d=${quarters} stroke="#d9b877" stroke-width=".4" opacity=".34"/>
`

const driver = gear(48, 25, 1.5), pinion = gear(16, 8.4, 1.4)
const crossings = [0, 72, 144, 216, 288].map(a => `M${point(8, a)}L${point(21.5, a)}`).join('')

/** The going train under the dial. The large wheel follows the local
 * meridian. The pinion has a third of its teeth and turns three times as
 * fast the other way. */
export const train = (meridian: number) => svg`
  <g transform=${`translate(${point(35.2, 128)}) ${rotate(11.25 - 3 * meridian)}`}>
    <path d=${pinion} fill="url(#wheel)" stroke="#3c260d" stroke-width=".5"/>
    <circle r="3" fill="#4b3212" stroke="#f0d592" stroke-width=".5"/>
  </g>
  <g transform=${rotate(meridian)}>
    <path d=${driver} fill="#0009" transform="translate(.8 1.2)"/>
    <path d=${driver + 'M0-20.5A20.5 20.5 0 1 0 0 20.5A20.5 20.5 0 1 0 0-20.5Z'} fill="url(#wheel)" fill-rule="evenodd" stroke="#3c260d" stroke-width=".5"/>
    <path d=${crossings} stroke="#94703a" stroke-width="1.8"/>
    <path d="M0-20.5V-25.5" stroke="#fbeabb" stroke-width="1.6"/>
  </g>`

/** The pool, at the center of everything the dial measures. */
export const pool = svg`<circle r="9.5" fill="url(#brass)" stroke="#2f1e0b" stroke-width=".6"/>
  <circle r="7.3" fill="#0d1517" stroke="#3c260d" stroke-width=".5"/>
  <path d="M-3-4.2V2.2M-1-4.8V3M1-4.8V3M3-4.2V2.2" stroke="#cfe9e4" stroke-width=".9" stroke-linecap="round"/>
  <path d="M-4.6 4.3q1.5-1.2 3.1 0t3 0 3.1 0" fill="none" stroke="#cfe9e4" stroke-width=".9" stroke-linecap="round"/>`

/** The lit part of a globe. The limb faces its light on the right before
 * turning. The other half of the outline is an ellipse of cos(phase). */
export function litDisc(r: number, lit: number, fill: string) {
  const k = 2 * lit - 1
  return svg`<path d=${`M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.abs(k * r).toFixed(2)} ${r} 0 0 ${k > 0 ? 1 : 0} 0 ${-r}Z`} fill=${fill}/>`
}
