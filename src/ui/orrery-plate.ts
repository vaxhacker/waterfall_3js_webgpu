import { svg } from 'lit'

const rad = Math.PI / 180
export const point = (r: number, a: number) =>
  [r * Math.sin(a * rad), -r * Math.cos(a * rad)].map(n => n.toFixed(2)).join(' ')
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

// A curved lip cut around the central mechanism. The engraved falls split
// into narrow runs on the cliff and broaden into a fan at the pool.
function curtains() {
  const lines = []
  for (let i = 0; i <= 58; i++) {
    const u = i / 29 - 1
    const x = Math.round(94 * Math.sin(u * 1.34))
    const y = Math.round(-73 + u * u * 55 + 3.5 * Math.cos(i * .65))
    const tx = Math.round(x * .89 + Math.sin(1.79 * i) * 1.75)
    const ty = Math.round(80 - 30 * u * u + 4 * Math.cos(i * .32))
    lines.push(svg`<path d=${`M${x} ${y}Q${x * .87} ${y + 10} ${tx} ${ty}`}
      stroke=${i % 4 ? 'url(#stream)' : '#77f8e7'} stroke-width=${1 + (i % 4) * .53}
      stroke-dasharray=${i % 3 ? 'none' : '15 1 5 2'} opacity=${.35 + .26 * Math.sin(i * 2.4)}/>`)
  }
  return lines
}

const ripples = Array.from({ length: 25 }, (_, i) => {
  const x = Math.round(Math.sin(i * 27.8) * (i > 14 ? 43 : 69))
  const y = 74 + Math.round(i * 1.6)
  const w = 4 + i % 7
  return `M${x - w} ${y}q${w} 2 ${w * 2} 0`
}).join('')
const pins = [47, 133, 227, 313]
const numbers = Array.from({ length: 12 }, (_, i) => i * 30)
const graduation = marks(180, 149, i => i % 15 === 0 ? 10 : i % 5 === 0 ? 7.2 : 3.8)
const rail = marks(120, 120, i => i % 10 ? 2.8 : 6)
const waves = Array.from({ length: 16 }, (_, i) => {
  const a = 127 + 7 * i
  return `M${point(158, a)}Q${point(170, a + 3.5)} ${point(158, a + 7)}`
}).join('')

// This template is constant. Repainting the live hands never rebuilds the
// scales, lettering, guilloché or the landscape within the dial.
export const plate = svg`
  <defs>
    <linearGradient id="bronze" x1=".12" y1="0" x2=".92" y2=".99">
      <stop stop-color="#4d2818"/><stop offset=".09" stop-color="#ffefbe"/>
      <stop offset=".23" stop-color="#c48b4b"/><stop offset=".34" stop-color="#fff1af"/>
      <stop offset=".48" stop-color="#e3ad67"/><stop offset=".69" stop-color="#744221"/>
      <stop offset=".87" stop-color="#e3ae64"/><stop offset="1" stop-color="#ffedc3"/>
    </linearGradient>
    <radialGradient id="brass">
      <stop stop-color="#f7d993"/><stop offset=".43" stop-color="#a37134"/>
      <stop offset=".79" stop-color="#f5cf82"/><stop offset=".94" stop-color="#97602b"/>
      <stop offset="1" stop-color="#714019"/>
    </radialGradient>
    <radialGradient id="enamel" cx=".5" cy=".3" r=".66">
      <stop stop-color="#17423f"/><stop offset=".74" stop-color="#0d2422"/>
      <stop offset="1" stop-color="#041513"/>
    </radialGradient>
    <radialGradient id="pin" cx=".32" cy=".22" r=".77">
      <stop stop-color="#fffed0"/><stop offset=".34" stop-color="#f8d891"/>
      <stop offset=".72" stop-color="#985c31"/><stop offset="1" stop-color="#47230d"/>
    </radialGradient>
    <linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="#051b25"/><stop offset=".46" stop-color="#247472"/>
      <stop offset=".8" stop-color="#194b50"/><stop offset="1" stop-color="#071b21"/>
    </linearGradient>
    <linearGradient id="stream" x2="0" y2="1">
      <stop stop-color="#fff6bc"/><stop offset=".2" stop-color="#8de5da"/>
      <stop offset=".71" stop-color="#329eac"/><stop offset="1" stop-color="#d1fff4"/>
    </linearGradient>
    <clipPath id="valley"><circle r="115"/></clipPath>
    <path id="inscription" d="M-156 0A156 156 0 0 1 156 0"/>
    <g id="azimuth">
      <path d=${graduation} fill="none" stroke="currentColor" stroke-width="1.22"/>
      ${numbers.map(a => svg`<text x="0" y="4.2" transform=${'translate(' + point(133.6, a) + ')'}
        fill="currentColor" font-size="13.3" font-weight="bold" text-anchor="middle">${a <= 180 ? a : a - 360}</text>`)}
    </g>
    <g id="waterfall">
      ${[-32, 32].map(a => svg`<path transform=${rotate(a)} fill="currentColor" d="M0-164L2-161L6-159L2-157L0-154L-2-157L-6-159L-2-161Z"/>`)}
      <text text-anchor="middle" font-size="14.8" font-weight="bold" letter-spacing="5" fill="currentColor">
        <textPath href="#inscription" startOffset="50%">WATERFALL</textPath>
      </text>
    </g>
    <g id="cliff">
      <path fill="#0d2526" d="M-126-31L-96-46L-73-77L-62-65L-78-37L-80-17L-69-7L-79 7L-71 20L-89 43L-77 65L-99 66L-113 44Z"/>
      <path stroke="#cba16a" stroke-width="1.3" opacity=".82"
        d="M-117-13L-104-20L-75-59L-65-64L-78-37L-80-17L-69-7L-79 7L-71 20L-89 43L-77 65
          M-102 32L-92 19L-98 7L-82-13M-95-20L-86-33M-116 16L-90-15M-96 51L-91 42"/>
      <path stroke="#467267" stroke-width="2.1"
        d="M-91 32L-85 21L-89 8L-77-6M-107 17L-92-2M-95-36L-81-54M-83 31L-79 24"/>
    </g>
  </defs>
  <circle cy="3" r="171" fill="#180f08" stroke="#926441" stroke-width="1.4"/>
  <circle r="171" fill="url(#enamel)" stroke="#180d05" stroke-width="3"/>
  <circle r="168.6" fill="none" stroke="url(#bronze)" stroke-width="5"/>
  <circle r="166.5" fill="none" stroke="#fee2a0" stroke-width=".8"/>
  <circle r="152.5" fill="#4b260e" stroke="url(#bronze)" stroke-width="1.2"/>
  <circle r="150.5" fill="url(#bronze)" stroke="#fff1c6" stroke-width="1"/>
  <circle r="149.5" fill="none" stroke="#5b3318" stroke-width=".8"/>
  <use href="#azimuth" color="#ffe7b4" opacity=".62" y="1"/>
  <use href="#azimuth" color="#2f1609"/>
  <circle r="125.2" fill="#07120f" stroke="#ffe7a8" stroke-width=".8"/>
  <circle r="123.3" fill="none" stroke="url(#bronze)" stroke-width="2"/>
  <path d=${rail} stroke="#ebbc76" fill="none"/>
  <use href="#waterfall" color="#030907" x="-1" y="1"/>
  <use href="#waterfall" color="#ffe1a0"/>
  <path d=${waves} stroke="#bf9860" fill="none" stroke-width="1.2"/>
  <path d=${waves} transform="rotate(3.5)" stroke="#7ad1c9" fill="none" stroke-width="1"/>
  ${[-1, 1].map(f => svg`<g transform=${'scale(' + f + ' 1)'} stroke="url(#bronze)" fill="none">
    <path d="M83-136A159 159 0 0 1 160 0A159 159 0 0 1 137 83" stroke-width="1.3"/>
    <path d="M143-72Q152-75 155-49T161-18Q166 4 160 9T149 56"/>
    <path d="M159-8L163 0 159 8 155 0Z" fill="#d5a968"/>
  </g>`)}
  ${pins.map(a => svg`<g transform=${'translate(' + point(159.5, a) + ')'}>
    <circle cy="1.1" r="5.9" fill="#020b08"/>
    <circle r="5.1" fill="url(#pin)" stroke="#fedb96" stroke-width=".8"/>
    <path d="M-3 0H3" transform=${rotate(a + 20)} stroke="#321e09" stroke-width="1.5"/>
  </g>`)}
  <g clip-path="url(#valley)" fill="none">
    <circle r="115" fill="url(#sky)"/>
    <path d="M-106-46L-58-84L-49-73L-15-99L-1-86L32-108L63-83L75-91L98-44V-26H-100Z"
      stroke="#ddb578" fill="#20423d" stroke-width="1.5"/>
    <path d="M-69-65L-48-73L-15-99L-27-80L-19-83L-23-74M-2-85L32-108L16-90L33-96L28-85L50-80"
      stroke="#d0ba82" stroke-width="1"/>
    <path d="M-102-15Q-41-117 102-15V57Q0 105-102 64Z" fill="#0a3435"/>
    ${curtains()}
    <use href="#cliff"/><use href="#cliff" transform="scale(-1 1)"/>
    <path d="M-98 68Q-84 61-72 68Q-64 56-51 68Q-39 74-30 68Q-17 61-4 74Q18 63 29 75Q54 56 71 67Q83 47 97 67"
      stroke="#baf6db" stroke-width="2.6" opacity=".6"/>
    <path d=${ripples} stroke="#8ccdc1" stroke-width="1.5" opacity=".75"/>
    <path d=${marks(24, 115, () => 64)} stroke="#e2ce9d" opacity=".34" stroke-width=".7"/>
    ${[112,102,92,81,69,57].map((r,i) => svg`<circle r=${r} stroke="#e9c78b" opacity=".65"
      stroke-width=${i % 2 ? '.95' : '.65'} stroke-dasharray=${i % 2 ? 'none' : '2 4'}/>`)}
  </g>
  <circle r="115" stroke="url(#bronze)" fill="none" stroke-width="1.4"/>
`
