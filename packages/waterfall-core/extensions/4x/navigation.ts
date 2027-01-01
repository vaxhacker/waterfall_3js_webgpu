export type Point = { x: number; y: number }
type Star = Point & { z: number }
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const openingTilt = Math.PI * 0.11

// The camera centre lives in normalized chart coordinates. Rotations keep
// that 3D point fixed, even at the poles and after resizing.
export class MapCamera {
  x = 0.5
  y = 0.5
  z = 0
  zoom = 1
  angle = 0
  tilt = openingTilt
  private width = 1
  private height = 1
  private cx = 0
  private cy = 0
  private relief = 0
  private distance = 1

  resize(w: number, h: number, left = 0) {
    const top = Math.max(72, h * 0.12)
    const bottom = h - (w <= 760 && h >= 600 ? Math.max(132, Math.min(h * 0.2, 160)) : Math.min(h * 0.2, 140))
    this.width = (w - left) * 0.82
    this.height = Math.max(120, bottom - top)
    this.cx = (w + left) / 2
    this.cy = (top + bottom) / 2
    this.relief = Math.min(this.width, this.height) * 0.135
    this.distance = Math.max(w, h) * 2.05
  }
  reset() {
    this.x = this.y = 0.5
    this.z = 0
    this.tilt = openingTilt
    this.angle = 0
    this.zoom = 1
  }
  rotate(turn: number, tilt: number) {
    this.angle = (this.angle + turn) % (2 * Math.PI)
    this.tilt = (this.tilt + tilt) % (2 * Math.PI)
  }
  project(p: Star) {
    const dx = (p.x - this.x) * this.width,
      dy = (p.y - this.y) * this.height
    const c = Math.cos(this.angle),
      s = Math.sin(this.angle),
      ct = Math.cos(this.tilt),
      st = Math.sin(this.tilt)
    const x = c * dx - s * dy,
      y = s * dx + c * dy,
      z = (p.z - this.z) * this.relief
    const scale = this.zoom / (1 - (y * st + z * ct) / this.distance)
    const zero = -this.z * this.relief
    const base = this.zoom / (1 - (y * st + zero * ct) / this.distance)
    return {
      x: this.cx + x * scale,
      y: this.cy + (y * ct - z * st) * scale,
      scale,
      plane: { x: this.cx + x * base, y: this.cy + (y * ct - zero * st) * base },
    }
  }
  /** Project the overview footprint onto the orbital plane. At the
   * horizon use a finite camera-facing plane instead of an infinite one. */
  unproject(p: Point, z = 0): Point {
    const dx = (p.x - this.cx) / this.zoom
    const dy = (p.y - this.cy) / this.zoom
    const ct = Math.cos(this.tilt),
      st = Math.sin(this.tilt)
    const elevation = (z - this.z) * this.relief
    const divisor = ct + (dy * st) / this.distance
    const y =
      Math.abs(divisor) < 1e-5 ? dy : (dy * (1 - (elevation * ct) / this.distance) + elevation * st) / divisor
    const x = dx * (1 - (y * st + elevation * ct) / this.distance)
    const c = Math.cos(this.angle),
      s = Math.sin(this.angle)
    return { x: this.x + (x * c + y * s) / this.width, y: this.y + (y * c - x * s) / this.height }
  }
  center(p: Point) {
    this.x = clamp(p.x, 0, 1)
    this.y = clamp(p.y, 0, 1)
  }
  // Drag in the plane of the screen through the picked star. Intersecting
  // the galactic plane instead would become singular when viewed edge-on.
  grab(from: Point, to: Point, anchor?: number | Star, by = 1) {
    const c = Math.cos(this.angle),
      s = Math.sin(this.angle)
    const ct = Math.cos(this.tilt),
      st = Math.sin(this.tilt)
    const before = this.zoom
    let depth = 1
    if (typeof anchor === 'object') depth = before / this.project(anchor).scale
    else if (anchor !== undefined) {
      // Older SDK calls supply elevation alone. At the horizon this does
      // not identify a unique point, so use the central depth there.
      const denom = ct + ((from.y - this.cy) * st) / (before * this.distance)
      if (Math.abs(denom) > 1e-6)
        depth = clamp((ct - ((anchor - this.z) * this.relief) / this.distance) / denom, 0.25, 1.75)
    }
    this.zoom = clamp(before * by, 0.55, 12)
    const dx = depth * ((from.x - this.cx) / before - (to.x - this.cx) / this.zoom)
    const dy = depth * ((from.y - this.cy) / before - (to.y - this.cy) / this.zoom)
    const margin = 0.12 / this.zoom
    this.x = clamp(this.x + (dx * c + dy * ct * s) / this.width, -margin, 1 + margin)
    this.y = clamp(this.y + (dy * ct * c - dx * s) / this.height, -margin, 1 + margin)
    this.z = clamp(this.z - (dy * st) / this.relief, -1 - 2.5 / this.zoom, 1 + 2.5 / this.zoom)
  }
  pan(dx: number, dy: number) {
    this.grab({ x: this.cx, y: this.cy }, { x: this.cx + dx, y: this.cy + dy })
  }
  magnify(by: number, pivot?: Point, anchor?: number | Star) {
    const p = pivot ?? { x: this.cx, y: this.cy }
    this.grab(p, p, anchor, by)
  }
  focus(star: Star) {
    this.x = star.x
    this.y = star.y
    this.z = star.z
  }
}
