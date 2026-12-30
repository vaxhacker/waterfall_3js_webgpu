export type Point = { x: number; y: number }
type Star = Point & { z: number }
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const openingTilt = Math.PI * 0.11

// The camera centre lives in normalized chart coordinates. The perspective
// transform and its inverse share the same elevation plane for each gesture.
export class MapCamera {
  x = 0.5
  y = 0.5
  zoom = 1
  angle = 0
  tilt = openingTilt
  private width = 1
  private height = 1
  private cx = 0
  private cy = 0
  private relief = 0
  private distance = 1

  resize(w: number, h: number) {
    const top = Math.max(72, h * 0.12)
    const bottom = h - (w <= 760 && h >= 600 ? Math.max(132, Math.min(h * 0.2, 160)) : Math.min(h * 0.2, 140))
    this.width = w * 0.82
    this.height = Math.max(120, bottom - top)
    this.cx = w / 2
    this.cy = (top + bottom) / 2
    this.relief = Math.min(this.width, this.height) * 0.135
    this.distance = Math.max(w, h) * 2.05
  }
  reset() {
    this.x = this.y = 0.5
    this.tilt = openingTilt
    this.angle = 0
    this.zoom = 1
  }
  rotate(turn: number, tilt: number) {
    this.angle = (this.angle + turn) % (2 * Math.PI)
    this.tilt = clamp(this.tilt + tilt, -Math.PI * 0.39, Math.PI * 0.39)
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
      z = p.z * this.relief
    const scale = this.zoom / (1 - (y * st + z * ct) / this.distance)
    const base = this.zoom / (1 - (y * st) / this.distance)
    return {
      x: this.cx + x * scale,
      y: this.cy + (y * ct - z * st) * scale,
      scale,
      plane: { x: this.cx + x * base, y: this.cy + y * ct * base },
    }
  }
  // Displacement from the view centre on a plane through the grabbed star.
  private offset(p: Point, z: number) {
    const v = (p.y - this.cy) / this.zoom
    const h = z * this.relief
    const st = Math.sin(this.tilt),
      ct = Math.cos(this.tilt)
    const y = (v * (1 - (h * ct) / this.distance) + h * st) / Math.max(0.15, ct + (v * st) / this.distance)
    const x = ((p.x - this.cx) / this.zoom) * (1 - (y * st + h * ct) / this.distance)
    const c = Math.cos(this.angle),
      s = Math.sin(this.angle)
    return { x: (x * c + y * s) / this.width, y: (y * c - x * s) / this.height }
  }
  /** Map overview and gestures share the same inverse camera transform. */
  unproject(p: Point, z = 0): Point {
    const delta = this.offset(p, z)
    return { x: this.x + delta.x, y: this.y + delta.y }
  }
  center(p: Point) {
    this.x = clamp(p.x, 0, 1)
    this.y = clamp(p.y, 0, 1)
  }
  private shift(from: Point, to: Point) {
    const margin = 0.12 / this.zoom
    this.x = clamp(this.x + from.x - to.x, -margin, 1 + margin)
    this.y = clamp(this.y + from.y - to.y, -margin, 1 + margin)
  }
  grab(from: Point, to: Point, z = 0, by = 1) {
    const anchor = this.offset(from, z)
    this.zoom = clamp(this.zoom * by, 0.55, 12)
    this.shift(anchor, this.offset(to, z))
  }
  pan(dx: number, dy: number) {
    this.grab({ x: this.cx, y: this.cy }, { x: this.cx + dx, y: this.cy + dy })
  }
  magnify(by: number, pivot?: Point, z = 0) {
    const p = pivot ?? { x: this.cx, y: this.cy }
    this.grab(p, p, z, by)
  }
  focus(star: Star) {
    this.x = star.x
    this.y = star.y
    const offset = this.offset({ x: this.cx, y: this.cy }, star.z)
    this.x -= offset.x
    this.y -= offset.y
  }
}
