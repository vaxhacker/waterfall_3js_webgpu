export const rayModes = ['Off', 'Auto', 'High', 'Ultra'] as const
export type RayMode = typeof rayModes[number]
const key = 'cascade.water-rays.v1'

/** Independent of Auto fit and scene files. Levels correspond to the live
 * shader budgets (0 disabled, 1 economical, 2 high, 3 ultra). */
export class WaterRays {
  mode: RayMode = 'Auto'
  saved = true
  private adaptive = 2
  private streak = 0

  // Reduce the linear size of the reflection depth and color together.
  // A moderate overrun gets a smaller mirror before abandoning High.
  private reduced = false
  get scale() {
    if (this.mode !== 'Auto') return 1
    return this.adaptive <= 1 ? .6 : this.reduced ? .75 : 1
  }
  // Halfway through the six good windows required for a High to Ultra
  // upgrade. Recovering a reduced mirror does not start a survey.
  get approachingUltra() {
    return this.mode === 'Auto' && this.adaptive === 2 && !this.reduced && this.streak === 3
  }
  get level() {
    return this.mode === 'Auto' ? this.adaptive : rayModes.indexOf(this.mode)
  }
  load() {
    try {
      const mode = localStorage.getItem(key)
      this.mode = rayModes.find((entry) => entry === mode) ?? 'Auto'
    } catch { this.saved = false }
  }
  select(mode: RayMode) {
    this.mode = mode
    this.reset()
    try {
      localStorage.setItem(key, mode)
      this.saved = true
    } catch { this.saved = false }
  }
  reset() {
    this.streak = 0
    this.reduced = false
    this.adaptive = 2
  }
  // Consume whole FPS reporting windows. Require sustained pressure to
  // step down, and a longer stable period before trying a costlier tier.
  sample(fps: number, gpuMs: number, target: number, eligible: boolean, gpuIdle = false) {
    if (this.mode !== 'Auto' || !eligible || fps <= 0) {
      this.streak = 0
      return
    }
    const budget = 1000 / target
    // A slow compositor or CPU can miss vsync with an empty GPU queue.
    // Do not pay for that delay by cutting rays. If they were already
    // shed, sustained spare GPU time can restore Economy on its own.
    const spare = gpuIdle && gpuMs > 0 && gpuMs < budget * .5
    if ((!spare && fps < target * .93) || gpuMs > budget) {
      this.streak = Math.min(0, this.streak) - 1
      if (this.streak <= -2) {
        if (this.adaptive >= 2 && !this.reduced && fps >= target * .8 && gpuMs < budget * 1.25) {
          this.reduced = true
        } else {
          this.adaptive = Math.max(0, this.adaptive - 1)
          this.reduced = this.adaptive === 2
        }
        this.streak = 0
      }
    } else if ((spare && !this.adaptive) ||
        (fps >= target * .98 && (gpuMs > 0 ? gpuMs < budget * .76 : this.reduced || this.adaptive < 2 || fps > target * 1.2))) {
      this.streak = Math.max(0, this.streak) + 1
      if (this.streak >= 6) {
        if (this.adaptive === 1) this.reduced = true
        if (this.adaptive >= 2 && this.reduced) this.reduced = false
        else this.adaptive = Math.min(3, this.adaptive + 1)
        this.streak = 0
      }
    } else this.streak = 0
  }
}
