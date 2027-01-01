import { html, svg } from 'lit'
import { bandSpan, bandStart, beacons, swellGain } from '@waterfallsim/studio/scene/spirit-design'

export function bandPosition(khz: number) {
  return `${Math.max(0, Math.min(100, (khz - bandStart) * 100 / bandSpan))}%`
}

// A fixed map of the modeled carriers. Stack grainy contours on the same
// eight peaks, independent of the receiver's measured RMS and frequency.
function ridge(index: number) {
  let path = 'M0 72'
  const width = 3 + index * 4
  for (let x = 0; x <= bandSpan; x++) {
    let field = 0
    for (const beacon of beacons) {
      const distance = (x + bandStart - beacon.khz) / width
      field += beacon.height / (1 + distance * distance)
    }
    const grain = Math.sin(x * 478.81 + index * 32.19) * 43854.71
    const fuzz = (grain - Math.floor(grain)) * (10 - index)
    const y = 66 - fuzz - field * (56 - 11 * index)
    path += `L${x} ${y.toFixed(1)}`
  }
  return `${path}V72Z`
}

const ridges = [3, 2, 1, 0].map(ridge)
const divisions = Array.from({ length: bandSpan / 5 + 1 }, (_, i) => {
  const x = i * 5
  const length = i % 20 === 0 ? 20 : i % 10 === 0 ? 15 : i % 4 === 0 ? 11 : 6
  return `M${x} 0v${length}`
}).join('')

export const carrierMap = html`<svg class="map" viewBox="0 0 800 100" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <linearGradient id="glow" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stop-color="#fff5af" stop-opacity=".93"/>
      <stop offset="39%" stop-color="#ffb457" stop-opacity=".5"/>
      <stop offset="100%" stop-color="#ff7f24" stop-opacity=".04"/>
    </linearGradient>
    <g id="peaks" transform="translate(0 26)" stroke-width=".8" stroke="currentColor" fill="url(#glow)">
      ${ridges.map((path, i) => svg`<path vector-effect="non-scaling-stroke" d=${path} opacity=${(i + 1) / 4}/>`)}
    </g>
  </defs>
  <path vector-effect="non-scaling-stroke" d=${divisions} stroke="currentColor"/>
  <use href="#peaks" opacity=".83"/>
  ${beacons.map(({ khz, height }) => svg`<path d=${`M${khz - bandStart} 98v-${Math.round(68 * height)}`}
      vector-effect="non-scaling-stroke" stroke="#ffe9b7" stroke-width="1"/>`)}
</svg>
${Array.from({ length: bandSpan / 100 + 1 }, (_, i) => html`<span aria-hidden="true"
  class="tick t${i}" style="left:${i * 10000 / bandSpan}%">${bandStart + i * 100}</span>`)}`

export function swellPlot(depth: number, shape: number) {
  let path = ''
  for (let x = 0; x <= 100; x++) {
    // One turn of the cosine puts the crest at x = 50. At x = 25 and full depth
    // the gain ranges from 1/2 to (1/2)⁶ = 1/64 as shape rises. The crest stays at
    // unity, so the same peak can look much narrower.
    const rise = (1 - Math.cos(x * Math.PI / 50)) / 2
    path += `${(x === 0 ? 'M' : 'L') + x} ${(28 - 25 * swellGain(rise, depth, shape)).toFixed(1)}`
  }
  return html`<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
    <path d=${`${path}V30H0Z`} fill="currentColor" opacity=".13"/>
    <path d=${path} stroke="currentColor" fill="none" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
  </svg>`
}
