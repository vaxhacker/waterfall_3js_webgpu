import { LIP } from '../sim/dynamics'
import type { Settings } from '../sim/settings'
import {
  bridgeLevel,
  gateLamps,
  stackBase,
  stackRise,
  stationHalls,
  stationX,
  wingOffset,
} from '../sim/station'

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
  soot = 6,
  lamp = 7,
  beacon = 8,
  brass = 9,
  ladder = 10,
  zinc = 11,
  louvre = 12,
  crown = 13,
  skylight = 14,
  winding = 15,
  shutter = 16

// Both wings have three leads sagging from the masonry to the porcelain
// bushings. The works roof stays at the same level above both intakes.
const worksRoof = stationHalls(false)[2].top + 0.22
function switchTerminals(side: number, i: number) {
  return {
    x: stationX + side * (wingOffset + 1.71),
    post: stationX + side * 9.115,
    z: -9.23 - i * 0.91,
    high: 10.75 + 0.08 * i,
    low: worksRoof + 1.16,
  }
}

// Two edges share a centre and the tangent of the same parabola. The
// camera expands each pair just enough to cover the pixel footprint.
export function stationConductors() {
  const vertices: number[] = []
  const indices: number[] = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const { x, post, high, low, z } = switchTerminals(side, i)
      const sag = 4 * (0.33 + 0.09 * i)
      for (let k = 0; k <= 12; k++) {
        const t = k / 12
        const y = high + (low - high) * t - sag * t * (1 - t)
        const dy = low - high - sag * (1 - 2 * t)
        const first = vertices.length / 8
        for (const edge of [-1, 1])
          vertices.push(post + (x - post) * t, y, z, x - post, dy, 0, 0.022, edge)
        if (k) indices.push(first - 2, first, first - 1, first - 1, first, first + 1)
      }
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) }
}

export function station(s: Settings, tri: Triangle) {
  const bed = -s.depth - 0.4
  const crest = LIP - (s.riverEnabled ? 0.15 : 0.01)
  const cx = stationX
  const [gallery, monitor, works] = stationHalls(s.riverEnabled)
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
    lid = finish,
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
    face(e, f, g, h, lid, kind)
    if (y !== bed) face(a, d, c, b, finish)
  }
  function rail(x: number, w: number, z: number, y: number, count: number) {
    for (const h of [0.18, 0.44]) block(x, w, z - 0.02, z + 0.02, y + h, y + h + 0.04, iron)
    for (let i = 0; i <= count; i++)
      block(x - w + (2 * w * i) / count, 0.023, z - 0.025, z + 0.025, y, y + 0.48, iron)
  }

  // Revolve a profile about the vertical or a horizontal driveshaft.
  // The outgoing segment at each knot owns its finish, including
  // the inside of the open chimney.
  type Profile = readonly (readonly [number, number, number])[]
  function lathe(x: number, y: number, z: number, knots: Profile, steps = 12, axis: 'x' | 'y' = 'y') {
    function point(i: number, [h, r]: Profile[number]): Point {
      const a = (2 * i * Math.PI) / steps
      const u = r * Math.cos(a)
      const v = r * Math.sin(a)
      return axis === 'y' ? [x + u, y + h, z + v] : [x + h, y - u, z + v]
    }
    for (const [j, knot] of knots.entries()) {
      const next = knots[j + 1]
      if (!next) break
      const finish = knot[2]
      let a = point(0, knot),
        b = point(0, next)
      for (let i = 1; i <= steps; i++) {
        const c = point(i, next),
          d = point(i, knot)
        if (knot[1] === 0) tri(a, b, c, 6, finish)
        else if (next[1] === 0) tri(a, b, d, 6, finish)
        else face(a, b, c, d, finish)
        a = d
        b = c
      }
    }
  }

  // Span the two ends with parallel circular sections. Used for the
  // battered penstocks and their projecting coupling flanges.
  function pipe(x: number, y: number, top: number, z: number, end: number, r: number, finish: number) {
    const ring = (i: number, v: number, d: number): Point => [
      x + r * Math.cos((i * Math.PI) / 6),
      v,
      d + r * Math.sin((i * Math.PI) / 6),
    ]
    for (let i = 0; i < 12; i++)
      face(ring(i, y, z), ring(i, top, end), ring(i + 1, top, end), ring(i + 1, y, z), finish)
  }

  function switchgear(side: number) {
    const { x, post } = switchTerminals(side, 0)
    const base = worksRoof
    block(x, 0.39, -11.48, -8.79, base, base + 0.39, iron)
    block(x, 0.45, -11.54, -8.73, base + 0.39, base + 0.46, brass)
    for (let i = 0; i < 3; i++) {
      const { z, high, low } = switchTerminals(side, i)
      block(post, 0.29, z - 0.087, z + 0.087, high - 0.13, high + 0.05, iron)
      pipe(x, base + 0.46, low, z, z, 0.065, iron)
      for (let j = 0; j < 4; j++) {
        const y = base + 0.5 + j * 0.14
        lathe(
          x,
          y,
          z,
          [
            [0, 0.054, concrete],
            [0, 0.133, concrete],
            [0.035, 0.133, concrete],
            [0.085, 0.056, concrete],
          ],
          6,
        )
      }
      block(x, 0.091, z - 0.083, z + 0.083, low - 0.077, low + 0.044, brass)
    }
  }

  // The sluice sill is just below the live sheet. Set the piers back from
  // the brink so secondary jets leave the gates unobstructed.
  block(cx, 4.08, -11, s.riverEnabled ? -3.38 : -3.26, bed, crest, concrete)
  for (const side of [-1, 1]) {
    const pier = cx + side * 4.09
    block(pier, 0.51, -9, -2.86, bed, 7.78, concrete, -1.71)
    block(pier, 0.59, -8.8, -2.79, 7.78, 7.99, concrete)
    block(pier, 0.41, -5.1, -3.06, 7.99, 8.38, iron)
    block(pier, 0.47, -5.18, -3, 8.38, 8.46, brass, -3, zinc)
    for (const edge of [-1, 1]) {
      block(pier + edge * 0.38, 0.046, -3.05, -2.796, bed, 7.78, iron, -1.65)
      block(pier + edge * 0.38, 0.075, -3.13, -2.74, 7.6, 7.78, concrete)
    }
    const wall = cx + side * 6.26
    block(wall, 1.67, -12, -3.94, bed, 6.92, concrete, -2.26)
    block(wall, 1.72, -9.8, -3.81, 6.92, 7.12, concrete)
    rail(wall, 1.63, -3.92, 7.12, 6)
    for (let j = 0; j < 3; j++) {
      block(wall + (j - 1) * 1.02, 0.125, -4.1, -3.67, bed, 6.92, concrete, -1.92)
    }
    for (const sign of [-1, 1]) {
      const x = wall + sign * 0.51
      const slope = (y: number) => -3.58 + (1.69 * (6.92 - y)) / (6.92 - bed)
      pipe(x, bed, 6.89, slope(bed), slope(6.89), 0.192, iron)
      for (let y = 0.52; y < 6.9; y += 1.5) {
        block(x, 0.235, -3.98, slope(y), y - 0.04, y + 0.04, iron)
        lathe(x, y, slope(y), [
          [-0.05, 0.17, iron],
          [-0.05, 0.224, brass],
          [0.05, 0.224, iron],
          [0.05, 0.17, iron],
        ])
      }
      block(x, 0.24, -4.06, -3.33, 6.81, 6.99, iron)
    }

    // Each lamp is a mounting arm, porcelain bell and a separate lens.
    // Centres are also the origins of the light cones in station.wgsl.
    for (const [offset, y, z, size] of gateLamps(s.riverEnabled)) {
      const x = cx + side * offset
      block(x, 0.038, z - 0.76, z + 0.034, y + 0.14 * size, y + 0.19 * size, iron)
      lathe(x, y, z, [
        [-0.08 * size, 0, lamp],
        [-0.06 * size, 0.087 * size, lamp],
        [0.04 * size, 0.1 * size, concrete],
        [0.04 * size, 0.193 * size, iron],
        [0.077 * size, 0.193 * size, iron],
        [0.16 * size, 0.053 * size, iron],
        [0.16 * size, 0, iron],
      ])
    }
  }
  const bridge = bridgeLevel(s.riverEnabled)
  for (let j = -1; j <= 1; j++) {
    const x = cx + j * 2.4
    block(x, 1.18, -4.57, -4.15, bridge - 0.52, bridge, soot)
    for (const h of [-0.52, -0.063]) block(x, 1.19, -4.23, -3.87, bridge + h, bridge + h + 0.063, iron)
    for (let k = 0; k < 6; k++) {
      const a = x - 1.14 + 0.38 * (k + (k % 2))
      const b = a + (k % 2 ? -0.38 : 0.38)
      const y = bridge - 0.46,
        v = bridge - 0.06
      face([a - 0.04, y, -3.92], [a + 0.04, y, -3.92], [b + 0.04, v, -3.92], [b - 0.04, v, -3.92], brass)
      for (const side of [-1, 1]) {
        const lo = a + side * 0.04,
          hi = b + side * 0.04
        const from = side === -1 ? -4.15 : -3.92,
          to = side === -1 ? -3.92 : -4.15
        face([lo, y, from], [lo, y, to], [hi, v, to], [hi, v, from], iron)
      }
      if (k % 2 === 0 || k === 5) block(a, 0.072, -3.96, -3.88, y - 0.025, y + 0.051, iron)
      if (k % 2 === 0) block(b, 0.072, -3.96, -3.88, v - 0.051, v + 0.025, iron)
    }
    // Each gate has its own flanged winding drum in two pillow blocks.
    block(x, 0.518, -4.6, -3.9, bridge + 0.25, bridge + 0.343, iron)
    for (const d of [-0.394, 0.394]) {
      block(x + d, 0.079, -4.396, -4.1, bridge + 0.343, bridge + 0.703, iron, -3.999)
      block(x + d, 0.088, -4.41, -4.091, bridge + 0.703, bridge + 0.735, brass)
    }
    lathe(x, bridge + 0.583, -4.25, [
      [-0.534, 0, brass],
      [-0.534, 0.072, iron],
      [-0.301, 0.072, iron],
      [-0.301, 0.223, brass],
      [-0.254, 0.223, iron],
      [-0.254, 0.145, winding],
      [0.254, 0.145, iron],
      [0.254, 0.223, brass],
      [0.301, 0.223, iron],
      [0.301, 0.072, iron],
      [0.534, 0.072, brass],
      [0.534, 0, brass],
    ], 12, 'x')
  }
  for (const side of [-1, 1]) block(cx + side * 1.2, 0.11, -8.8, -3.89, crest, bridge, concrete)
  block(cx, 4.59, -9, -3.55, bridge, bridge + 0.25, concrete)
  rail(cx, 3.62, -3.62, bridge + 0.25, 13)

  // The recess, rolled iron reveal, segmental arch and stone key are solid.
  // Only the front of the inset glass carries the interior projection.
  type Hall = ReturnType<typeof stationHalls>[number]
  function window(x: number, z: number, nx: number, nz: number, hall: Hall) {
    const r = hall.pitch * 0.5 - 0.18
    const sill = hall.bottom + 0.28,
      head = hall.top - 0.26
    const rise = Math.min(0.255, (head - sill) * 0.17)
    const spring = head - rise
    const point = (u: number, h: number, d: number): Point => [x + nz * u + nx * d, h, z - nx * u + nz * d]
    for (const d of [-1, 1]) {
      const u = d * r,
        v = d * (r + 0.047)
      const lo = Math.min(u, v),
        hi = Math.max(u, v)
      const from = d === 1 ? 0.035 : -0.07,
        to = d === 1 ? -0.07 : 0.035
      face(point(u, sill, from), point(u, spring, from), point(u, spring, to), point(u, sill, to), iron)
      face(
        point(lo, sill, 0.035),
        point(hi, sill, 0.035),
        point(hi, spring, 0.035),
        point(lo, spring, 0.035),
        iron,
      )
    }
    const sections = hall === monitor ? 6 : hall === works ? 8 : 10
    // The flat glass is a single convex polygon. A fan from the sill
    // avoids a long thin quad for every stone in the arch.
    const origin = point(0, sill, -0.069)
    tri(origin, point(r, sill, -0.069), point(r, spring, -0.069), 6, glass)
    tri(origin, point(-r, spring, -0.069), point(-r, sill, -0.069), 6, glass)
    for (let i = 0; i < sections; i++) {
      const a = (2 * i) / sections - 1,
        b = (2 * (i + 1)) / sections - 1
      const x1 = r * a,
        x2 = r * b
      const y1 = head - rise * a * a,
        y2 = head - rise * b * b
      tri(origin, point(x2, y2, -0.069), point(x1, y1, -0.069), 6, glass)
      face(point(x1, y1, -0.07), point(x2, y2, -0.07), point(x2, y2, 0.04), point(x1, y1, 0.04), iron)
      face(
        point(x1, y1, 0.04),
        point(x2, y2, 0.04),
        point(x2, y2 + 0.046, 0.04),
        point(x1, y1 + 0.046, 0.04),
        iron,
      )
      const key = a >= -0.25 && b <= 0.25
      const h = key ? 0.17 : 0.114
      face(
        point(x1, y1 + 0.046, 0.04),
        point(x2, y2 + 0.046, 0.04),
        point(x2, y2 + h, 0.04),
        point(x1, y1 + h, 0.04),
        key ? concrete : brick,
      )
      face(
        point(x1, y1 + h, 0.04),
        point(x2, y2 + h, 0.04),
        point(x2, y2 + h, -0.1),
        point(x1, y1 + h, -0.1),
        brick,
      )
    }
    const w = r + 0.093
    face(point(-w, sill, 0.183), point(w, sill, 0.183), point(w, sill, -0.1), point(-w, sill, -0.1), concrete)
    face(
      point(-w, sill - 0.09, 0.17),
      point(w, sill - 0.09, 0.17),
      point(w, sill, 0.183),
      point(-w, sill, 0.183),
      concrete,
    )
    face(
      point(-w, sill - 0.09, -0.1),
      point(w, sill - 0.09, -0.1),
      point(w, sill - 0.09, 0.17),
      point(-w, sill - 0.09, 0.17),
      concrete,
    )
    face(
      point(w, sill - 0.09, 0.17),
      point(w, sill - 0.09, -0.1),
      point(w, sill, -0.1),
      point(w, sill, 0.183),
      concrete,
    )
    face(
      point(-w, sill - 0.09, -0.1),
      point(-w, sill - 0.09, 0.17),
      point(-w, sill, 0.183),
      point(-w, sill, -0.1),
      concrete,
    )
  }

  // Pilasters, projecting spring blocks and copper flashing catch light
  // on both sides of the building in the orbit and reflected views.
  function hall(x: number, spec: Hall, side = 0) {
    const { bays, pitch, z, bottom, top } = spec
    const w = bays * pitch * 0.5
    block(x, w, -18.5, z - 0.1, bottom, top, brick)
    block(x, w + 0.11, -18.69, z + 0.16, bottom, bottom + 0.126, concrete)
    block(x, w + 0.14, -18.72, z + 0.216, top, top + 0.135, concrete)
    block(x, w + 0.167, -18.76, z + 0.257, top + 0.135, top + 0.22, brass, z + 0.257, zinc)
    for (let j = 0; j <= bays; j++) {
      const u = x - w + j * pitch
      const corner = j === 0 || j === bays
      const r = corner ? 0.157 : 0.122
      block(u, r, z - 0.21, z + (corner ? 0.23 : 0.112), bottom + 0.092, top, brick)
      block(u, r + 0.015, z - 0.12, z + (corner ? 0.26 : 0.14), top - 0.196, top - 0.083, concrete)
      if (j === bays) break
      window(u + pitch * 0.5, z, 0, 1, spec)
      if (spec !== gallery || Math.abs(u + pitch * 0.5 - cx) < 4) window(u + pitch * 0.5, -18.6, 0, -1, spec)
    }
    if (side) {
      for (let i = -4; i <= 4; i++) window(x + side * (w + 0.1), -13.16 - i * pitch, side, 0, spec)
    }
  }

  // Pitched roof lights sit on a kerb above the standing seams. The
  // iron gable closes both panes and the cap overlaps their ridge.
  function roofLight(x: number, z: number, w: number, foot: number) {
    const high = foot + 0.644
    const low = foot + 0.162
    block(x, w + 0.09, z - 0.878, z + 0.878, foot, low, zinc)
    for (const d of [-1, 1]) {
      const a = x - w * d
      const b = x + w * d
      const eave = z + d * 0.8
      face([a, low, eave], [b, low, eave], [b, high, z], [a, high, z], skylight)
      tri([b, low, eave], [b, low, z - d * 0.8], [b, high, z], 6, iron)
    }
    block(x, w + 0.05, z - 0.065, z + 0.065, high - 0.039, high + 0.035, zinc)
  }

  // The grillage stands back from the brick fins. The slits above it
  // let the light from the gallery wash up each chimney at night.
  function tower(x: number, z: number, side: number, rear: boolean) {
    block(x, 1.365, z - 1.365, z + 1.365, bed, 11.19, brick)
    block(x, 1.546, z - 1.546, z + 1.546, 11.19, 11.262, concrete)
    block(x, 1.267, z - 1.267, z + 1.267, 11.262, 11.524, brick)
    block(x, 1.315, z - 1.315, z + 1.315, 11.524, stackBase, zinc)
    const base = (rear ? gallery.top : works.top) + 0.22
    for (const d of [-1, 1]) {
      if (rear) block(x + d * 0.934, 0.118, z - 1.484, z - 1.296, -0.25, base, brick)
      // The outer shoulders wrap around the corner of the shaft.
      for (const e of [-1, 1])
        block(x + d * 1.241, 0.25, z + e * 1.241 - 0.25, z + e * 1.241 + 0.25, base, rear ? 11.07 : 10.784, brick)
    }
    function grille(nx: number, nz: number) {
      const point = (u: number, y: number, d: number): Point =>
        [x + nz * u + nx * d, y, z - nx * u + nz * d]
      face(point(-1, base, 1.377), point(1, base, 1.377),
        point(1, 11.19, 1.377), point(-1, 11.19, 1.377), louvre)
      for (let i = 0; i < 6; i++) {
        const u = (i - 2.5) * 0.4
        const r = i === 0 || i === 5 ? 0.106 : 0.067
        const a = point(u - r, base, 1.552)
        const b = point(u + r, base, 1.552)
        const c = point(u + r, 11.19, 1.474)
        const d = point(u - r, 11.19, 1.474)
        face(a, b, c, d, brick)
        face(b, point(u + r, base, 1.357), point(u + r, 11.19, 1.357), c, brick)
        face(point(u - r, base, 1.357), a, d, point(u - r, 11.19, 1.357), brick)
      }
    }
    grille(0, rear ? -1 : 1)
    grille(side, 0)
    if (!rear) grille(0, -1)
  }

  // A raised gallery spans the river. With no upstream reach, water
  // emerges from the dark intake under the gallery instead.
  if (!s.riverEnabled) {
    block(cx, 6.55, -18.6, -6.07, bed, gallery.bottom, iron)
    // Intake screens and their supports on the upstream elevation.
    for (let j = -1; j <= 1; j++)
      block(cx + 2.76 * j, 1.353, -18.676, -18.562, -0.25, gallery.bottom - 0.22, shutter)
    for (const j of [-1.5, -0.5, 0.5, 1.5])
      block(cx + 2.76 * j, 0.161, -19.065, -18.538, -0.25, gallery.bottom - 0.22, concrete)
    block(cx, 4.337, -19.119, -18.55, gallery.bottom - 0.22, gallery.bottom, concrete)
  }
  hall(cx, gallery)
  hall(cx, monitor)
  const roof = monitor.top + 0.22
  for (let j = 0; j < 3; j++) roofLight(cx, -10.94 - j * 3.05, 3.782, roof)
  // Stepped headwall in front of the first bank of lanterns.
  for (let i = 0; i < 3; i++) {
    const y = roof + 0.287 * i
    const w = 2.73 - i * 0.695
    block(cx, w, -9.96, -9.353, y, y + 0.228, brick)
    block(cx, w + 0.044, -9.998, -9.312, y + 0.228, y + 0.287, zinc)
  }
  block(cx, 1.112, -9.36, -9.296, roof, roof + 0.704, louvre)
  for (const d of [-1, 1]) block(cx + 1.158 * d, 0.066, -9.384, -9.266, roof, roof + 0.802, brick)

  for (const side of [-1, 1]) {
    const wing = cx + side * wingOffset
    block(wing, 2.7, -18.6, -7.7, bed, works.bottom, concrete, -6.35)
    for (let j = 0; j < 3; j++) {
      block(wing + side * (j * 1.07 - 0.535), 0.11, -8.1, -7.56, bed, works.bottom, concrete, -6.16)
    }
    hall(wing, works, side)
    for (let j = 0; j < 3; j++) roofLight(wing, -12.93 - j * 2.208, 1.917, works.top + 0.22)
    switchgear(side)
    for (const rear of [false, true]) {
      const x = cx + side * (rear ? 5.61 : 7.54),
        z = rear ? -17.32 : -10.24
      tower(x, z, side, rear)
      const h = stackRise(s)
      const cap = stackBase + h
      // Keep the paired crown mouldings in silhouette. The fluting
      // between them and the base is filtered on the round shaft.
      lathe(
        x,
        stackBase,
        z,
        [
          [0, 1.04, concrete],
          [0.138, 1.04, brass],
          [0.188, 0.942, crown],
          [0.37, 0.942, crown],
          [0.428, 0.982, crown],
          [0.49, 0.982, concrete],
          [0.54, 0.81, flue],
          [h - 0.81, 0.575, crown],
          [h - 0.735, 0.575, crown],
          [h - 0.708, 0.622, crown],
          [h - 0.644, 0.622, crown],
          [h - 0.626, 0.58, crown],
          [h - 0.385, 0.58, crown],
          [h - 0.358, 0.622, crown],
          [h - 0.294, 0.622, crown],
          [h - 0.276, 0.58, crown],
          [h, 0.58, concrete],
          [h, 0.47, soot],
          [h - 1.2, 0.47, soot],
          [h - 1.2, 0, soot],
        ],
        36,
      )
      // Two stringers on paired wall brackets, clear of the beacons.
      // Keep the pitch and section in sync with stationLadder in station.wgsl.
      const bottom = stackBase + 0.54
      const run = h - 1.35
      const rungs = Math.round(run / 0.31)
      const lean = (t: number) => z + 0.81 + 0.108 - 0.235 * t
      for (const d of [-1, 1])
        pipe(x + d * 0.16, bottom, bottom + run, lean(0), lean(1), 0.021, ladder)
      for (let i = 0; i < rungs; i++) {
        const t = (i + 0.5) / rungs
        const y = bottom + run * t
        const rail = lean(t)
        block(x, 0.16, rail - 0.015, rail + 0.015, y - 0.014, y + 0.014, ladder)
        if (i % 4 === 0 || i === rungs - 1) {
          for (const d of [-1, 1])
            block(x + d * 0.16, 0.023, rail - 0.16, rail, y - 0.031, y + 0.031, ladder)
        }
      }
      for (const d of [-1, 1]) {
        const mount = x + 0.33 * side * d
        block(mount, 0.116, z + 0.54 * d - 0.151, z + 0.54 * d + 0.151, cap - 0.427, cap - 0.375, iron)
        lathe(
          mount,
          cap - 0.38,
          z + 0.609 * d,
          [
            [0, 0.101, iron],
            [0.037, 0.101, beacon],
            [0.169, 0.086, beacon],
            [0.19, 0.064, iron],
            [0.19, 0.093, iron],
            [0.222, 0, iron],
          ],
          8,
        )
      }
    }
  }
}
