import { masonry, type Point, type Triangle } from '../architecture'

export const axis = -0.72,
  tau = Math.PI * 2,
  banks = [-1, 1] as const
export const bone = 120,
  tendon = 121,
  onyx = 122,
  ivory = 123,
  vein = 124,
  pupil = 125,
  cartilage = 126,
  nerve = 127
export const iron = 140,
  enamel = 141,
  chrome = 142,
  hose = 143,
  caution = 144,
  lamp = 145,
  beacon = 146
export const cream = 147,
  louver = 148,
  windowPane = 149,
  sign = 150,
  grate = 151,
  suit = 152,
  visor = 153
// IDs match machineFinish. Keep the six finishes on the moving tool contiguous.
export const armor = 154,
  concrete = 155,
  copper = 156,
  tubeLight = 157,
  glass = 158,
  primer = 159,
  status = 160,
  steel = 161,
  chalk = 162,
  arc = 163,
  toolIron = 164,
  toolEnamel = 165,
  toolChrome = 166,
  toolCaution = 167,
  toolLamp = 168,
  toolHose = 169,
  spark = 170
export const front: Point = [0, 0, 1],
  up: Point = [0, 1, 0]
const { sin, cos, hypot } = Math
type Curve = (t: number) => Point
export function add(a: Point, b: Point, k = 1): Point {
  return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
}
export function mix(a: Point, b: Point, t: number) {
  return add(a, add(b, a, -1), t)
}
export function cross(a: Point, b: Point): Point {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}
export function unit(v: Point): Point {
  const d = hypot(...v) || 1
  return [v[0] / d, v[1] / d, v[2] / d]
}
export function curve(a: Point, b: Point, c: Point, d: Point): Curve {
  return (t) => {
    const u = 1 - t,
      i = u * u * u,
      j = 3 * u * u * t,
      k = 3 * u * t * t,
      l = t * t * t
    return [
      i * a[0] + j * b[0] + k * c[0] + l * d[0],
      i * a[1] + j * b[1] + k * c[1] + l * d[1],
      i * a[2] + j * b[2] + k * c[2] + l * d[2],
    ]
  }
}

export function shop(tri: Triangle, preview: boolean) {
  const { block, face } = masonry(tri)

  // Sweep a smooth, tapered section down a centre line. Transport its
  // transverse frame from ring to ring so loose cables never flip over.
  function tube(
    path: Curve,
    r: number | ((t: number) => number),
    f: number,
    rings: number,
    sides = 8,
    depth = 1,
    cap = true,
    guide = front,
  ) {
    const steps = preview ? Math.ceil(rings * 0.58) : rings
    const count = preview ? Math.max(4, Math.ceil(sides * 0.6)) : sides
    const radius = (t: number) => (typeof r === 'number' ? r : r(t))
    let previous: Point[] = [],
      previousNormals: Point[] = []
    let v = guide
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        p = path(t),
        a = Math.max(0, t - 0.001),
        b = Math.min(1, t + 0.001)
      const delta = add(path(b), path(a), -1),
        dir = unit(delta)
      const side = cross(v, dir)
      const u = unit(hypot(...side) < 0.01 ? cross(Math.abs(dir[2]) > 0.94 ? up : front, dir) : side)
      v = cross(dir, u)
      // A right-handed (u,v,dir) basis gives outward-facing triangles.
      const q = radius(t),
        slope = (radius(b) - radius(a)) / Math.max(0.000001, hypot(...delta))
      const points: Point[] = [],
        normals: Point[] = []
      for (let i = 0; i < count; i++) {
        const angle = (tau * i) / count,
          c = cos(angle),
          s = sin(angle)
        points.push(add(add(p, u, c * q), v, s * q * depth))
        normals.push(unit(add(add(add([0, 0, 0], u, c), v, s / depth), dir, -slope)))
      }
      for (let i = 0; i < count; i++) {
        const k = (i + 1) % count
        const left = points[i],
          right = points[k],
          lastLeft = previous[i],
          lastRight = previous[k]
        if (!left || !right) continue
        if (lastLeft && lastRight) {
          tri(lastLeft, lastRight, right, 5.125, f, previousNormals[i], previousNormals[k], normals[k])
          tri(lastLeft, right, left, 5.125, f, previousNormals[i], normals[k], normals[i])
        }
        if (cap && j === 0) tri(p, right, left, 5.125, f)
        if (cap && j === steps) tri(p, left, right, 5.125, f)
      }
      previous = points
      previousNormals = normals
    }
  }
  function rod(a: Point, b: Point, r: number, f: number, sides = 9) {
    tube((t) => mix(a, b, t), r, f, 1, sides)
  }
  function disc(p: Point, r: number, d: number, f: number, sides = 20) {
    rod(add(p, front, -d / 2), add(p, front, d / 2), r, f, sides)
  }
  function torus(p: Point, r: number, bore: number, f: number) {
    tube((t) => add(p, [cos(tau * t) * r, sin(tau * t) * r, 0]), bore, f, 44, 8, 1, false)
  }
  // A clipped plate with a bevel around its front rim. The bevel catches a
  // narrow highlight even on a dark wall or a bank of closed shutters.
  function panel(p: Point, w: number, h: number, d: number, f: number, angle = 0) {
    const c = cos(angle),
      s = sin(angle)
    const point = (x: number, y: number, z: number) => add(p, [x * c - y * s, x * s + y * c, z])
    const half = d / 2,
      cut = 0.16 * Math.min(w, h)
    const bevel = preview ? 0 : Math.min(0.08, cut * 0.31, 0.32 * d)
    const edge = (z: number, trim = 0) => {
      const x = w / 2 - trim,
        y = h / 2 - trim
      return [
        point(-x + cut, -y, z),
        point(x - cut, -y, z),
        point(x, -y + cut, z),
        point(x, y - cut, z),
        point(x - cut, y, z),
        point(-x + cut, y, z),
        point(-x, y - cut, z),
        point(-x, -y + cut, z),
      ] as const
    }
    const back = edge(-half),
      rim = edge(half - bevel),
      lid = bevel ? edge(half, bevel) : rim
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7] as const) {
      const j = ([1, 2, 3, 4, 5, 6, 7, 0] as const)[i]
      face(back[i], back[j], rim[j], rim[i], f)
      if (bevel) face(rim[i], rim[j], lid[j], lid[i], f)
      if (i && i < 7) {
        tri(lid[0], lid[i], lid[j], 5.125, f)
        tri(back[0], back[j], back[i], 5.125, f)
      }
    }
  }
  function railing(a: Point, b: Point, h = 1, f = cream) {
    const spans = Math.max(1, Math.ceil(hypot(...add(b, a, -1)) / 1.25))
    for (let i = 0; i <= spans; i++) {
      const p = mix(a, b, i / spans)
      block(p[0], p[1] + h / 2, p[2], 0.055, h, 0.055, f)
    }
    rod(add(a, up, h), add(b, up, h), 0.036, f, 6)
    if (!preview) rod(add(a, up, h * 0.49), add(b, up, h * 0.49), 0.023, f, 5)
  }
  // A tapered girder in the articulated arm's plane of rotation.
  function beam(a: Point, b: Point, w: number, d: number, f: number, end = w) {
    const h = unit(cross(add(b, a, -1), front))
    function corner(p: Point, width: number, x: number, z: number) {
      return add(add(p, h, x * width * 0.5), front, z * d * 0.5)
    }
    const q = [corner(a, w, -1, -1), corner(a, w, 1, -1), corner(a, w, 1, 1), corner(a, w, -1, 1)] as const
    const r = [
      corner(b, end, -1, -1),
      corner(b, end, 1, -1),
      corner(b, end, 1, 1),
      corner(b, end, -1, 1),
    ] as const
    for (const i of [0, 1, 2, 3] as const) {
      const j = ([1, 2, 3, 0] as const)[i]
      face(q[i], r[i], r[j], q[j], f)
    }
    face(q[0], q[1], q[2], q[3], f)
    face(r[3], r[2], r[1], r[0], f)
  }
  // Only submerged supports enter the solver. The cap stays inside the
  // visible foot, so the surface can run under the overhead assemblies.
  function foot(p: Point, r: number, f: number) {
    rod(add(p, up, -4), p, r, f, 16)
    const at = (i: number): Point =>
      add(p, [r * 0.94 * cos((i * tau) / 10), -0.034, r * 0.94 * sin((i * tau) / 10)])
    for (let i = 0; i < 10; i++) tri(add(p, up, -0.034), at(i + 1), at(i), 4, 0.74)
  }
  return { tube, rod, disc, torus, beam, block, face, panel, railing, foot, preview }
}
export type Shop = ReturnType<typeof shop>
