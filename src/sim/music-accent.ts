/** Rising edges for tour timing. Use input power before the visual envelope
 * so a slow release, negative route or closed fader cannot invent a beat. */
export class AccentMeter {
  private baseline = 0
  private variation = 0
  private cooldown = 0
  private high = false
  count = 0

  reset() {
    this.baseline = this.variation = this.cooldown = 0
    this.high = false
  }

  sample(energy: number, audible: boolean, dt: number) {
    this.cooldown = Math.max(0, this.cooldown - dt)
    const rise = energy - this.baseline
    // The threshold tracks both the bed and the RMS of positive rises. A rise sets
    // high even inside the 140 ms cooldown. After one 1 ms pulse, a sustained step
    // at 100 ms counts no second hit when the timer expires. Moving it to 180 ms
    // gives two hits.
    const threshold = Math.max(this.baseline * 0.12, 1.8 * Math.sqrt(this.variation))
    if (!audible || rise <= threshold * 0.35) this.high = false
    if (audible && !this.high && rise > threshold) {
      if (!this.cooldown) {
        this.count = (this.count + 1) >>> 0
        this.cooldown = 0.14
      }
      this.high = true
    }
    this.baseline += rise * -Math.expm1(-dt / (rise > 0 ? 0.09 : 0.055))
    this.variation += (Math.max(0, rise) ** 2 - this.variation) * -Math.expm1(-dt / 0.38)
  }
}
