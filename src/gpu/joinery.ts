import { tau, type Point } from '@waterfallsim/studio/graphics/waterfront-parts'

/** One finish for a triangle, or one per corner. The fraction carries wear. */
type Finish = number | readonly [number, number, number]
export type Skin = (a: Point, b: Point, c: Point, finish: Finish, na?: Point, nb?: Point, nc?: Point) => void
export type Mesh = (
  a: Point,
  b: Point,
  c: Point,
  kind: number,
  finish: Finish,
  na?: Point,
  nb?: Point,
  nc?: Point,
) => void

const less = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const plus = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const unit = ([x, y, z]: Point): Point => {
  const k = 1 / (Math.hypot(x, y, z) || 1)
  return [x * k, y * k, z * k]
}
export const along = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

/** Turn and move a part, with its normals. */
export function placed(draw: Skin, [x, y, z]: Point, yaw = 0, size = 1): Skin {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const spin = ([u, v, w]: Point): Point => [c * u + s * w, v, c * w - s * u]
  const at = (p: Point): Point => {
    const [u, v, w] = spin(p)
    return [x + size * u, y + size * v, z + size * w]
  }
  return (p, q, r, finish, a, b, d) =>
    draw(at(p), at(q), at(r), finish, a && spin(a), b && spin(b), d && spin(d))
}

/** A smooth skin over rows of points. `side` picks the face that takes the light. */
export function sheet(draw: Skin, rows: readonly (readonly Point[])[], finish: readonly number[], side = 1) {
  const near = <T>(list: readonly T[], i: number) => list[Math.max(0, Math.min(list.length - 1, i))]!
  const normal = (j: number, i: number): Point => {
    const u = less(near(rows[j]!, i + 1), near(rows[j]!, i - 1))
    const v = less(near(rows, j + 1)[i]!, near(rows, j - 1)[i]!)
    const [x, y, z] = unit(cross(u, v))
    return [x * side, y * side, z * side]
  }
  let below = rows[0]!.map((_, i) => normal(0, i))
  for (let j = 1; j < rows.length; j++) {
    const above = rows[j]!.map((_, i) => normal(j, i))
    const p = rows[j - 1]!,
      q = rows[j]!,
      f = finish[j - 1]!,
      g = finish[j]!
    for (let i = 1; i < p.length; i++) {
      draw(p[i - 1]!, p[i]!, q[i]!, [f, f, g], below[i - 1], below[i], above[i])
      draw(p[i - 1]!, q[i]!, q[i - 1]!, [f, g, g], below[i - 1], above[i], above[i - 1])
    }
    below = above
  }
}

/** Sweep a round section, or an oval one, along a path. A very short step
 * with a new radius makes a shoulder. A zero radius closes an end. */
export function tube(
  draw: Skin,
  path: readonly Point[],
  radii: readonly (number | readonly [number, number])[],
  finish: number,
  sides = 8,
  plane: Point = [0, 0, 1],
) {
  const oval = radii.map(r => (typeof r === 'number' ? ([r, r] as const) : r))
  const rings = path.map((p, i) => {
    const axis = unit(less(path[i + 1] ?? p, path[i - 1] ?? p))
    const u = unit(cross(plane, axis)),
      v = cross(axis, u)
    const [rx, ry] = oval[i]!
    const out = (x: number, y: number): Point => [
      u[0] * x + v[0] * y,
      u[1] * x + v[1] * y,
      u[2] * x + v[2] * y,
    ]
    return Array.from({ length: sides + 1 }, (_, k) => {
      const c = Math.cos((tau * k) / sides),
        s = Math.sin((tau * k) / sides)
      return { p: plus(p, out(rx * c, ry * s)), n: unit(out((ry || 1) * c, (rx || 1) * s)) }
    })
  })
  for (let i = 1; i < path.length; i++) {
    const a = rings[i - 1]!,
      b = rings[i]!,
      r = oval[i - 1]!,
      q = oval[i]!
    // Lean the normals with the taper, so shoulders and caps take the light.
    const axis = less(path[i]!, path[i - 1]!),
      run = Math.hypot(...axis)
    const drop = (r[0] + r[1] - q[0] - q[1]) / (2 * run)
    const lean = ({ n }: { n: Point }) => unit(plus(n, along([0, 0, 0], axis, drop / run)))
    for (let j = 1; j <= sides; j++) {
      const c = a[j - 1]!,
        d = a[j]!,
        e = b[j - 1]!,
        f = b[j]!
      if (r[0]) draw(c.p, d.p, f.p, finish, lean(c), lean(d), lean(f))
      if (q[0]) draw(c.p, f.p, e.p, finish, lean(c), lean(f), lean(e))
    }
  }
}
