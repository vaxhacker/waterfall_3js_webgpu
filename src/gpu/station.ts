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
  brass = 9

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

  // Revolve a profile about the vertical. The outgoing segment at each
  // knot owns its finish, including the inside of the open chimney.
  type Profile = readonly (readonly [number, number, number])[]
  function lathe(x: number, y: number, z: number, knots: Profile, steps = 12, fluted = false) {
    function point(i: number, j: number, [h, r]: Profile[number]): Point {
      const a = (2 * i * Math.PI) / steps
      const groove = fluted && j >= 3 && j <= 5 ? (i % 2) * 0.012 : 0
      return [x + (r - groove) * Math.cos(a), y + h, z + (r - groove) * Math.sin(a)]
    }
    for (const [j, knot] of knots.entries()) {
      const next = knots[j + 1]
      if (!next) break
      const finish = knot[2]
      let a = point(0, j, knot),
        b = point(0, j + 1, next)
      for (let i = 1; i <= steps; i++) {
        const c = point(i, j + 1, next),
          d = point(i, j, knot)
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

  // Three porcelain bushings on each switch house. With both supports
  // fixed, a shallow parabola gives the sag of each short conductor.
  function switchgear(wing: number, side: number) {
    const x = wing + side * 1.71
    const post = cx + side * 8.82
    const base = works.top + 0.22
    block(x, 0.39, -11.48, -8.79, base, base + 0.39, iron)
    block(x, 0.45, -11.54, -8.73, base + 0.39, base + 0.46, brass)
    for (let i = 0; i < 3; i++) {
      const z = -9.23 - i * 0.91
      const high = 10.75 + 0.08 * i
      const low = base + 1.16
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
          8,
        )
      }
      block(x, 0.091, z - 0.083, z + 0.083, low - 0.077, low + 0.044, brass)
      function cable(t: number, j: number): Point {
        const angle = j * Math.PI * 0.5
        const sag = 4 * t * (1 - t) * (0.33 + 0.09 * i)
        return [
          post + (x - post) * t,
          high + (low - high) * t - sag + 0.022 * Math.sin(angle),
          z + 0.022 * Math.cos(angle),
        ]
      }
      for (let k = 0; k < 12; k++) {
        const a = k / 12,
          b = (k + 1) / 12
        for (let j = 0; j < 4; j++) face(cable(a, j), cable(b, j), cable(b, j + 1), cable(a, j + 1), iron)
      }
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
    block(pier, 0.47, -5.18, -3, 8.38, 8.46, brass)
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
    block(x, 0.38, -4.6, -3.9, bridge + 0.25, bridge + 0.42, iron)
    for (const d of [-0.24, 0.24]) block(x + d, 0.058, -4.34, -4.16, bridge + 0.42, bridge + 0.68, iron)
    block(x, 0.31, -4.36, -4.13, bridge + 0.65, bridge + 0.69, brass)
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
    const sections = hall === monitor ? 6 : 10
    for (let i = 0; i < sections; i++) {
      const a = (2 * i) / sections - 1,
        b = (2 * (i + 1)) / sections - 1
      const x1 = r * a,
        x2 = r * b
      const y1 = head - rise * a * a,
        y2 = head - rise * b * b
      face(
        point(x1, sill, -0.069),
        point(x2, sill, -0.069),
        point(x2, y2, -0.069),
        point(x1, y1, -0.069),
        glass,
      )
      face(point(x1, y1, -0.07), point(x2, y2, -0.07), point(x2, y2, 0.04), point(x1, y1, 0.04), iron)
      face(
        point(x1, y1, 0.04),
        point(x2, y2, 0.04),
        point(x2, y2 + 0.046, 0.04),
        point(x1, y1 + 0.046, 0.04),
        iron,
      )
      const key = a >= -0.21 && b <= 0.21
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
    block(x, w + 0.167, -18.76, z + 0.257, top + 0.135, top + 0.22, brass)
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

  // A raised gallery spans the river. With no upstream reach, water
  // emerges from the dark intake under the gallery instead.
  if (!s.riverEnabled) block(cx, 6.55, -18.6, -6.07, bed, gallery.bottom, iron)
  hall(cx, gallery)
  hall(cx, monitor)
  // Stepped crown on the clerestory. Keep the skyline below the flues.
  for (let i = 0; i < 3; i++) {
    const y = monitor.top + 0.22 + 0.131 * i
    block(cx, 1.96 - 0.44 * i, -12.1, monitor.z + 0.09, y, y + 0.131, i === 2 ? brass : brick)
  }

  for (const side of [-1, 1]) {
    const wing = cx + side * wingOffset
    block(wing, 2.7, -18.6, -7.7, bed, works.bottom, concrete, -6.35)
    for (let j = 0; j < 3; j++) {
      block(wing + side * (j * 1.07 - 0.535), 0.11, -8.1, -7.56, bed, works.bottom, concrete, -6.16)
    }
    hall(wing, works, side)
    switchgear(wing, side)
    for (const rear of [false, true]) {
      const x = cx + side * (rear ? 5.61 : 7.54),
        z = rear ? -17.32 : -10.24
      block(x, 1.41, z - 1.5, z + 1.5, bed, 11.23, brick)
      block(x, 1.52, z - 1.58, z + 1.58, 11.23, 11.43, concrete)
      block(x, 1.29, z - 1.31, z + 1.31, 11.43, stackBase, iron)
      // Deep cooling louvres with metal nosings between paired piers.
      block(x, 0.79, z + 1.48, z + 1.524, 9.25, 10.98, soot)
      for (let i = 0; i < 10; i++) {
        const y = 9.27 + i * 0.17
        block(x, 0.78, z + 1.513, z + 1.576, y, y + 0.063, iron, z + 1.696)
      }
      for (const d of [-1, 1]) {
        const u = x + d * 1.065
        block(u, 0.226, z + 1.47, z + 1.66, 9.15, 11.23, brick)
        block(u, 0.059, z + 1.612, z + 1.69, 9.32, 11.14, brass)
      }
      const h = stackRise(s)
      lathe(
        x,
        stackBase,
        z,
        [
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
          [h - 1.2, 0, soot],
        ],
        64,
        true,
      )
      // Steel ladder on stand-offs follows the taper. Use the same spacing
      // at all stack heights, including the shortest slider position.
      const rungs = Math.floor((h - 0.48) / 0.31)
      const lean = (t: number) => z + 0.68 + 0.34 * (1 - t)
      for (const d of [-1, 1])
        pipe(
          x + side * 0.32 + d * 0.152,
          stackBase + 0.26,
          stackBase + h - 0.28,
          lean(0),
          lean(1),
          0.02,
          iron,
        )
      for (let i = 0; i <= rungs; i++) {
        const t = i / rungs,
          y = stackBase + 0.26 + t * (h - 0.54)
        block(x + side * 0.32, 0.156, lean(t) - (i % 4 ? 0.018 : 0.37), lean(t) + 0.018, y, y + 0.027, iron)
      }
      const cap = stackBase + h
      for (const d of [-1, 1]) {
        block(x, 0.126, z + 0.63 * d - 0.151, z + 0.63 * d + 0.151, cap - 0.432, cap - 0.375, iron)
        lathe(
          x,
          cap - 0.38,
          z + 0.688 * d,
          [
            [0, 0.101, iron],
            [0.037, 0.101, beacon],
            [0.159, 0.086, beacon],
            [0.204, 0.059, beacon],
            [0.215, 0, beacon],
          ],
          8,
        )
      }
    }
  }
}
