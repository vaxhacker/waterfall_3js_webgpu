/** A detent holds a little past its capture band, without moving either
 * endpoint of the actual control. One instance per axis per gesture. */
export class Detent {
  private held: number | undefined
  private departing: number | undefined
  /** On a rotary scale, ease back into the exact values next to a stop.
   * Catching a notch and then advancing by one degree must be possible. */
  turn(value: number, step: number, band: number) {
    const old = this.held
    const raw = this.track(value, step, band)
    if (this.caught) this.departing = undefined
    else if (old !== undefined) this.departing = old
    if (this.departing === undefined) return raw
    const offset = value - this.departing
    const span = Math.min(step * .45, 3.5 * band)
    const release = band * 1.65
    if (Math.abs(offset) >= span || span <= release) {
      this.departing = undefined
      return raw
    }
    const t = Math.max(0, (Math.abs(offset) - release) / (span - release))
    return this.departing + Math.sign(offset) * span * t * t * (2 - t)
  }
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
