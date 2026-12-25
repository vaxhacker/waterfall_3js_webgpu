import type { AltarVertex } from './altar'

export type Point = AltarVertex
type Face = (a: Point, b: Point, c: Point, material: number, shade: number) => void
export type Sculpture = ReturnType<typeof sculpt>

const tau = 2 * Math.PI
const cross = ([x, y, z]: Point, [u, v, w]: Point): Point => [y * w - z * v, z * u - x * w, x * v - y * u]
const unit = ([x, y, z]: Point): Point => {
  const length = Math.hypot(x, y, z) || 1
  return [x / length, y / length, z / length]
}
const world = ([x, y, z]: Point): Point => [x - 0.52, y, z + 3.14]

// Work in metres local to the centre of the tabletop. Compose both studio
// and scene meshes from the same outward-wound, closed cross sections.
export function sculpt(face: Face) {
  const tri = (a: Point, b: Point, c: Point, tone: number) => face(world(a), world(b), world(c), 4, tone)
  const quad = (a: Point, b: Point, c: Point, d: Point, tone: number) => {
    tri(a, b, c, tone)
    tri(a, c, d, tone)
  }
  function skin(lower: Point[], upper: Point[], tone: number) {
    const size = Math.max(lower.length, upper.length)
    for (let i = 0; i < size; ++i) {
      const j = (i + 1) % size
      const a = lower[i % lower.length],
        b = lower[j % lower.length]
      const c = upper[j % upper.length],
        d = upper[i % upper.length]
      if (!a || !b || !c || !d) continue
      if (lower.length > 1) tri(a, b, c, tone)
      if (upper.length > 1) tri(a, c, d, tone)
    }
  }
  function box([x, y, z]: Point, [w, h, d]: Point, tone: number, yaw = 0) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    function ring(height: number): [Point, Point, Point, Point] {
      const corner = (a: number, b: number): Point => [x + a * c + b * s, height, z + b * c - a * s]
      return [corner(-w, d), corner(w, d), corner(w, -d), corner(-w, -d)]
    }
    const lo = ring(y - h),
      hi = ring(y + h)
    skin(lo, hi, tone)
    quad(lo[3], lo[2], lo[1], lo[0], tone)
    quad(hi[0], hi[1], hi[2], hi[3], tone)
  }
  const ring = (x: number, y: number, z: number, w: number, d: number, sides: number) =>
    Array.from(
      { length: sides },
      (_, i): Point => [x + w * Math.sin((i * tau) / sides), y, z + d * Math.cos((i * tau) / sides)],
    )
  function oval([x, y, z]: Point, [w, h, d]: Point, tone: number, sides = 10, stacks = 6) {
    let last: Point[] = [[x, y - h, z]]
    for (let i = 1; i < stacks; i++) {
      const r = Math.sin((Math.PI * i) / stacks)
      const row = ring(x, y - h * Math.cos((Math.PI * i) / stacks), z, w * r, d * r, sides)
      skin(last, row, tone)
      last = row
    }
    skin(last, [[x, y + h, z]], tone)
  }
  function lathe(x: number, z: number, profile: [number, number, number][], sides = 12) {
    const top = profile.at(-1)
    if (!profile[0] || !top) return
    let last: Point[] = [[x, profile[0][0], z]]
    for (const [y, r, tone] of profile) {
      const row = ring(x, y, z, r, r, sides)
      skin(last, row, tone)
      last = row
    }
    const [y, , tone] = top
    skin(last, [[x, y, z]], tone)
  }
  // Transport a perpendicular pair along the curve so sweeping past a
  // vertical tangent never swaps the seam to the other side.
  function tube(points: Point[], radii: number[] | number, tone: number, sides = 8) {
    const tip = points.at(-1)
    if (!points[0] || !tip || points.length < 2) return
    let last = [points[0]]
    let axis: Point | undefined
    for (const [i, [x, y, z]] of points.entries()) {
      const a = points[Math.max(i - 1, 0)],
        b = points[Math.min(i + 1, points.length - 1)]
      if (!a || !b) continue
      const dir = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
      const ref: Point = Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]
      let v = cross(dir, axis ?? ref)
      if (Math.hypot(...v) < 0.001) v = cross(dir, ref)
      v = unit(v)
      const u = unit(cross(v, dir))
      axis = u
      const radius = typeof radii === 'number' ? radii : radii[i]
      if (!radius) throw Error('Missing radius in altar carving')
      const row = Array.from({ length: sides }, (_, j): Point => {
        const c = radius * Math.cos((tau * j) / sides),
          s = radius * Math.sin((tau * j) / sides)
        return [x + c * u[0] + s * v[0], y + c * u[1] + s * v[1], z + c * u[2] + s * v[2]]
      })
      skin(last, row, tone)
      last = row
    }
    skin(last, [tip], tone)
  }
  return { tri, quad, box, oval, tube, lathe }
}
