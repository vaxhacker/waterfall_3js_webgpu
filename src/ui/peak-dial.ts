import { html, svg } from 'lit'

// Expand the top 36 dB of the peak scale. Use exactly the same mapping for
// the moving needle and the printed graduations in dBFS.
export const peakAngle = (db: number) => db < -30 ? -40 + (db + 60) * 0.5 : -25 + (db + 30) * 65 / 36

function point(db: number, radius: number) {
  const radians = peakAngle(db) * Math.PI / 180
  return [50 + radius * Math.sin(radians), 71 - radius * Math.cos(radians)] as const
}

const arc = (from: number, to: number) => `M${point(from, 53)}A53 53 0 0 1 ${point(to, 53)}`
const marks = [-60, -30, -20, -10, 0, 6].map(db => {
  const [x, y] = point(db, 64)
  return svg`<g class=${db >= 0 ? 'red' : ''}>
    <path d=${`M${point(db, 52)}L${point(db, 58)}`} />
    <text x=${x} y=${y + 3}>${db > 0 ? `+${db}` : db}</text>
  </g>`
})
const ticks = [-50, -40, -28, -26, -24, -22, -18, -16, -14, -12, -8, -6, -4, -2, 2, 4]
  .map(db => `M${point(db, 53)}L${point(db, 56)}`).join('')

// The two accessible peak readings are on the LED rails alongside the
// fader. The pointer shows the greater of those readings at a glance.
export const peakDial = html`<svg viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true">
  <path d=${arc(-60, 0)}/>
  <path d=${arc(0, 6)} class="red" stroke-width="3"/>
  <path d=${ticks} stroke-width=".8"/>
  ${marks}
  <text class="unit-mark" x="50" y="34">dBFS</text>
  <path class="needle" d="M50 11L51.1 71H48.9Z"/>
</svg>`
