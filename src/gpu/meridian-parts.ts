export type Point = [number, number, number]
export type Triangle = (a: Point, b: Point, c: Point, kind: number, finish: number) => void
export type Surface = (a: Point, b: Point, c: Point, finish: number) => void
export type Profile = readonly (readonly [height: number, radius: number, finish: number])[]

export const tau = 2 * Math.PI
export const origin: Point = [0, 0, 0]

// The second attribute identifies the finish. Only buried supports use
// the ordinary solid material, so waves can pass below the timber deck.
export const footing = 0.82,
  stone = 10,
  brass = 11,
  copper = 12,
  enamel = 13,
  oak = 14,
  iron = 15,
  glass = 16,
  crystal = 17,
  rope = 18,
  ivory = 19,
  sapphire = 20

// Fixed pieces are in world space. Moving pieces keep their local positions
// around the axle, including in the shadow and reflected camera passes.
export function fixed(tri: Triangle, [x, y, z]: Readonly<Point>, yaw: number, size: number): Surface {
  const c = Math.cos(yaw) * size,
    s = Math.sin(yaw) * size
  const point = ([u, v, w]: Point): Point => [x + c * u + s * w, y + size * v, z - s * u + c * w]
  return (a, b, c, finish) => tri(point(a), point(b), point(c), finish === footing ? 4 : 5.125, finish)
}
export function rotor(tri: Triangle, kind: number): Surface {
  return (a, b, c, finish) => tri(a, b, c, kind, finish)
}
export function face(draw: Surface, a: Point, b: Point, c: Point, d: Point, finish: number) {
  draw(a, b, c, finish)
  draw(a, c, d, finish)
}
export const polar = (angle: number, radius: number, y: number): Point => [
  Math.sin(angle) * radius,
  y,
  Math.cos(angle) * radius,
]
export const radial = (angle: number, radius: number, z: number): Point => [
  Math.sin(angle) * radius,
  Math.cos(angle) * radius,
  z,
]

// Turn an open or closed profile about an axis tilted from vertical
// toward the viewer. Zero-radius knots finish a cap without sliver faces.
export function turn(draw: Surface, [x, y, z]: Point, knots: Profile, steps: number, tilt = 0) {
  const ct = Math.cos(tilt),
    st = Math.sin(tilt)
  function point(i: number, [h, r]: Profile[number]): Point {
    const a = (i * tau) / steps,
      d = r * Math.cos(a)
    return [x + r * Math.sin(a), y + h * ct - d * st, z + h * st + d * ct]
  }
  for (const [j, low] of knots.entries()) {
    const high = knots[j + 1]
    if (!high) break
    let a = point(0, low),
      b = point(0, high)
    for (let i = 1; i <= steps; i++) {
      const c = point(i, high),
        d = point(i, low)
      if (low[1]) draw(a, d, c, low[2])
      if (high[1]) draw(a, c, b, low[2])
      a = d
      b = c
    }
  }
}
export function globe(draw: Surface, center: Point, r: number, finish: number, n = 12) {
  const knots: Profile = Array.from({ length: n / 2 + 1 }, (_, i) => [
    -r * Math.cos((tau * i) / n),
    i === 0 || i === n / 2 ? 0 : r * Math.sin((tau * i) / n),
    finish,
  ])
  turn(draw, center, knots, n)
}

// The first angle is measured clockwise from noon on the instrument face.
export function box(
  draw: Surface,
  [x, y, z]: Point,
  w: number,
  h: number,
  d: number,
  finish: number,
  phase = 0,
  yaw = 0,
) {
  const c = Math.cos(phase),
    s = Math.sin(phase),
    cy = Math.cos(yaw),
    sy = Math.sin(yaw)
  function corner(i: number, v: number): Point {
    const u = i === 0 || i === 3 ? -w : w,
      k = i < 2 ? d : -d
    const r = c * u + s * v
    return [x + cy * r + sy * k, y + c * v - s * u, z - sy * r + cy * k]
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face(draw, corner(i, -h), corner(j, -h), corner(j, h), corner(i, h), finish)
  }
  face(draw, corner(0, h), corner(1, h), corner(2, h), corner(3, h), finish)
  face(draw, corner(3, -h), corner(2, -h), corner(1, -h), corner(0, -h), finish)
}
function cross(a: Point, b: Point): Point {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}
function unit([x, y, z]: Point): Point {
  const k = 1 / Math.hypot(x, y, z)
  return [x * k, y * k, z * k]
}
export function rod(draw: Surface, a: Point, b: Point, r: number, finish: number, sides = 6) {
  const axis = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
  const u = unit(cross(axis, Math.abs(axis[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1]))
  const v = cross(u, axis)
  function point(p: Point, i: number): Point {
    const c = r * Math.cos((tau * i) / sides),
      s = r * Math.sin((tau * i) / sides)
    return [p[0] + c * u[0] + s * v[0], p[1] + c * u[1] + s * v[1], p[2] + c * u[2] + s * v[2]]
  }
  for (let i = 0; i < sides; i++)
    face(draw, point(a, i), point(b, i), point(b, i + 1), point(a, i + 1), finish)
}
