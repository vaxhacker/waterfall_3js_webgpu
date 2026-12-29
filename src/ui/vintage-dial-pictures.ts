import { html, svg } from 'lit'
import type { Dial } from '@waterfallsim/studio/scene/vintage-design'
import { dialChoices } from '@waterfallsim/studio/ui/dial-picker'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'

const stages = [
  'M5 16H63',
  'M4 16H12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M36 16a10 10 0 1 0 20 0 10 10 0 1 0-20 0M56 16H64M22 14v4M46 14v4M22 26H46',
  'M22 16a12 12 0 1 0 24 0 12 12 0 1 0-24 0M27 10H41M34 5V10M6 16H29m4 0h2m4 0h2M28 21H40V25H62',
  'M4 16H18V5a3.7 3.7 0 0 1 0 7.4 3.7 3.7 0 0 1 0 7.4 3.7 3.7 0 0 1 0 7.4M31 5V27M37 5V27M64 16H50V5a3.7 3.7 0 0 0 0 7.4 3.7 3.7 0 0 0 0 7.4 3.7 3.7 0 0 0 0 7.4',
  'M5 16H25V6L42 16L25 26V16M42 6V26M42 16H63',
  'M4 16H22V7H46V25H22V16M46 16H64M28 3V7M34 3V7M40 3V7M28 25V29M34 25V29M40 25V29M30 16H38',
]

const line = (path: string) => svg`<path d=${path}/>`
const flat = line('M5 16H63')
const marker = (x: number, y: number) => svg`<circle cx=${x} cy=${y} r="3.5" stroke="#061614" fill="#90ffda"/>`

// Pictures are legends for switch positions, not live response plots.
// A tap sits on a logarithmic scale spanning this control's available taps.
function trace(d: Dial, stops: readonly number[], n: number, i: number) {
  const k = d.key
  const label = d.titles?.[i]
  if (d.unit === 'Hz' || d.unit === 'Ω') {
    if (!n) return flat
    const first = stops.find(value => value > 0) ?? n
    const at = (v: number) => first === d.max ? 34 : 7 + 54 * Math.log(v / first) / Math.log(d.max / first)
    const x = at(n)
    if (d.unit === 'Ω')
      return svg`${line('M5 13H16L19 7L25 19L31 7L37 19L43 7L49 19L52 13H63M6 26H62')}${marker(x, 26)}`
    const low = k === 'rumble'
    const cut = low || k === 'hiss' || k === 'roll'
    return svg`<path d=${stops.filter(Boolean).map(v => `M${at(v)} 24v4`).join('')} stroke="#678887" stroke-width="1.5"/>
      ${cut ? line(low ? `M${x - 8} 29Q${x} 11 ${x + 7} 11H64` : `M4 11H${x - 7}Q${x} 11 ${x + 8} 29`) : flat}
      <path d=${`M${x} 5V24`} stroke="#90ffda"/>${marker(x, 16)}`
  }
  if (k === 'color' && stages[n]) return line(stages[n])
  if (k === 'pre')
    return svg`<g transform=${n ? 'translate(68 0) scale(-1 1)' : ''}>
      <path d="M4 19Q10 19 14 11T24 11T34 19H64"/><rect x="40" y="9" width="14" height="14" fill="#90ffda" stroke="#061614"/></g>`
  if (k === 'recover') return line(n ? 'M5 24H24L42 8H63M35 8H42V15' : 'M5 24H63')
  if (k === 'oversample')
    return svg`<path stroke="#90ffda" d="M6 16Q20 -5 34 16T62 16"/>
      ${Array.from({ length: n * 2 + 1 }, (_, j) => line(`M${6 + j * 28 / n} 27V${16 - 10.5 * Math.sin(j * Math.PI / n)}`))}`
  if (k === 'slope') return line(`M4 7H23Q29 7 32 10L${32 + 180 / n} 28`)
  if (k === 'hp' || k === 'lp')
    return !n ? flat : line(k === 'hp' ? 'M8 28Q18 10 27 10H63' : 'M5 10H41Q50 10 60 28')
  if (k === 'midMode' || k === 'peakMode' || k === 'shelfMode') {
    if (n === 0) return flat
    const y = n === 1 ? 5 : 27
    if (k === 'shelfMode') return line(`M5 16H19C35 16 32 ${y} 49 ${y}H63`)
    return line(`M5 16H15C26 16 25 ${y} 34 ${y}S42 16 53 16H63`)
  }
  // Spillway's 12AX7 breaks up sooner than the lower-gain 12AU7.
  if (k === 'tube') return line(n === 1 ? 'M5 27H21C36 27 32 5 47 5H63' : 'M5 27C28 27 40 5 63 5')
  if (k.endsWith('Mode') && label !== 'Bell' && d.label !== 'High Q') {
    const shelf = label === 'Shelf' ? 'M5 7H19C36 7 32 23 49 23H63' : 'M5 10C28 10 25 -5 35 16S42 22 63 22'
    return svg`<path transform=${k === 'aMode' ? '' : 'translate(68 0) scale(-1 1)'} d=${shelf}/>`
  }
  if (k.endsWith('Q') || k === 'q' || d.label === 'High Q' || k === 'sharp' || label === 'Bell') {
    const w = label === 'Bell' ? 18 : 29 - 22 * i / (stops.length - 1)
    return line(`M4 24H${34 - w}C${34 - w / 2} 24 ${34 - w / 2} 6 34 6S${34 + w / 2} 24 ${34 + w} 24H64`)
  }
  if (k === 'ten' || k.endsWith('Range'))
    return line(`M5 23H63M8 19V9H${n ? 60 : 31}V19`)
  return svg`${line(n ? 'M5 18H63' : 'M5 18H22L44 7M46 18H63')}${marker(22, 18)}${marker(46, 18)}`
}

const menus = new WeakMap<Dial, FaceChoice[]>()
export function vintageChoices(d: Dial, format: (d: Dial, n: number) => string | undefined) {
  let menu = menus.get(d)
  if (!menu) {
    const stops = d.stops
    if (!stops) throw Error(`Missing stops for ${d.key}`)
    menu = dialChoices(stops, n => format(d, n) ?? String(n), (n, i) => html`
      <svg viewBox="0 0 68 32" aria-hidden="true">
        <rect width="68" height="32" rx="3" fill="#061614"/>
        <path d="M17 2V30M34 2V30M51 2V30M2 16H66" stroke="#25413d" stroke-width="1"/>
        <g fill="none" stroke="#ffd08a" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
          ${trace(d, stops, n, i)}
        </g>
      </svg>`)
    menus.set(d, menu)
  }
  return menu
}
