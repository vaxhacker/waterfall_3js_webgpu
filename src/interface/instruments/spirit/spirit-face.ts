import { html, svg } from 'lit'
import { bandSpan, bandStart, beacons } from '../../../simulation/instruments/spirit/spirit-design'

// The same eight engraved marks are indexed both around the tuning wheel
// and above their corresponding shortwave peaks, in ascending order.
const signs = [
  'M2 4l6 9 6-9M8 1v6M3 2h10M4 8h8',
  'M8 1v14M2 7l6 4 6-4M3 2l5 3 5-3M5 14h6',
  'M1 10L8 1l7 9H1ZM8 6v9M3 13h10',
  'M2 2l6 5 6-5M2 14l6-5 6 5M8 1v14M2 8h2M12 8h2',
  'M8 1l5 7-5 7-5-7ZM8 4v8M1 8h14',
  'M8 1v14M1 4q7 10 14 0M4 1l4 4 4-4M4 12h8',
  'M1 5h14L8 14ZM8 1v8M4 2h8M2 14l3-2M14 14l-3-2',
  'M1 7l7-6 7 6M8 1v10M1 10l7 5 7-5M4 7l4 3 4-3',
]
const radial = (count: number, draw: (index: number) => string) =>
  Array.from({ length: count }, (_, i) => svg`<path transform=${`rotate(${i * 360 / count})`} d=${draw(i)}/>`)

export const crest = html`<svg viewBox="-32 -32 64 64" aria-hidden="true" fill="none" stroke="currentColor">
  <g opacity=".65">${radial(40, i => i % 5 ? 'M0 -29v4' : 'M0 -32v7')}</g>
  <circle r="23"/><circle r="21" stroke-dasharray="1 3"/>
  <path d="M0 -25L22 14H-22ZM-19 5L0 25 19 5M0 -25V-9M0 10v14"/>
  <path d="M-17 2Q0 -16 17 2Q0 17-17 2ZM-24 2h7m34 0h7" stroke-width="1.6"/>
  <circle cy="1" r="6"/><circle cy="1" r="3" fill="currentColor"/>
  <path d="M-24 -21q-12 21 0 42q-17-20 0-42m48 0q12 21 0 42q17-20 0-42" fill="currentColor"/>
</svg>`

export const tuningPlate = html`<svg class="plate" viewBox="-110 -110 220 220" aria-hidden="true"
  stroke="currentColor" fill="none">
  <path d="M-76 76A107.5 107.5 0 1 1 76 76 M-61 61A86.3 86.3 0 1 1 61 61"/>
  ${Array.from({ length: 81 }, (_, i) => svg`<path transform=${`rotate(${i * 270 / 80 - 135})`}
    stroke-width=${i % 10 ? .8 : 1.8} d=${`M0 -85v${i % 10 ? i % 5 ? 3 : 6 : 10}`}/>`)}
  ${beacons.map(({khz},i) => svg`<g transform=${`rotate(${(khz-bandStart)/bandSpan*270-135})`}>
    <path d="M-3 -86L0 -80 3 -86" fill="currentColor"/>
    <path d=${signs[i]} stroke-width="1.4" transform="translate(-8 -105)" />
  </g>`)}
  <path d="M-76 76l9 0 0-9 -9 0ZM76 76h-9v-9h9ZM-66 64l14-14M66 64L52 50"/>
</svg>`

// The inner seal sits above the wheel without intercepting pointer input.
export const seal = html`<svg class="seal" viewBox="-50 -50 100 100" aria-hidden="true" fill="none" stroke="currentColor">
  <g opacity=".65">
    ${radial(36, i => i % 3 ? 'M0 -46v5' : 'M0 -46v11')}
  </g>
  <path stroke-width="1.6" d="M0 -38L34 18H-34ZM0 38L34 -18H-34Z"/>
  <path d="M-28 0C-19-2-10-13 0-13S19-2 28 0C19 2 10 13 0 13S-19 2-28 0" stroke-width="3"/>
  <circle r="11" stroke-width="2"/><circle r="6" fill="currentColor"/>
  <path d="M-6 -23Q0 -13 6 -23Q0 -17-6 -23M-6 23Q0 13 6 23Q0 17-6 23" fill="currentColor"/>
</svg>`

export const stations = beacons.map(({khz}, i) => html`<svg class="station" viewBox="0 0 16 16" aria-hidden="true"
  style=${`left:${(khz-bandStart)*100/bandSpan}%`} fill="none" stroke="currentColor" stroke-width="1.4">
  <path d=${signs[i]}/>
</svg>`)

// A segmented display uses one changing path. The text version stays in the
// frequency readout for speech and high contrast modes.
const masks = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111]
const digits = [0, 22, 44, 66, 92].map(x => {
  const bars = [
    `M${x + 2} 0h15l-3 3h-9Z`,
    `M${x + 18} 1v14l-3-2V4Z`,
    `M${x + 18} 17v14l-3-3v-9Z`,
    `M${x + 2} 32h15l-3-3h-9Z`,
    `M${x + 1} 31V17l3 2v9Z`,
    `M${x + 1} 15V1l3 3v9Z`,
    `M${x + 2} 16l3-1.6h9l3 1.6-3 1.6h-9Z`,
  ]
  return masks.map(mask => bars.filter((_, i) => mask & (1 << i)).join(''))
})

export function segments(value: string) {
  const figures = value.replace('.', '')
  return `${digits.map((row, i) => row[Number(figures[i])]).join('')}M87 29h3v3h-3Z`
}
