/** A detent holds a little past its capture band, without moving either
 * endpoint of the actual control. One instance per axis per gesture. */
export class Detent {
  private held: number | undefined
  get caught() { return this.held !== undefined }
  track(value: number, step: number, band: number, bypass = false) {
    if (bypass || !(step > 0) || !(band > 0)) {
      this.held = undefined
      return value
    }
    if (this.held !== undefined && Math.abs(this.held - value) <= band * 1.65) return this.held
    const stop = Math.round(value / step) * step
    const delta = stop - value, d = Math.abs(delta)
    this.held = d <= band ? stop : undefined
    // Pull toward the notch in the outer band, reaching zero slope at the stop.
    const t = Math.min(1, Math.max(0, (d - band) / band))
    return this.held ?? (value + delta * (1 - t * t * (3 - 2 * t)))
  }
}

/** When two targets overlap, the challenger must be clearly closer. */
export function switchDistance(distance: number, ratio: number, margin = 0) {
  return distance * ratio - margin
}

export function rotateBounds<T extends { wide: number, deep: number }>(box: T, yaw: number) {
  const c = Math.abs(Math.cos(yaw)), d = Math.abs(Math.sin(yaw))
  return { ...box, wide: c * box.wide + d * box.deep, deep: c * box.deep + d * box.wide }
}
