/** A one-second ride in either direction. Independent of tempo, scene
 * ownership and the simulation clock. Reversing never jumps a frame. */
export class ProgramFade {
  black = false
  opacity = 0
  private previous = 0
  toggle(now: number) {
    this.black = !this.black
    this.previous = now
  }
  advance(now: number) {
    if (this.opacity === Number(this.black) || now <= this.previous || !Number.isFinite(now)) return false
    const seconds = (now - this.previous) / 1000
    this.previous = now
    this.opacity = this.black ? Math.min(1, this.opacity+seconds) : Math.max(0, this.opacity-seconds)
    return true
  }
}
