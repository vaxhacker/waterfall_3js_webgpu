import type { Settings } from '../sim/settings'
import { cellSize, clusterSpan, landSpan, slice, stopped } from './foam-settings'

/** Patterns repeat after this many cells, so their numbers stay small. */
export const repeat = { bubbles: 4096, noise: 256 } as const
const home = [150, 0] as const
const wrap = (value: number, period: number) => ((value % period) + period) % period

/** Where the raft has got to. Its place is kept in bubbles, not in distance:
 * the bubble at the anchor stays put when their size changes, however long
 * the raft has drifted, and the others spread out from there. */
export class FoamClock {
  /** Seconds. */
  time = 0
  /** 1 while the falls make foam. It runs down after they stop. */
  made = 1
  /** The bubble that stands at the anchor, counted from the first. */
  private readonly cell: [x: number, y: number] = [0, 0]
  private anchor: readonly [x: number, y: number] = home
  private held = false
  private travel = 0
  private cluster = 0
  private land = 0
  private beat = 0

  /** Move on with the scene. */
  advance(step: number, s: Settings) {
    const way = step * s.foamDrift * 26, [across] = cellSize(s), [x, y] = this.anchor
    this.time = (this.time + step) % 2600
    this.travel += way
    this.cluster = wrap(this.cluster - way / clusterSpan(s), repeat.noise)
    this.land = wrap(this.land - way / landSpan(s), 1)
    this.beat = wrap(this.beat + step * (1 + s.foamRenew * .45), 2 * Math.PI)
    // A held bubble drifts on and takes the anchor along, up to the edge.
    if (this.held && x + way < slice.width) this.anchor = [x + way, y]
    else this.cell[0] = wrap(this.cell[0] - way / across, repeat.bubbles)
    this.made = stopped(s) ? this.made * Math.exp(-step / s.foamLife) : Math.min(1, this.made + step * 1.5)
  }
  /** The bubble at this place is the one to grow. */
  hold(x: number, y: number, s: Settings) {
    this.pinTo([x, y], s)
    this.held = true
  }
  letGo(s: Settings) {
    this.pinTo(home, s)
    this.held = false
  }
  /** Another anchor for the same picture. */
  private pinTo(to: readonly [x: number, y: number], s: Settings) {
    const { cell, anchor: [x, y] } = this, [across, up, lean] = cellSize(s), right = to[0] - x, above = to[1] - y
    cell[0] = wrap(cell[0] + (right - lean * above) / across, repeat.bubbles)
    cell[1] = wrap(cell[1] + above / up, repeat.bubbles)
    this.anchor = to
  }
  /** The numbers the picture is laid out from. */
  layout() {
    const { travel, cell: [x, y], anchor } = this, base = [Math.floor(x), Math.floor(y)] as const
    return {
      anchor, base, phase: [x - base[0], y - base[1]] as const,
      phases: {
        time: this.time, made: this.made, beatPhase: this.beat, clusterPhase: this.cluster, landPhase: this.land,
        seamPhase: wrap(-travel * .085, repeat.noise), strandPhase: wrap(-travel * .013, repeat.noise),
        poresPhase: wrap(-travel / 8.5, repeat.noise), skinPhase: wrap(-travel / 6.5, repeat.noise), airPhase: wrap(-travel * .05, repeat.noise),
      },
    }
  }
}
