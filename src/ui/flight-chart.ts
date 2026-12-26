import { svg } from 'lit'
import type { Terrain } from '../sim/terrain'
import { duration, pose, type Flight } from '../sim/pathfinder'

// Both screens use the same metre scale as the simulator. Cache the ground
// survey across frames and resample the longitudinal section after edits.
export class FlightChart {
  private ground?: Terrain
  private lines = ''
  private profile = ''
  private plan = ''
  private bed = ''
  private path?: Flight['track']
  redraw() { delete this.path }
  draw(f: Flight, ground: Terrain | undefined, side: boolean) {
    if (ground && this.ground !== ground) {
      this.ground = ground
      this.redraw()
      this.lines = ''
      for (let z = -17; z <= 18; z += .95) {
        for (let x = -22; x <= 22; x += .5) {
          const y = ground.at(x, z)
          this.lines += (x === -22 ? 'M' : 'L') + (100 + x * 5) + ',' + (76 + z * 4 - y * 2).toFixed(1)
        }
      }
    }
    const track = f.track, end = duration(track)
    if (this.path !== track) {
      this.path = track
      this.profile = this.plan = this.bed = ''
      for (let i = 0; i <= 120; i++) {
        const u = i / 120, p = pose(track, end * u)
        const x = (8 + u * 184).toFixed(1), pen = i ? 'L' : 'M'
        this.profile += pen + x + ',' + (117 - 5 * p.y).toFixed(1)
        this.bed += pen + x + ',' + (117 - 5 * (ground?.at(p.x, p.z) ?? 0)).toFixed(1)
        this.plan += pen + (100 + p.x * 5).toFixed(1) + ',' + (70 + p.z * 4).toFixed(1)
      }
    }
    const x = side ? 8 + f.time / end * 184 : 100 + f.eye.x * 5
    const y = side ? 117 - 5 * f.eye.y : 70 + f.eye.z * 4
    return svg`<svg viewBox="0 0 200 140" preserveAspectRatio="none" aria-hidden="true">
      <path d=${side ? this.bed + 'V140H8Z' : this.lines} stroke="#73e1ad" opacity=".55"
        stroke-width=".8" fill=${side ? '#327358' : 'none'} />
      <path d=${side ? this.profile : this.plan} fill="none" stroke="#ffe86c" stroke-width="2.3"/>
      ${track.points.filter((_, i) => !(i % Math.ceil(track.points.length / 10))).map(p => svg`<circle
        cx=${side ? 8 + p.t / end * 184 : 100 + p.x * 5} cy=${side ? 117 - 5 * p.y : 70 + p.z * 4}
        r="2.5" fill="#193d36" stroke="#ffea80" stroke-width="1.6"/>`)}
      <g transform="translate(${x} ${y}) rotate(${side ? 90 : -f.eye.yaw * 180 / Math.PI})">
        <path d="M0 -8L6 6 0 4 -6 6Z" stroke="#402318" fill="#ff8938"/></g>
    </svg>`
  }
}
