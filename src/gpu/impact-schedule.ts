import { jetImpacts } from '@waterfallsim/studio/scene/drains'
import type { Impact, Simulation } from '@waterfallsim/studio/scene/dynamics'
import { MAX_IMPACTS, STEP } from '@waterfallsim/studio/scene/wave-step'
import { foundry } from '@waterfallsim/studio/scene/foundry'
import type { Settings } from '@waterfallsim/studio/scene/settings'

const outlets = foundry.controls.outfallCount[2]
const hitStride = 64 // Six low bits of Step.input.x hold the count. See waves.wgsl.

/** One GPU upload per display frame. Give each fixed tick its own contiguous
 * span so the shader never tests unrelated hits in the per-cell loop. */
export class ImpactSchedule {
  readonly data: Float32Array
  private readonly offsets: Uint16Array
  private readonly sizes: Uint16Array
  private readonly ticks = new Uint16Array(MAX_IMPACTS)

  constructor(capacity: number) {
    const max = MAX_IMPACTS + capacity * outlets
    if (MAX_IMPACTS + outlets >= hitStride || max > 65535) throw Error('Wave contact storage exceeded')
    this.data = new Float32Array(max * 4)
    this.offsets = new Uint16Array(capacity)
    this.sizes = new Uint16Array(capacity)
  }

  private append(tick: number, hit: Impact) {
    const size = this.sizes[tick]!
    const at = 4 * (this.offsets[tick]! + size)
    this.data[at] = hit.x
    this.data[at + 1] = hit.z
    this.data[at + 2] = hit.strength
    this.data[at + 3] = hit.radius
    this.sizes[tick] = size + 1
  }

  /** Timed CPU impacts can be out of order. An explicit impact added by a
   * caller without a timestamp happened at the current simulation time. */
  pack(sim: Simulation, s: Settings, steps: number) {
    const contacts = sim.impacts
    const jets = s.outfallCount > 0 && s.outfallFlow > 0 && s.freeze < 100
    const jetCount = jets ? Math.round(s.outfallCount) : 0
    this.sizes.fill(0, 0, steps)
    if (!contacts.length && !jets) return 0
    const count = Math.min(contacts.length, MAX_IMPACTS)
    for (let i = 0; i < count; i++) {
      const age = (sim.time - (contacts[i]!.time ?? sim.time)) / STEP
      const tick = Math.min(steps - 1, Math.max(0, steps - 1 - Math.round(age)))
      this.ticks[i] = tick
      this.sizes[tick] = this.sizes[tick]! + 1
    }
    let first = 0
    for (let tick = 0; tick < steps; tick++) {
      this.offsets[tick] = first
      first += this.sizes[tick]! + jetCount
      this.sizes[tick] = 0
    }
    for (let i = 0; i < count; i++) this.append(this.ticks[i]!, contacts[i]!)
    contacts.length = 0
    // Continuous outlets add momentum at every physics tick. They have
    // reserved space so a splash cannot starve a pipe, or vice versa.
    if (jets) {
      for (let tick = 0; tick < steps; tick++) {
        const time = sim.time - (steps - 1 - tick) * STEP
        for (const hit of jetImpacts(s, STEP, time)) this.append(tick, hit)
      }
    }
    return first * 4
  }

  span(tick: number) {
    const count = this.sizes[tick]!
    return count ? this.offsets[tick]! * hitStride + count : 0
  }
}
