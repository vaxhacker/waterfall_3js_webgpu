import type { Settings } from '../sim/settings'
import { LIP } from '../sim/dynamics'

type Point = [number, number, number]
type Triangle = (a: Point, b: Point, c: Point, material: number, shade: number) => void

// Material 4 enters the collision raster. Keep the gallery, masonry and metal
// above the intake on material 6 so the pool doesn't collide with a ceiling.
// The second attribute selects the finish in rockFS.
const brick = 1,
  concrete = 2,
  iron = 3,
  glass = 4,
  flue = 5,
  soot = 6

export function station(s: Settings, tri: Triangle) {
  const bed = -s.depth - 0.4
  const crest = LIP - 0.15
  const cx = -0.72
  function face(a: Point, b: Point, c: Point, d: Point, finish: number, kind = 6) {
    tri(a, b, c, kind, finish)
    tri(a, c, d, kind, finish)
  }
  // Rectangular courses and battered spillway walls. The toe can project
  // beyond the coping. All dimensions are in metres relative to the pool.
  function block(
    x: number,
    w: number,
    back: number,
    front: number,
    y: number,
    top: number,
    finish: number,
    toe = front,
  ) {
    const a: Point = [x - w, y, toe],
      b: Point = [x + w, y, toe]
    const c: Point = [x + w, y, back],
      d: Point = [x - w, y, back]
    const e: Point = [x - w, top, front],
      f: Point = [x + w, top, front]
    const g: Point = [x + w, top, back],
      h: Point = [x - w, top, back]
    const kind = y === bed ? 4 : 6
    face(a, b, f, e, finish, kind)
    face(b, c, g, f, finish, kind)
    face(c, d, h, g, finish, kind)
    face(d, a, e, h, finish, kind)
    face(e, f, g, h, finish, kind)
    if (y !== bed) face(a, d, c, b, finish)
  }
  function rail(x: number, w: number, z: number, y: number, count: number) {
    for (const h of [0.18, 0.44]) block(x, w, z - 0.02, z + 0.02, y + h, y + h + 0.04, iron)
    for (let i = 0; i <= count; i++)
      block(x - w + (2 * w * i) / count, 0.023, z - 0.025, z + 0.025, y, y + 0.48, iron)
  }

  // The sluice sill is just below the live sheet. Set the piers back from
  // the brink so secondary jets leave the gates unobstructed.
  block(cx, 4.08, -11, -3.38, bed, crest, concrete)
  for (const side of [-1, 1]) {
    const pier = cx + side * 4.09
    block(pier, 0.51, -9, -2.86, bed, 7.78, concrete, -1.71)
    block(pier, 0.59, -8.8, -2.79, 7.78, 7.99, concrete)
    block(pier, 0.43, -5.1, -3.06, 7.99, 8.58, iron)
    block(pier, 0.5, -5.18, -3, 8.58, 8.68, concrete)
    const wall = cx + side * 6.26
    block(wall, 1.67, -12, -3.94, bed, 6.92, concrete, -2.26)
    block(wall, 1.72, -9.8, -3.81, 6.92, 7.12, concrete)
    rail(wall, 1.63, -3.92, 7.12, 6)
    for (let j = 0; j < 3; j++) {
      block(wall + (j - 1) * 1.02, 0.125, -4.1, -3.67, bed, 6.92, concrete, -1.92)
    }
  }
  const bridge = s.riverEnabled ? 8.35 : 7.55
  for (let j = -1; j <= 1; j++) {
    const x = cx + j * 2.4
    block(x, 1.18, -4.57, -4.15, bridge - 0.52, bridge, iron)
    for (let k = 0; k < 3; k++)
      block(x, 1.15, -4.2, -4.07, bridge - 0.48 + k * 0.18, bridge - 0.42 + k * 0.18, concrete)
    block(x, 0.25, -4.6, -3.9, bridge + 0.25, bridge + 0.48, iron)
  }
  for (const side of [-1, 1]) block(cx + side * 1.2, 0.11, -8.8, -3.89, crest, bridge, concrete)
  block(cx, 4.59, -9, -3.55, bridge, bridge + 0.25, concrete)
  rail(cx, 3.62, -3.62, bridge + 0.25, 13)

  // Tall steel-sash bays recessed between brick pilasters. Real openings
  // for each pane group prevent the illumination wrapping over corners.
  function hall(x: number, bays: number, z: number, bottom: number, top: number, pitch: number) {
    const w = bays * pitch * 0.5
    block(x, w, -18.6, z, bottom, top, brick)
    block(x, w + 0.09, -18.7, z + 0.21, top, top + 0.15, concrete)
    block(x, w + 0.13, -18.8, z + 0.25, top + 0.15, top + 0.22, iron)
    for (let j = 0; j <= bays; j++) {
      const u = x - w + j * pitch
      block(u, 0.108, z - 0.2, z + 0.17, bottom, top, brick)
      if (j === bays) break
      const mid = u + pitch * 0.5,
        r = pitch * 0.5 - 0.2
      block(mid, r + 0.04, z, z + 0.07, bottom + 0.25, top - 0.27, iron)
      block(mid, r, z + 0.07, z + 0.085, bottom + 0.31, top - 0.34, glass)
      block(mid, r + 0.08, z + 0.04, z + 0.19, bottom + 0.22, bottom + 0.3, concrete)
      block(mid, 0.025, z + 0.08, z + 0.11, bottom + 0.3, top - 0.32, iron)
    }
  }
  // A raised gallery spans the river. With no upstream reach, water
  // emerges from the dark intake under the gallery instead.
  const base = s.riverEnabled ? 8.6 : 7.92
  if (!s.riverEnabled) block(cx, 6.55, -18.6, -6.07, bed, base, iron)
  hall(cx, 9, -7.6, base, 10.56, 1.38)
  hall(cx, 7, -9.55, 10.78, 11.87, 1.26)
  for (const side of [-1, 1]) {
    const wing = cx + side * 9.65
    block(wing, 2.7, -18.6, -7.7, bed, 6.74, concrete, -6.35)
    for (let j = 0; j < 3; j++) {
      block(wing + side * (j * 1.07 - 0.535), 0.11, -8.1, -7.56, bed, 6.74, concrete, -6.16)
    }
    hall(wing, 5, -7.74, 6.74, 8.94, 1.07)
    for (const rear of [false, true]) {
      const x = cx + side * (rear ? 5.61 : 7.54),
        z = rear ? -17.32 : -10.24
      block(x, 1.41, z - 1.5, z + 1.5, bed, 11.23, brick)
      block(x, 1.52, z - 1.58, z + 1.58, 11.23, 11.43, concrete)
      block(x, 1.29, z - 1.31, z + 1.31, 11.43, 11.61, iron)
      for (let j = -2; j <= 2; j++) {
        block(x + j * 0.45, 0.095, z + 1.5, z + 1.55, 9.18, 10.93, iron)
      }
      // Tapered concrete flues, with a projecting collar, steel bands and
      // a dark inner lining visible from above.
      const h = 7.6 * s.stackHeight
      const profile = [
        [0, 1.09, concrete],
        [0.24, 1.09, concrete],
        [0.31, 0.93, flue],
        [0.58, 0.93, flue],
        [0.65, 0.83, flue],
        [h - 0.43, 0.53, iron],
        [h - 0.4, 0.61, iron],
        [h - 0.21, 0.61, concrete],
        [h - 0.17, 0.53, flue],
        [h, 0.53, concrete],
        [h, 0.42, soot],
        [h - 1.2, 0.42, soot],
      ] as const
      function point(i: number, j: number): Point {
        const angle = (i * Math.PI) / 32
        const [y, r] = profile[j]!
        const radius = r - (j === 3 || j === 4 || j === 5 ? (i % 2) * 0.017 : 0)
        return [x + radius * Math.cos(angle), 11.61 + y, z + radius * Math.sin(angle)]
      }
      for (let i = 0; i < 64; i++) {
        for (let j = 0; j < profile.length - 1; j++) {
          face(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j), profile[j]![2])
        }
        tri([x, 10.41 + h, z], point(i + 1, 11), point(i, 11), 6, soot)
      }
    }
  }
}
