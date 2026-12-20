import type { Settings } from '../sim/settings'
import { masonry, type Point, type Triangle } from './architecture'
import { citadel } from './transit-citadel'
import { rod, rotor } from './meridian-parts'

// The units digit selects a finish. The tens distinguish the stationary
// pieces, the outward train and its upside-down return in transitMotion.
const iron = 0,
  brass = 1,
  paint = 2,
  ivory = 3,
  glass = 4,
  lamp = 5,
  cabin = 6,
  plate = 7,
  red = 8,
  green = 9
const axis = -0.72,
  start = -3.26,
  pitch = 4.86
const sides = [-1, 1]

function mount(tri: Triangle, bank: number, x: number, y: number, z: number, up: number) {
  // Half a turn about the track keeps the triangle winding on the ceiling.
  const place = ([u, v, w]: Point): Point => [x + up * u, y + up * v, z + w]
  return masonry((a, b, c, kind, finish) => tri(place(a), place(b), place(c), kind, bank + finish))
}
type Kit = ReturnType<typeof mount>

// Stencil the same route plate on either side of the gate and on both
// cabs. Both departure arrows point at the zero in the middle.
function zero({ face, block }: Kit, y: number, z: number, size: number, twoSided: boolean, preview: boolean) {
  block(0, y, z, size * 2.08, size * 0.73, 0.16, iron)
  block(0, y, z, size * 1.96, size * 0.61, 0.176, plate)
  const n = preview ? 10 : 20
  for (const side of twoSided ? sides : [Math.sign(z)]) {
    const point = (u: number, v: number): Point => [side * size * u, y + size * v, z + side * 0.09]
    const arc = (i: number, r: number) =>
      point(r * 0.76 * Math.cos((i * 2 * Math.PI) / n), r * Math.sin((i * 2 * Math.PI) / n))
    for (let i = 0; i < n; i++) face(arc(i, 0.233), arc(i + 1, 0.233), arc(i + 1, 0.143), arc(i, 0.143), iron)
    for (const sign of sides) {
      const p = (u: number, v: number) => point(u * sign, v * sign)
      face(p(0.31, -0.046), p(0.84, -0.046), p(0.84, 0.046), p(0.31, 0.046), iron)
      face(p(0.26, 0), p(0.435, -0.184), p(0.501, -0.125), p(0.38, 0), iron)
      face(p(0.26, 0), p(0.38, 0), p(0.501, 0.125), p(0.435, 0.184), iron)
    }
  }
}
function gate(kit: Kit, preview: boolean) {
  const { block } = kit
  // The narrow gantry carries both posts even if the gate overhangs a bank.
  block(0, -0.06, 0, 2.144, 0.14, 0.965, iron)
  block(0, -0.062, 0, 2.153, 0.051, 0.978, brass)
  for (const side of sides) {
    const x = 0.78 * side
    block(x, 1.21, 0, 0.14, 2.42, 0.16, brass)
    block(x, 0.51, 0, 0.37, 1.02, 0.68, paint)
    block(x, 1.038, 0, 0.39, 0.085, 0.71, iron)
    block(x, 0.091, 0, 0.41, 0.182, 0.72, iron)
    block(x, 0.83, 0, 0.381, 0.067, 0.701, ivory)
    block(x, 1.3, 0, 0.213, 0.39, 0.24, iron)
    block(x, 1.3, 0, 0.113, 0.266, 0.25, side > 0 ? red : green)
    block(x, 2.197, 0, 0.233, 0.19, 0.2, paint)
  }
  block(0, 2.98, 0, 1.69, 0.093, 0.14, brass)
  block(0, 3.059, 0, 1.4, 0.078, 0.131, paint)
  block(0, 0.795, 0, 1.42, 0.057, 0.059, brass)
  zero(kit, 2.61, 0, 1, true, preview)
}

// A succession of rounded rectangular sections gives a streamlined nose,
// a wraparound windscreen and a rolled roof with a narrow overhang.
function coach({ face, block }: Kit, preview: boolean) {
  const quarter = preview ? 2 : 5
  const count = 4 * (quarter + 1)
  function ring(y: number, w: number, d: number) {
    return (i: number): Point => {
      const corner = Math.floor((i % count) / (quarter + 1))
      const x = (corner === 0 || corner === 3 ? 1 : -1) * (w - 0.38),
        z = (corner < 2 ? 1 : -1) * (d - 0.38)
      const theta = (corner + (i % (quarter + 1)) / quarter) * Math.PI * 0.5
      return [x + Math.cos(theta) * 0.38, y, z + Math.sin(theta) * 0.38]
    }
  }
  let previous = ring(0.36, 0.945, 2.04)
  function cap(up: number) {
    const center: Point = [0, previous(0)[1], 0]
    for (let i = 1; i < count; i += 2) face(center, previous(i + up), previous(i), previous(i - up), iron)
  }
  cap(-1)
  function course(y: number, w: number, d: number, f: number) {
    const next = ring(y, w, d)
    for (let i = 0; i < count; i++) face(previous(i), next(i), next(i + 1), previous(i + 1), f)
    previous = next
  }
  course(0.52, 1.08, 2.18, iron)
  course(0.62, 1.09, 2.19, brass)
  course(1.28, 1.09, 2.19, paint)
  course(1.36, 1.1, 2.2, ivory)
  course(1.45, 1.1, 2.2, paint)
  course(1.5, 1.09, 2.19, brass)
  course(1.61, 1.06, 2.16, ivory)
  course(2.47, 1.06, 2.16, glass)
  course(2.56, 1.06, 2.16, ivory)
  course(2.74, 1.072, 2.172, paint)
  course(2.81, 1.136, 2.236, iron)
  course(2.9, 1.11, 2.21, brass)
  course(3.03, 0.92, 2, ivory)
  course(3.1, 0.64, 1.72, ivory)
  cap(1)
  block(0, 0.332, 0, 1.74, 0.13, 3.9, iron)

  // Circular headlamp, trim and hubs. Turn the wheel faces out to the sides.
  function disk(x: number, y: number, z: number, r: number, d: number, finish: number, wheel = false) {
    const count = preview ? 10 : 20
    function p(i: number, ext: number): Point {
      const theta = (i * Math.PI * 2) / count,
        h = r * Math.cos(theta),
        v = r * Math.sin(theta)
      return wheel ? [x + ext, y + v, z - h] : [x + h, y + v, z + ext]
    }
    for (let i = 0; i < count; i++) face(p(i, -d), p(i + 1, -d), p(i + 1, d), p(i, d), finish)
    for (let i = 0; i < count; i += 2) {
      face(wheel ? [x + d, y, z] : [x, y, z + d], p(i, d), p(i + 1, d), p(i + 2, d), finish)
      face(wheel ? [x - d, y, z] : [x, y, z - d], p(i + 2, -d), p(i + 1, -d), p(i, -d), finish)
    }
  }
  for (const end of sides) {
    block(0, 2.06, end * 2.16, 0.064, 0.96, 0.05, ivory)
    for (const side of sides) {
      block(0.668 * side, 2.07, end * 2.16, 0.068, 0.94, 0.075, ivory)
      block(0.577 * side, 1.07, end * 2.2, 0.149, 0.08, 0.037, lamp)
      disk(0.723 * side, 0.224, 1.365 * end, 0.224, 0.076, iron, true)
      disk(0.802 * side, 0.224, 1.365 * end, 0.114, 0.015, brass, true)
      // A pair of lit folding doors breaks the band of dark glazing.
      const x = 1.087 * side
      block(x, 1.56, end * 0.316, 0.079, 2.042, 0.619, ivory)
      block(x, 1.01, end * 0.316, 0.085, 0.848, 0.512, paint)
      block(x, 2.024, end * 0.316, 0.086, 0.811, 0.48, cabin)
      block(x, 1.531, end * 0.121, 0.117, 0.207, 0.041, brass)
    }
    for (let i = 0; i < 3; i++) block(0, 0.79 + 0.103 * i, end * 2.192, 1.29, 0.032, 0.036, brass)
    disk(0, 1, end * 2.23, 0.233, 0.071, iron)
    disk(0, 1, end * 2.304, 0.193, 0.017, brass)
    disk(0, 1, end * 2.323, 0.157, 0.013, lamp)
    block(0, 0.483, 2.19 * end, 1.44, 0.132, 0.191, iron)
    block(0, 0.386, 2.286 * end, 0.334, 0.147, 0.29, brass)
    zero({ face, block }, 2.666, end * 2.22, 0.48, false, preview)
    for (const z of [-1.715, -1.142, -0.637, 0.637, 1.142, 1.715]) {
      block(1.06 * end, 2.04, z, 0.051, 0.94, 0.066, ivory)
    }
    block(1.09 * end, 0.468, 0, 0.258, 0.103, 1.4, iron)
    block(1.156 * end, 0.514, 0, 0.136, 0.046, 1.418, brass)
  }

  // One spring-loaded diamond carries a shoe against the overhead wire.
  block(0, 3.144, 0, 0.838, 0.104, 1.632, iron)
  block(0, 3.784, 0, 0.962, 0.053, 0.117, brass)
  for (const side of sides)
    for (const arm of sides)
      for (const half of sides) {
        const l = side * 0.255 - 0.024,
          r = l + 0.048,
          b = 3.486,
          h = b + 0.297 * arm,
          z = 0.67 * half
        face([l, b - 0.025, z], [r, b - 0.025, z], [r, h - 0.025, 0], [l, h - 0.025, 0], iron)
        face([l, b + 0.025, z], [l, h + 0.025, 0], [r, h + 0.025, 0], [r, b + 0.025, z], iron)
        face([l, b - 0.025, z], [l, h - 0.025, 0], [l, h + 0.025, 0], [l, b + 0.025, z], iron)
        face([r, b - 0.025, z], [r, b + 0.025, z], [r, h + 0.025, 0], [r, h - 0.025, 0], iron)
      }
}

export function transitArchitecture(s: Settings, tri: Triangle, preview = false) {
  if (s.transitCitadel) citadel(tri, axis, s.transitCitadel, preview)
  if (!s.transitGates && !s.trolleyCars) return
  for (let i = 0; i < s.transitGates; i++) {
    const z = start + s.hallLength * (i + (s.hallPassages ? 0.32 : 0.5))
    for (const side of sides) {
      const x = axis + side * (s.hallWidth + s.transitInset)
      gate(mount(tri, 180, x, s.hallDeck, z, 1), preview)
      if (s.transitInverted) gate(mount(tri, 180, x, s.hallHeight, z, -1), preview)
    }
  }
  if (!s.trolleyCars) return
  for (const line of s.trolleyTwin ? sides : [1]) {
    const x = axis + line * s.trolleyX,
      y = line > 0 ? s.trolleyY : s.hallHeight + s.hallDeck - s.trolleyY
    const up = line * (s.trolleyOverhead ? -1 : 1)
    // Track reaches past both extremes of the live Travel slider.
    const lo = Math.min(start, s.trolleyZ - 15),
      hi = Math.max(start + s.hallLength * s.hallBays, s.trolleyZ + 15 + (s.trolleyCars - 1) * pitch)
    const { block } = mount(tri, 180, x, y, (lo + hi) / 2, up)
    const d = hi - lo
    for (const side of sides) {
      block(0.723 * side, -0.085, 0, 0.063, 0.1, d, iron)
      block(0.723 * side, -0.018, 0, 0.105, 0.036, d, brass)
    }
    for (let z = 0.3; z < d; z += 1.14) block(0, -0.176, z - d / 2, 1.98, 0.102, 0.158, iron)
    block(0, 3.814, 0, 0.017, 0.017, d, iron)
    if (s.hallBays) {
      // The cantilevers follow the station columns. In the inverted
      // line the wheel flanges face up and the live wire runs below.
      const arm = up * Math.sign(x - axis || line) * (s.hallWidth + 0.24 - Math.abs(s.trolleyX))
      const reach = Math.abs(arm)
      for (const side of sides) block(side * 0.723, -0.289, 0, 0.195, 0.137, d, iron)
      for (let i = 0; i <= s.hallBays; i++) {
        const z = start + i * s.hallLength - (lo + hi) / 2
        block(0, -0.394, z, 2.04, 0.166, 0.33, iron)
        if (up > 0) {
          const h = y + s.depth - 0.43
          block(0, -0.43 - h * 0.5, z, 1.14, h, 0.37, iron)
          block(0, -0.52, z, 1.58, 0.14, 0.42, brass)
        } else {
          const drop = Math.max(0.71, s.hallHeight - y)
          block(arm * 0.5, -drop + 0.071, z, reach + 0.34, 0.2, 0.26, iron)
          const lift = drop - (s.hallHeight - y)
          if (lift > 0) block(arm, -drop + lift * 0.5, z, 0.237, lift + 0.32, 0.27, iron)
          for (const side of sides) block(0.72 * side, -(drop + 0.35) * 0.5, z, 0.14, drop - 0.35, 0.21, iron)
          block(0, -drop + 0.074, z, 1.76, 0.18, 0.24, brass)
        }
        block(arm * 0.5, 3.949, z, reach + 0.28, 0.072, 0.104, iron)
        block(arm, 3.958, z, 0.24, 0.37, 0.26, brass)
        block(0, 3.876, z, 0.089, 0.111, 0.116, brass)
        if (reach > 0.42) {
          const worldZ = start + i * s.hallLength
          rod(
            rotor(tri, 5.125),
            [x + up * arm, y + up * 4.46, worldZ],
            [x + up * arm * 0.29, y + up * 3.97, worldZ],
            0.039,
            180 + brass,
          )
          block(arm, 4.46, z, 0.27, 0.146, 0.21, iron)
        }
      }
    }
    for (let j = 0; j < s.trolleyCars; j++) {
      const kit = mount(tri, line > 0 ? 190 : 200, x, y, s.trolleyZ + j * pitch, up)
      coach(kit, preview)
    }
  }
}
