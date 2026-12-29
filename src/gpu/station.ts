import { LIP } from '@waterfallsim/studio/scene/nappe'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import {
  bridgeLevel,
  gateLamps,
  stackBase,
  stackRise,
  stationHalls,
  stationX,
  wingOffset,
} from '@waterfallsim/studio/scene/station'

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
  strip = 12,
  crown = 13,
  skylight = 14,
  winding = 15,
  shutter = 16,
  penstock = 17

// Depths of a facade out from its reference plane: the solid core, the glass,
// the brick skin and the projecting arch.
const facade = { core: -0.5, pane: -0.42, wall: 0.03, ring: 0.09 }

// Both wings have three leads sagging from the masonry to the porcelain
// bushings. The works roof stays at the same level above both intakes.
const worksRoof = stationHalls(false)[2].top + 0.22
function switchTerminals(side: number, i: number) {
  return {
    x: stationX + side * 10.62,
    post: stationX + side * 9.17,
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
        for (const edge of [-1, 1]) vertices.push(post + (x - post) * t, y, z, x - post, dy, 0, 0.022, edge)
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
  function pipe(
    x: number,
    y: number,
    top: number,
    z: number,
    end: number,
    r: number,
    finish: number,
    steps = 12,
  ) {
    const ring = (i: number, v: number, d: number): Point => [
      x + r * Math.cos((2 * i * Math.PI) / steps),
      v,
      d + r * Math.sin((2 * i * Math.PI) / steps),
    ]
    for (let i = 0; i < steps; i++)
      face(ring(i, y, z), ring(i, top, end), ring(i + 1, top, end), ring(i + 1, y, z), finish)
  }

  // An oil-filled transformer: a tank between two banks of cooling fins, a
  // conservator drum on legs, and three shedded bushings through the lid.
  function switchgear(side: number) {
    const { x, post } = switchTerminals(side, 0)
    const base = worksRoof
    block(x, 0.42, -11.6, -8.67, base, base + 0.07, concrete)
    block(x, 0.27, -11.42, -8.85, base + 0.07, base + 0.42, iron)
    block(x, 0.31, -11.46, -8.81, base + 0.42, base + 0.46, iron)
    for (let i = 0; i < 17; i++) {
      const z = -11.32 + i * 0.149
      for (const d of [-1, 1]) block(x + d * 0.335, 0.065, z - 0.02, z + 0.02, base + 0.1, base + 0.4, iron)
    }
    for (const d of [-1, 1]) block(x + d * 0.2, 0.025, -11.34, -11.26, base + 0.46, base + 0.7, iron)
    lathe(
      x,
      base + 0.78,
      -11.3,
      [
        [-0.36, 0, iron],
        [-0.36, 0.13, iron],
        [0.36, 0.13, iron],
        [0.36, 0, iron],
      ],
      10,
      'x',
    )
    const shed: [number, number, number][] = []
    for (let j = 0; j < 7; j++) shed.push([j * 0.075, 0.115, concrete], [j * 0.075 + 0.045, 0.058, concrete])
    for (let i = 0; i < 3; i++) {
      const { z, high, low } = switchTerminals(side, i)
      block(post, 0.29, z - 0.087, z + 0.087, high - 0.13, high + 0.05, iron)
      lathe(
        x,
        base + 0.46,
        z,
        [
          [0, 0.1, iron],
          [0.05, 0.1, iron],
          [0.05, 0, iron],
        ],
        8,
      )
      lathe(x, base + 0.52, z, [...shed, [0.53, 0.05, concrete]], 8)
      lathe(
        x,
        base + 1.05,
        z,
        [
          [0, 0.05, brass],
          [0.09, 0.05, brass],
          [0.12, 0.075, brass],
          [0.16, 0.075, brass],
          [0.16, 0, brass],
        ],
        8,
      )
      // A short string of discs takes up the lead at the wall bracket.
      for (let k = 0; k < 4; k++) {
        const t = 0.05 + k * 0.032
        const y = high + (low - high) * t - 4 * (0.33 + 0.09 * i) * t * (1 - t)
        lathe(
          post + (x - post) * t,
          y - 0.012,
          z,
          [
            [0, 0, concrete],
            [0, 0.062, concrete],
            [0.024, 0.062, concrete],
            [0.024, 0, concrete],
          ],
          7,
        )
      }
    }
  }

  // The sluice sill is just below the live sheet. Set the piers back from
  // the brink so secondary jets leave the gates unobstructed.
  block(cx, 4.08, -11, s.riverEnabled ? -3.38 : -3.26, bed, crest, concrete)
  for (const side of [-1, 1]) {
    const pier = cx + side * 4.17
    block(pier, 0.59, -9, -2.86, bed, 7.62, concrete, -1.7)
    block(pier, 0.7, -8.8, -2.74, 7.62, 7.86, concrete)
    block(pier, 0.5, -5.2, -2.94, 7.86, 8.26, concrete)
    block(pier, 0.36, -5, -3.1, 8.26, 8.62, concrete)
    block(pier, 0.44, -5.1, -3.02, 8.62, 8.72, zinc)
    const wall = cx + side * 6.26
    block(wall, 1.67, -12, -3.94, bed, 6.92, concrete, -2.9)
    block(wall, 1.75, -9.8, -3.2, 6.92, 7.16, concrete)
    rail(wall, 1.63, -3.32, 7.16, 6)
    // Battered buttresses divide the wall. Two penstocks run between them.
    for (const j of [-1, 0, 1]) block(wall + j * 1.5, 0.19, -4.1, -3.3, bed, 6.92, concrete, -1.7)
    for (const sign of [-1, 1]) {
      const x = wall + sign * 0.75
      const slope = (y: number) => -3.72 + (0.82 * (6.92 - y)) / (6.92 - bed)
      pipe(x, bed, 6.9, slope(bed), slope(6.9), 0.36, penstock, 16)
      for (let y = 0.6; y < 6.9; y += 1.05)
        lathe(
          x,
          y,
          slope(y),
          [
            [-0.07, 0.35, iron],
            [-0.07, 0.43, iron],
            [0.07, 0.43, iron],
            [0.07, 0.35, iron],
          ],
          16,
        )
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
    lathe(
      x,
      bridge + 0.583,
      -4.25,
      [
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
      ],
      12,
      'x',
    )
  }
  for (const side of [-1, 1]) block(cx + side * 1.2, 0.11, -8.8, -3.89, crest, bridge, concrete)
  block(cx, 4.59, -9, -3.55, bridge, bridge + 0.25, concrete)
  rail(cx, 3.62, -3.62, bridge + 0.25, 13)

  // Work on an upright facade: u runs along the wall, h is the world height
  // and d the distance out from the reference plane.
  function facing(x: number, z: number, nx: number, nz: number) {
    const at = (u: number, h: number, d: number): Point => [x + nz * u + nx * d, h, z - nx * u + nz * d]
    function slab(u: number, w: number, d: number, e: number, y: number, v: number, finish: number) {
      face(at(u - w, y, e), at(u + w, y, e), at(u + w, v, e), at(u - w, v, e), finish)
      face(at(u + w, y, e), at(u + w, y, d), at(u + w, v, d), at(u + w, v, e), finish)
      face(at(u - w, y, d), at(u - w, y, e), at(u - w, v, e), at(u - w, v, d), finish)
      face(at(u - w, v, e), at(u + w, v, e), at(u + w, v, d), at(u - w, v, d), finish)
      face(at(u - w, y, d), at(u + w, y, d), at(u + w, y, e), at(u - w, y, e), finish)
    }
    return { at, slab }
  }

  // The wall is a brick skin with real openings between deep piers. Its
  // jambs and arch run back to the glass, and only the glass carries the
  // interior projection.
  type Hall = ReturnType<typeof stationHalls>[number]
  function elevation(x: number, z: number, nx: number, nz: number, hall: Hall, bays: number, end = 0.16) {
    const { pitch, bottom, top } = hall
    const { core, pane, wall, ring } = facade
    const { at: point, slab } = facing(x, z, nx, nz)
    const r = pitch * 0.37
    const sill = bottom + 0.28,
      head = top - 0.26
    const rise = Math.min(0.84 * r, (head - sill) * 0.3)
    const sections = hall === gallery ? 14 : 8
    const arch = (t: number, grow = 0) => head - rise * (1 - Math.sqrt(1 - t * t)) + grow
    const out = hall === gallery ? 0.36 : 0.17
    for (let j = 0; j <= bays; j++) {
      // The stepped headwall takes the place of the middle bays.
      if (hall === monitor && nz > 0 && j > 0 && j < bays - 1) continue
      const pier = (j - bays / 2) * pitch
      const corner = j === 0 || j === bays
      const w = corner ? end : pitch * 0.09
      const u = corner ? pier + Math.sign(pier) * (end - 0.16) : pier
      // The piers of the great hall rise through the parapet.
      const cap = hall === gallery ? top + 0.56 : top - 0.1
      slab(u, w, core, out, bottom + 0.092, cap, brick)
      slab(u, w + 0.05, core, out + 0.05, cap, cap + 0.1, concrete)
      if (j === bays) break
      const mid = pier + pitch * 0.5
      const at = (u: number, h: number, d: number) => point(mid + u, h, d)
      // The flat glass is a single convex polygon. A fan from the sill
      // avoids a long thin quad for every stone in the arch.
      const spring = head - rise
      const origin = at(0, sill, pane)
      tri(origin, at(r, sill, pane), at(r, spring, pane), 6, glass)
      tri(origin, at(-r, spring, pane), at(-r, sill, pane), 6, glass)
      const panel = (a: number, b: number, y: number, v: number, d: number, e: number, finish: number) =>
        face(at(a, y, d), at(b, y, e), at(b, v, e), at(a, v, d), finish)
      panel(-r, r, bottom, sill, wall, wall, brick)
      panel(-pitch * 0.5, -r, bottom, top, wall, wall, brick)
      panel(r, pitch * 0.5, bottom, top, wall, wall, brick)
      panel(-r, -r, sill, spring, wall, pane, brick)
      panel(r, r, sill, spring, pane, wall, brick)
      const stone = pitch * 0.075
      for (let i = 0; i < sections; i++) {
        const a = -Math.cos((Math.PI * i) / sections),
          b = -Math.cos((Math.PI * (i + 1)) / sections)
        const x1 = r * a,
          x2 = r * b
        const band = (lo: number, hi: number, d: number, finish: number) =>
          face(
            at(x1, arch(a, lo), d),
            at(x2, arch(b, lo), d),
            at(x2, arch(b, hi), d),
            at(x1, arch(a, hi), d),
            finish,
          )
        tri(origin, at(x2, arch(b), pane), at(x1, arch(a), pane), 6, glass)
        band(0, stone, ring, concrete)
        face(
          at(x1, arch(a), pane),
          at(x2, arch(b), pane),
          at(x2, arch(b), ring),
          at(x1, arch(a), ring),
          concrete,
        )
        face(
          at(x1, arch(a, stone), ring),
          at(x2, arch(b, stone), ring),
          at(x2, arch(b, stone), wall),
          at(x1, arch(a, stone), wall),
          concrete,
        )
        face(
          at(x1, arch(a, stone), wall),
          at(x2, arch(b, stone), wall),
          at(x2, top, wall),
          at(x1, top, wall),
          brick,
        )
      }
      slab(mid, pitch * 0.045, pane, 0.15, head - 0.05, Math.min(top, head + 0.24), concrete)
      slab(mid, r + 0.06, pane, 0.16, sill - 0.12, sill, concrete)
    }
  }

  // The courses run past the brickwork on every side that has windows.
  function hall(x: number, spec: Hall, side = 0) {
    const { bays, pitch, z, bottom, top } = spec
    const w = bays * pitch * 0.5
    const { core } = facade
    // The wings run on past their windows to the corner turrets.
    const far = side ? 0.32 : 0
    const course = (out: number, y: number, v: number, finish: number) =>
      block(x + side * far, w + out + far, -18.6 - out, z + out, y, v, finish)
    // The brick stays behind the glass on every side.
    const inset = side ? 0.25 : 0.2
    block(x + side * (far - inset), w + far - inset, -18.6 - core, z + core, bottom, top, brick)
    course(0.2, bottom, bottom + 0.126, concrete)
    course(0.24, top, top + 0.135, concrete)
    course(0.24, top + 0.135, top + 0.22, zinc)
    elevation(x, z, 0, 1, spec, bays)
    // The rear towers cover the last bays of the gallery.
    if (spec === gallery) elevation(x, -18.6, 0, -1, spec, 3, 0.4)
    else elevation(x, -18.6, 0, -1, spec, bays)
    if (side) elevation(x + side * (w + 0.64), -13.16, side, 0, spec, 11, 0.4)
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

  // A tower under each chimney. The two in front stand forward of the halls
  // and run from the dam to the sky, with tall lit slots between brick fins
  // and corner piers that rise past the parapet.
  function tower(x: number, z: number, side: number, rear: boolean) {
    const back = z - (rear ? 1.45 : 1.9)
    const front = rear ? z + 1.6 : -7.2
    const foot = rear ? 11.38 : 7.16
    if (rear) block(x, 1.6, back, front, bed, 11.2, brick)
    else {
      block(x, 1.72, back - 0.05, front + 0.2, bed, foot + 0.3, concrete, -5.6)
      block(x, 1.32, back + 0.28, front - 0.28, foot, 11.2, brick)
      slots(x, front, 0, 1, foot + 0.3)
      slots(x + side * 1.6, z, side, 0, works.top + 0.22)
    }
    block(x, 1.68, back - 0.08, front + 0.08, 11.2, 11.38, concrete)
    for (const d of [-1, 1])
      for (const e of [back + 0.26, front - 0.26]) {
        block(x + d * 1.34, 0.26, e - 0.26, e + 0.26, foot, 11.72, brick)
        block(x + d * 1.34, 0.31, e - 0.31, e + 0.31, 11.72, 11.82, concrete)
      }
    block(x, 1.3, back + 0.5, front - 0.45, 11.38, 11.9, brick)
    block(x, 1.37, back + 0.43, front - 0.38, 11.9, 12.02, concrete)
    block(x, 1.18, z - 1.18, Math.max(z + 1.18, front - 0.9), 12.02, stackBase, concrete)
    // Four slots a face, between three fins.
    function slots(px: number, pz: number, nx: number, nz: number, base: number) {
      const { at, slab } = facing(px, pz, nx, nz)
      const half = 1.08
      face(
        at(-half, base, -0.27),
        at(half, base, -0.27),
        at(half, 11.2, -0.27),
        at(-half, 11.2, -0.27),
        strip,
      )
      const step = half / 2
      for (let i = 1; i < 4; i++) slab(i * step - half, 0.11, -0.28, -0.05, base, 11.2, brick)
      slab(0, half, -0.28, -0.02, base - 0.02, base + 0.16, concrete)
    }
  }

  // A slim stair turret closes each end of the front.
  function turret(x: number) {
    const z = -8.05
    block(x, 0.44, z - 0.5, z + 0.7, bed, works.bottom, concrete, -5.9)
    block(x, 0.4, z - 0.45, z + 0.6, works.bottom, 10.3, brick)
    block(x, 0.46, z - 0.51, z + 0.66, 10.3, 10.42, concrete)
    block(x, 0.29, z - 0.34, z + 0.45, 10.42, 10.8, brick)
    block(x, 0.35, z - 0.4, z + 0.51, 10.8, 10.9, zinc)
    block(x, 0.09, z + 0.59, z + 0.615, works.bottom + 0.5, 10.05, strip)
  }

  // A raised gallery spans the river. With no upstream reach, water
  // emerges from the dark intake under the gallery instead.
  if (!s.riverEnabled) {
    block(cx, 6, -18.6, -6.07, bed, gallery.bottom, iron)
    // Intake screens and their supports on the upstream elevation.
    for (let j = -1; j <= 1; j++)
      block(cx + 2.76 * j, 1.353, -18.676, -18.562, -0.25, gallery.bottom - 0.22, shutter)
    for (const j of [-1.5, -0.5, 0.5, 1.5])
      block(cx + 2.76 * j, 0.161, -19.065, -18.538, -0.25, gallery.bottom - 0.22, concrete)
    block(cx, 4.337, -19.119, -18.55, gallery.bottom - 0.22, gallery.bottom, concrete)
  }
  // Concrete cheeks close the ends of the intake behind the deck.
  if (!s.riverEnabled)
    for (const side of [-1, 1])
      block(cx + side * 5.32, 0.71, -7.5, -6.03, 6.9, gallery.bottom + 0.03, concrete)
  hall(cx, gallery)
  hall(cx, monitor)
  const roof = monitor.top + 0.22
  for (let j = 0; j < 3; j++) roofLight(cx, -11.4 - j * 2.9, 3.4, roof)
  // A stepped headwall crowns the boiler house, with a tall louvre lit from
  // the hall behind it.
  for (let i = 0; i < 3; i++) {
    const w = 2.3 - i * 0.58
    const y = roof + 0.36 * i - 0.36
    block(cx, w, -10.5, -9.62 + 0.03 * i, i ? y : monitor.bottom, y + 0.36, brick)
    block(cx, w + 0.06, -10.56, -9.56 + 0.03 * i, y + 0.36, y + 0.45, concrete)
  }
  for (let i = -2; i <= 2; i++)
    block(cx + i * 0.42, 0.1, -9.6, -9.48, monitor.bottom + 0.3, roof + 0.9, strip)

  for (const side of [-1, 1]) {
    const wing = cx + side * wingOffset
    block(cx + side * 10.72, 1.75, -18.6, -7.7, bed, works.bottom, concrete, -6.35)
    for (const j of [-0.45, 0.45]) block(wing + side * j, 0.2, -8.1, -7.2, bed, works.bottom, concrete, -5.3)
    hall(wing, works, side)
    turret(cx + side * 12.1)
    for (let j = 0; j < 3; j++) roofLight(wing + side * 0.2, -13.1 - j * 2.1, 1.35, works.top + 0.22)
    switchgear(side)
    for (const rear of [false, true]) {
      const x = cx + side * (rear ? 5.61 : 7.54),
        z = rear ? -17.32 : -10.24
      tower(x, z, side, rear)
      const h = stackRise(s)
      const cap = stackBase + h
      lathe(
        x,
        stackBase,
        z,
        [
          [0, 1.14, concrete],
          [0.16, 1.14, crown],
          [0.22, 1.05, crown],
          [0.4, 1.05, flue],
          [0.4, 0.8, flue],
        ],
        32,
      )
      // Sixteen deep flutes, cut into the shaft so they show at its edge.
      const foot = stackBase + 0.4
      const run = h - 1.5
      const ring = (i: number, top: number): Point => {
        const a = (i * Math.PI) / 32
        const r = 0.98 - 0.4 * top - 0.055 * (1 - Math.cos(16 * a)) * 0.5
        return [x + r * Math.cos(a), foot + run * top, z + r * Math.sin(a)]
      }
      for (let i = 0; i < 64; i++) face(ring(i, 0), ring(i, 1), ring(i + 1, 1), ring(i + 1, 0), flue)
      // A heavy banded crown: a neck ring, the railed gallery, a tall drum
      // and the projecting lip.
      lathe(
        x,
        cap,
        z,
        [
          [-1.16, 0.5, crown],
          [-1.12, 0.63, crown],
          [-1.02, 0.63, crown],
          [-0.92, 0.77, crown],
          [-0.8, 0.77, crown],
          [-0.8, 0.62, crown],
          [-0.34, 0.6, crown],
          [-0.26, 0.7, crown],
          [-0.05, 0.7, crown],
          [0, 0.66, soot],
          [0, 0.5, soot],
          [-1, 0.5, soot],
          [-1, 0, soot],
        ],
        32,
      )
      // Two stringers on paired wall brackets, clear of the beacons.
      // Keep the pitch and section in sync with stationLadder in station.wgsl.
      const rungs = Math.round(run / 0.31)
      const lean = (t: number) => z + 0.98 + 0.085 - 0.4 * t
      for (const d of [-1, 1]) pipe(x + d * 0.16, foot, foot + run, lean(0), lean(1), 0.021, ladder)
      for (let i = 0; i < rungs; i++) {
        const t = (i + 0.5) / rungs
        const y = foot + run * t
        const rail = lean(t)
        block(x, 0.16, rail - 0.015, rail + 0.015, y - 0.014, y + 0.014, ladder)
        if (i % 4 === 0 || i === rungs - 1) {
          for (const d of [-1, 1]) block(x + d * 0.16, 0.023, rail - 0.16, rail, y - 0.031, y + 0.031, ladder)
        }
      }
      // The aviation lamps stand on the railed gallery below the lip.
      for (const rail of [0.16, 0.34])
        lathe(
          x,
          cap - 0.8 + rail,
          z,
          [
            [0, 0.72, iron],
            [0, 0.76, iron],
            [0.04, 0.76, iron],
            [0.04, 0.72, iron],
          ],
          24,
        )
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6 + 0.2
        const u = x + 0.74 * Math.cos(a),
          v = z + 0.74 * Math.sin(a)
        block(u, 0.02, v - 0.02, v + 0.02, cap - 0.8, cap - 0.42, iron)
      }
      for (const d of [-1, 1]) {
        const mount = x + 0.33 * side * d
        block(mount, 0.035, z + 0.64 * d - 0.035, z + 0.64 * d + 0.035, cap - 0.8, cap - 0.38, iron)
        lathe(
          mount,
          cap - 0.38,
          z + 0.64 * d,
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
