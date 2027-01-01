import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { isMacro, macroKeys } from '@waterfallsim/studio/scene/macro-dials'
import { macros, writeMaster } from '@waterfallsim/studio/scene/macros'
import { carryFeedback } from '@waterfallsim/studio/scene/modulation'
import { playOctopus } from '@waterfallsim/studio/scene/octopus'
import { slideHolds } from '@waterfallsim/studio/scene/rock-slide'
import { relativeValue } from '@waterfallsim/studio/scene/route-value'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

export function shifted(key: Parameter, value: number, amount: number) {
  return relativeValue(key, value, amount)
}

/** Hold routes are sampled before normal scene modulation. Adjust and Absolute
 * write settings. The editable scene, Undo, saves and scene links never see a hold. */
export class ControlFrame {
  private offsets: ReadonlyMap<Parameter, number> = new Map()
  get active() { return !!this.offsets.size }

  snapshot() {
    const copy = new ControlFrame()
    copy.update(this.offsets)
    return copy
  }

  update(next: ReadonlyMap<Parameter, number>) {
    if (next === this.offsets || (next.size === this.offsets.size && [...next].every(([key, value]) => this.offsets.get(key) === value))) return false
    this.offsets = next
    return true
  }

  sample(base: Settings) {
    if (!this.active) return base
    const frame = carryFeedback(base, draftFrame(base))
    // Direct routes to the children of a macro add to its moving position.
    for (const [key, amount] of this.offsets) if (isMacro(key)) {
      frame[key] = shifted(key, base[key], amount)
      writeMaster(base, frame, key, macros(base)[macroKeys.indexOf(key)]?.targets ?? [])
    }
    // A macro may also move the input. Fan out the combined motion
    // before adding each child's own offset. No sensor has run yet.
    const { source, targets } = base.octopus
    const amount = this.offsets.get(source)
    if (amount !== undefined) frame[source] = shifted(source, frame[source], amount)
    if (targets.length && frame[source] !== base[source] && !slideHolds(source, base))
      playOctopus(base, frame, targets, frame[source])
    for (const [key, amount] of this.offsets) if (key !== source && !isMacro(key))
      frame[key] = shifted(key, frame[key], amount)
    if (slideHolds('lip', base)) frame.lip = base.lip
    return frame
  }
}
