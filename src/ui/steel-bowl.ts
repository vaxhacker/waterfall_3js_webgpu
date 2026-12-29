import { svg } from 'lit'
import { steelAngle, steelName, steelPitch } from '@waterfallsim/studio/scene/steel-pan-design'

export const playingTip = 'Tap or sweep across the steel. Left and right move around a ring, up and down change octave. Space or Enter strikes. Hold Shift for a soft touch.'
export const notes = Array.from({ length: 25 }, (_, i) => i)

// Geometric hit zones meet along the seams, including the narrow tips
// between two upper notes. Mirror the twelve fourths of the actual layout.
export function fieldAt(x: number, y: number) {
  const radius = Math.hypot(x, y)
  if (radius > 221) return -1
  if (radius < 47) return 24
  const field = Math.round(Math.atan2(-x, y) * 6 / Math.PI)
  return ((field + 12) * 5) % 12 + (radius < 132 ? 12 : 0)
}

const outer = 'M-33 154 C-30 128 27 126 34 152 L44 182 C52 213 22 214 -3 214 C-34 214 -50 209 -44 184Z'
const inner = 'M-13 64 Q-9 47 1 50 Q12 51 15 69 L26 107 C32 135 -33 138 -26 108Z'
const centre = 'M-42 0 A42 42 0 1 1 42 0 A42 42 0 1 1 -42 0Z'

// Contact covers the whole sector. The smaller hammered surface and
// decoration inside it are transparent to pointer hit testing.
const lowZone = 'M-34.17 127.50 A132 132 0 0 0 34.17 127.50 L57.2 213.47 A221 221 0 0 1 -57.2 213.47Z'
const highZone = 'M-12.16 45.40 A47 47 0 0 0 12.16 45.40 L34.17 127.50 A132 132 0 0 1 -34.17 127.50Z'

// The fields share a high left light. Reflections move and bend across
// the two banks as the wall of the bowl turns towards the player.
function reflection(note: number) {
  const angle = steelAngle(note)
  const side = Math.sin((angle - 35) * Math.PI / 180)
  const tilt = 21 - angle + side * (note < 12 ? 48 : 24)
  return svg`<linearGradient id=${`plate${note}`} href="#chrome" gradientTransform=${`rotate(${tilt} .5 .5)`}/>`
}

export const bowl = svg`
  <defs>
    <linearGradient id="chrome" x1=".5" y1="0" x2=".5" y2="1">
      <stop stop-color="#203a49"/>
      <stop offset=".06" stop-color="#88c6cb"/>
      <stop offset=".12" stop-color="#e8ffff"/>
      <stop offset=".17" stop-color="#92acbe"/>
      <stop offset=".27" stop-color="#4b6a7d"/>
      <stop offset=".32" stop-color="#112535"/>
      <stop offset=".35" stop-color="#7898a9"/>
      <stop offset=".43" stop-color="#adc6cb"/>
      <stop offset=".58" stop-color="#fbfff5"/>
      <stop offset=".72" stop-color="#a5c8ce"/>
      <stop offset=".79" stop-color="#3b687b"/>
      <stop offset=".83" stop-color="#101f30"/>
      <stop offset=".9" stop-color="#806850"/>
      <stop offset=".94" stop-color="#ffe5ae"/>
      <stop offset="1" stop-color="#cee4e7"/>
    </linearGradient>
    <linearGradient id="rim" href="#chrome" gradientTransform="rotate(-42 .5 .5)"/>
    ${notes.map(reflection)}
    <radialGradient id="bulge" cx=".48" cy=".48" r=".55">
      <stop stop-color="#edf8fa" stop-opacity=".72"/>
      <stop offset=".5" stop-color="#e3f4fa" stop-opacity=".55"/>
      <stop offset=".74" stop-color="#b3d5dc" stop-opacity=".08"/>
      <stop offset=".89" stop-color="#254854" stop-opacity=".41"/>
      <stop offset=".95" stop-color="#031629" stop-opacity=".8"/>
      <stop offset=".98" stop-color="#fff7d8" stop-opacity=".65"/>
    </radialGradient>
    <radialGradient id="dimple" cx=".4" cy=".27">
      <stop stop-color="#001826"/>
      <stop offset=".75" stop-color="#aacacc" stop-opacity=".3"/>
      <stop offset=".94" stop-color="white"/>
      <stop offset="1" stop-color="white" stop-opacity="0"/>
    </radialGradient>
    <pattern id="peen" width="34" height="37" patternUnits="userSpaceOnUse">
      ${notes.map(i => svg`<circle cx=${(i*13)%34} cy=${(i*i*7)%37} r=${3+(i%3)} fill="url(#dimple)"/>`)}
    </pattern>
    <radialGradient id="brass">
      <stop stop-color="#ffef9d"/><stop offset=".58" stop-color="#ffcd53"/>
      <stop offset=".83" stop-color="#eb691b"/><stop offset="1" stop-color="#9c3212"/>
    </radialGradient>
    <radialGradient id="tap">
      <stop stop-color="#ecfffa"/><stop offset=".49" stop-color="#85ffe8"/>
      <stop offset=".9" stop-color="#2cdbd5"/><stop offset="1" stop-color="#0186b0"/>
    </radialGradient>
  </defs>
  <g aria-hidden="true" pointer-events="none">
    <circle r="233" fill="none" stroke="url(#rim)" stroke-width="12"/>
    <circle r="236" fill="none" stroke="white" stroke-opacity=".65" stroke-width="1.5"/>
    <circle r="227" fill="none" stroke="#02171f" stroke-width="4"/>
    <circle r="221" fill="none" stroke="#e7c384" stroke-width="2"/>
    <circle r="216" fill="url(#peen)" opacity=".25"/>
    <circle r="132" fill="none" stroke="#062a37" stroke-width="1.5"/>
    <circle r="46" fill="none" stroke="#041f2a" stroke-width="3"/>
  </g>
`

export function noteField(root: number, note: number, selected: number, mapped: number, sounding = note, tunedRoot = root) {
  const angle = steelAngle(note)
  const top = note === 24
  const low = note < 12
  const shape = top ? centre : low ? outer : inner
  const y = top ? 0 : low ? 175 : 96
  const hz = steelPitch(root, sounding)
  const name = steelName(hz)
  const label = `${name} · ${steelPitch(tunedRoot, sounding).toFixed(1)} Hz`
  return svg`<g transform=${`rotate(${angle})`} class=${low ? 'low' : top ? 'top' : 'high'}
      data-note=${note} role="button" aria-current=${mapped === note} aria-label=${`Strike ${label}`} aria-description=${playingTip}
      tabindex=${selected === note ? '0' : '-1'} data-tip=${`${label}. ${playingTip}`}>
    ${top ? svg`<circle r="47" fill="transparent"/>` : svg`<path fill="transparent" d=${low ? lowZone : highZone}/>`}
    <g pointer-events="none">
      <path d=${shape} stroke="#0a2431" stroke-width="5.5" fill="none"/>
      <path d=${shape} stroke="url(#rim)" stroke-width="2.5" fill=${`url(#plate${note})`}/>
      <path d=${shape} fill="url(#bulge)"/>
      <path d=${shape} fill="url(#peen)" opacity=".105"/>
      ${top ? svg`<path d=${shape} fill="url(#tap)" opacity=".13"/>` : ''}
      <path d=${shape} class="flare" fill="url(#brass)" stroke="#fff6a9" stroke-width="3.5"/>
      <path d=${shape} class="touch" fill="url(#tap)" stroke="#fff" stroke-width="3"/>
      <path d=${shape} class="focus" fill="none" stroke-width="3"/>
      <text transform=${`translate(0 ${y}) rotate(${-angle})`} dy=".34em"
        >${name.slice(0, -1)}<tspan dy=".23em">${name.slice(-1)}</tspan></text>
      <rect class="stamp" x=${low ? -9 : -6} y=${top ? 23 : low ? 199 : 115} rx="3"
        width=${low ? 18 : 12} height="6"/>
    </g>
  </g>`
}
