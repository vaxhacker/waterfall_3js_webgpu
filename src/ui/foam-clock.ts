import type { Settings } from '@waterfallsim/studio/scene/settings'
import { cellSize, clusterSpan, landSpan, stopped } from '@waterfallsim/studio/ui/foam-settings'

/** Patterns repeat after this many cells, so their numbers stay small. */
export const repeat = { bubbles: 4096, noise: 256 } as const
const anchor = [150, 0] as const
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
  private cell = 0
  private travel = 0
  private cluster = 0
  private land = 0
  private beat = 0

  /** Move on with the scene. */
  advance(step: number, s: Settings) {
    const way = step * s.foamDrift * 26, [across] = cellSize(s)
    this.time = (this.time + step) % 2600
    this.travel += way
    this.cluster = wrap(this.cluster - way / clusterSpan(s), repeat.noise)
    this.land = wrap(this.land - way / landSpan(s), 1)
    this.beat = wrap(this.beat + step * (1 + s.foamRenew * .45), 2 * Math.PI)
    this.cell = wrap(this.cell - way / across, repeat.bubbles)
    this.made = stopped(s) ? this.made * Math.exp(-step / s.foamLife) : Math.min(1, this.made + step * 1.5)
  }
  /** The numbers the picture is laid out from. */
  layout() {
    const { travel, cell } = this, base = [Math.floor(cell), 0] as const
    return {
      anchor, base, phase: [cell - base[0], 0] as const,
      phases: {
        time: this.time, made: this.made, beatPhase: this.beat, clusterPhase: this.cluster, landPhase: this.land,
        seamPhase: wrap(-travel * .085, repeat.noise), strandPhase: wrap(-travel * .013, repeat.noise),
        poresPhase: wrap(-travel / 8.5, repeat.noise), skinPhase: wrap(-travel / 6.5, repeat.noise), airPhase: wrap(-travel * .05, repeat.noise),
      },
    }
  }
}
