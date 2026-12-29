import { logarithmicDial } from '@waterfallsim/sdk/parameters'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { isMacro, macroKeys } from '@waterfallsim/studio/scene/macro-dials'
import { macros, writeMaster } from '@waterfallsim/studio/scene/macros'
import { carryFeedback } from '@waterfallsim/studio/scene/modulation'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'

export function shifted(key: Parameter, value: number, amount: number) {
  const [, min, max, step] = controls[key]
  const next = logarithmicDial(key) ? value * (max / min) ** amount : value + (max - min) * amount
  return Math.min(max, Math.max(min, step === 1 ? Math.round(next) : next))
}

/** Hold routes are sampled before normal scene modulation. Only Adjust writes
 * settings. The editable scene, Undo, saves and scene links never see a hold. */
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
    for (const [key, amount] of this.offsets) if (!isMacro(key))
      frame[key] = shifted(key, frame[key], amount)
    return frame
  }
}
