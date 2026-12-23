// A target is local to the display and never travels with a shared scene.
export const frameTargets = [0, 24, 30, 40, 45, 60, 90, 120, 144] as const
export type FrameTarget = (typeof frameTargets)[number]

export class ResolutionGovernor {
  scale = 1
  cap = 0
  private streak = 0
  private goal: FrameTarget = 0
  private secondary = 1
  private recovery = 0

  get target() {
    return this.goal
  }
  set target(value: FrameTarget) {
    if (this.goal === value) return
    this.goal = value
    this.streak = this.recovery = 0
    // Rendering two worlds at 1/sqrt(2) scale costs about one screen of
    // shaded pixels. Only the arriving world gets this initial discount.
    this.secondary = value ? Math.SQRT1_2 : 1
  }
  configure(target: FrameTarget, cap: number) {
    this.target = target
    this.cap = cap
    this.scale = 1
    this.streak = this.recovery = 0
    this.secondary = target ? Math.SQRT1_2 : 1
  }
  get incomingScale() {
    return this.secondary
  }

  // Input is a 400 ms sample of completed animation frames. During a morph
  // budget the next secondary target without resizing the active textures.
  sample(fps: number, blending = false, auto = true, idle = false) {
    if (!Number.isFinite(fps) || fps < 0) return this.scale
    const target = Math.min(this.goal || 60, this.cap || Infinity)
    const low = !idle && fps < target * (this.goal ? 0.91 : 0.8)
    const high = fps > target * 0.97
    if (blending && this.goal) {
      if (low) {
        this.secondary = Math.max(0.4, this.secondary - 0.1)
        this.recovery = 0
      } else if (high && ++this.recovery >= 4) {
        this.secondary = Math.min(1, this.secondary + 0.05)
        this.recovery = 0
      } else if (!high) this.recovery = 0
      this.streak = 0
      return this.scale
    }
    if (!auto) return this.scale
    if (low) this.streak = Math.min(-1, this.streak - 1)
    else if (high) this.streak = Math.max(1, this.streak + 1)
    else this.streak = 0
    if (this.streak <= (this.goal ? -2 : -3) || this.streak >= 8) {
      this.scale = Math.min(
        1,
        Math.max(0.6, Math.round((this.scale + Math.sign(this.streak) * 0.1) * 10) / 10),
      )
      this.streak = 0
    }
    return this.scale
  }
}

// Cap before scaling so 4K and 8K also benefit from the transition budget.
export function incomingDimensions(w: number, h: number, budget = 1) {
  const factor = Math.min(1, 1920 / Math.max(w, h)) * budget
  return [Math.max(1, Math.round(w * factor)), Math.max(1, Math.round(h * factor))] as const
}
