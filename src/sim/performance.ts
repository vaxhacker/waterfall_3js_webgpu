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
  private scene = -1
  // Good samples to wait for before a raise, and samples since the last one.
  private patience = 8
  private sinceRaise = Infinity
  /** How many samples in a row this scene has held its pace. */
  calm = 0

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
    this.forget()
    this.streak = this.recovery = 0
    this.secondary = target ? Math.SQRT1_2 : 1
  }
  /** Another scene may fit at a size the last one could not hold. */
  enter(scene: number) {
    if (this.scene === scene) return
    this.scene = scene
    this.forget()
  }
  private forget() {
    this.calm = 0
    this.patience = 8
    this.sinceRaise = Infinity
  }
  get incomingScale() {
    return this.secondary
  }

  // Input is a 400 ms sample of completed animation frames. During a morph
  // budget the next secondary target without resizing the active textures.
  // Excused means other work ran beside the scene: a fast sample still counts,
  // a slow one says nothing about the size.
  sample(fps: number, blending = false, auto = true, idle = false, excused = false) {
    if (!Number.isFinite(fps) || fps < 0) return this.scale
    const target = Math.min(this.goal || 60, this.cap || Infinity)
    const behind = fps < target * (this.goal ? 0.91 : 0.8)
    const low = !idle && behind
    const high = fps > target * 0.97
    // With an idle GPU the processor is what is slow. It needs no more work either.
    if (!behind) this.calm++
    else if (!excused) this.calm = 0
    if (low && excused) {
      this.streak = 0
      return this.scale
    }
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
    if (++this.sinceRaise === 10) this.patience = 8
    if (low) this.streak = Math.min(-1, this.streak - 1)
    else if (high) this.streak = Math.max(1, this.streak + 1)
    else this.streak = 0
    if (this.streak <= (this.goal ? -2 : -3) || this.streak >= this.patience) {
      const before = this.scale
      this.scale = Math.min(
        1,
        Math.max(0.6, Math.round((this.scale + Math.sign(this.streak) * 0.1) * 10) / 10),
      )
      this.streak = 0
      if (this.scale > before) this.sinceRaise = 0
      else if (this.scale < before) {
        // Taking a raise straight back is visible. Wait twice as long to retry.
        if (this.sinceRaise < 10) this.patience = Math.min(128, this.patience * 2)
        this.sinceRaise = Infinity
      }
    }
    return this.scale
  }
}

// Cap before scaling so 4K and 8K also benefit from the transition budget.
export function incomingDimensions(w: number, h: number, budget = 1) {
  const factor = Math.min(1, 1920 / Math.max(w, h)) * budget
  return [Math.max(1, Math.round(w * factor)), Math.max(1, Math.round(h * factor))] as const
}
