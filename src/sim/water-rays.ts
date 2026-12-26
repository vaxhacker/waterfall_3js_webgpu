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
    this.adaptive = 2
  }
  // Consume whole FPS reporting windows. Require sustained pressure to
  // step down, and a longer stable period before trying a costlier tier.
  sample(fps: number, gpuMs: number, target: number, eligible: boolean) {
    if (this.mode !== 'Auto' || !eligible || fps <= 0) {
      this.streak = 0
      return
    }
    const budget = 1000 / target
    if (fps < target * .93 || gpuMs > budget) {
      this.streak = Math.min(0, this.streak) - 1
      if (this.streak <= -2) {
        this.adaptive = Math.max(0, this.adaptive - 1)
        this.streak = 0
      }
    } else if (fps >= target * .98 && (gpuMs > 0 ? gpuMs < budget * .76 : this.adaptive < 2 || fps > target * 1.2)) {
      this.streak = Math.max(0, this.streak) + 1
      if (this.streak >= 6) {
        this.adaptive = Math.min(3, this.adaptive + 1)
        this.streak = 0
      }
    } else this.streak = 0
  }
}
