import { branchFrame, branchLimit } from '../sim/branches'
import type { Simulation } from '../sim/dynamics'
import type { Settings } from '../sim/settings'

export const bareBranches = new Float32Array(2 * branchLimit)

/** One uniform pair per stand of shoots. No new pipelines, passes, buffers
 * or per-joint uploads. Low detail trims whole plants from the draw tail. */
export class BranchDraw {
  readonly frame = new Float32Array(bareBranches.length)
  private readonly shadow = new Float32Array(bareBranches.length)
  private previous = -Infinity
  private casting = false
  revision = 0
  hidden = 0

  update(s: Settings, sim: Simulation, hz: number) {
    const sites = sim.terrain!.branches!
    let n = branchFrame(s, sim, this.frame)
    while (n && !this.frame[2 * n - 2]) n--
    this.frame.fill(0, 2 * n)
    this.hidden = sites.at(-1)!.end - (n ? sites[n - 1]!.end : 0)
    if (!s.shadows) return
    // Let moving wetness use the existing plant shadow cadence. Preserve
    // immediate slider edits while paused, including a density of zero.
    const last = this.previous
    this.previous = sim.time
    const moving = sim.time > last && Math.floor(sim.time * hz) === Math.floor(last * hz)
    if (moving && this.casting === !!n) return
    this.casting = !!n
    for (let i = 0; i < this.frame.length; i++) {
      if (Math.abs(this.frame[i]! - this.shadow[i]!) > 0.02) {
        this.shadow.set(this.frame)
        this.revision++
        break
      }
    }
  }
}
