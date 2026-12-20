/** Scheduled times run ahead of the listener. Expose only the fraction
 * of the note actually being heard, even during fast tempo changes. */
export class PulseClock {
  private readonly beats: { step: number; time: number; seconds: number }[] = []
  remember(step: number, time: number, seconds: number) {
    this.beats.push({ step, time, seconds })
    if (this.beats.length > 6) this.beats.shift()
  }
  at(time: number) {
    for (let i = this.beats.length - 1; i >= 0; i--) {
      const point = this.beats[i]!
      if (point.time <= time) return point.step + Math.min(1, (time - point.time) / point.seconds)
    }
    return undefined
  }
  clear() {
    this.beats.length = 0
  }
}
