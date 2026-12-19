// Require several consecutive reports to avoid resizing on scene changes.
// Capture and fixed-size output always bypass this controller.
export class ResolutionGovernor {
  scale = 1
  private streak = 0
  sample(fps: number) {
    if (fps < 48) this.streak = Math.min(-1, this.streak - 1)
    else if (fps > 58) this.streak = Math.max(1, this.streak + 1)
    else this.streak = 0
    if (this.streak <= -3 || this.streak >= 8) {
      this.scale = Math.min(
        1,
        Math.max(0.6, Math.round((this.scale + Math.sign(this.streak) * 0.1) * 10) / 10),
      )
      this.streak = 0
    }
    return this.scale
  }
}
