import { svg } from 'lit'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { Flight, Frame, Track } from '@waterfallsim/studio/scene/pathfinder'

const x = (p: Frame) => 100 + p.x * 5
const y = (p: Frame) => 76 + p.z * 4

// One north-up survey for each terrain. Only the marker and the amber
// trace move. Bound the trace even for a five-minute recording.
export class FlightChart {
  private ground?: Terrain
  private lines = ''
  private track?: Track
  private count = 0
  private trace = ''

  draw(ground: Terrain, flight?: Flight, saved?: Track) {
    if (this.ground !== ground) {
      this.ground = ground
      const lines = []
      for (let z = -19; z <= 20; z++) {
        for (let i = -40; i <= 40; i++) {
          const height = ground.at(i / 2, z)
          lines.push((i === -40 ? 'M' : 'L') + (100 + i * 2.5) + ',' + (76 + z * 4 - height * 2).toFixed(1))
        }
      }
      this.lines = lines.join('')
    }
    const track = flight?.take ?? saved
    if (track && (this.track !== track || track.length !== this.count)) {
      this.track = track
      this.count = track.length
      const n = Math.min(120, track.length - 1)
      const points = []
      for (let i = 0; i <= n; i++) {
        const p = track[Math.round(i * (track.length - 1) / (n || 1))]!
        points.push(x(p).toFixed(1) + ',' + y(p).toFixed(1))
      }
      this.trace = points.join(' ')
    }
    const eye = flight?.eye ?? saved?.[0]
    return svg`<svg class="terrain" viewBox="0 0 200 150" preserveAspectRatio="none" aria-hidden="true">
      <path d=${this.lines} stroke="#85ffbf" opacity=".78" stroke-width="1" fill="none"/>
      ${track ? svg`<polyline points=${this.trace} stroke="#ffe46d" fill="none" stroke-width="3"/>` : null}
      ${eye ? svg`<g transform="translate(${Math.max(9, Math.min(191, x(eye)))} ${Math.max(11, Math.min(139, y(eye)))}) rotate(${-eye.yaw * 180 / Math.PI})">
        <path d="M0 -12L9 9 0 5 -9 9Z" stroke="#251909" stroke-width="2" fill="#ff9940"/>
      </g>` : null}
    </svg>`
  }
}
