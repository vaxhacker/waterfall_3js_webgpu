import type { Settings } from '../sim/settings'
import type { Finish, Point, Triangle } from './architecture'
import { bankScale } from './planting'
import { insetRelief } from './reliefs'

const dressed = 6, coursed = 6.125, fluted = 6.1875, gilding = 6.25, carving = 6.375
const { sin, cos, max, min, hypot, PI } = Math
const TAU = 2 * PI
const shaftFoot = 1.16, drumHeight = 0.77, shaftTop = shaftFoot + 8 * drumHeight

type Profile = readonly (readonly [radius: number, y: number])[]
const base: Profile = [
  [0.61, 0.95], [0.655, 0.99], [0.64, 1.04], [0.565, 1.06], [0.565, 1.085], [0.6, 1.115], [0.58, 1.15], [0.505, 1.165],
]
const capital: Profile = [
  [0.39, 7.31], [0.4, 7.42], [0.46, 7.45], [0.59, 7.53], [0.64, 7.6], [0.62, 7.635],
]

const centerX = -0.68, spacing = 3.84, front = 5.2, bayDepth = 2.3
// Front bays move apart with the banks, each as one piece.
function columnX(s: Settings, side: number, z: number) {
  const expansion = 2.48 * (bankScale(s.opening, max(0.6, s.bankStart), z) - 1)
  const hearth = side < 0 && s.fire ? 1.23 * min(1, max(0, (z - 1.6) / 1.43)) : 0
  return centerX + side * (spacing + min(2.85, max(hearth, expansion)))
}

/** Keep both kinds of bank stone out of the stairs and footings. The
 * central rock shelf still carries the falls between the two rear piers. */
export function ruinCourt(s: Settings) {
  if (s.region !== 'Ancient ruins') return
  const margin = 1.1 // half a plinth plus room for worn edges and weathering
  const end = front + margin
  // Start with the widest bay so a rock cut back to the next one
  // is checked there too. The rear two pairs share the same width.
  const bays = [0, 1, 2].map((bay) => {
    const z = front - bay * bayDepth
    const left = columnX(s, -1, z), right = columnX(s, 1, z)
    const start = bay === 2 ? z - bayDepth - margin : z - margin
    return { axis: (left + right) / 2, width: (right - left) / 2 + margin, start, end }
  })
  for (const side of [-1, 1]) {
    bays.push({ axis: centerX + side * spacing, width: margin, start: front - 4 * bayDepth - margin, end })
  }
  return bays
}

/** Ten fluted columns on stepped footings. The rear six carry a beam and an arch. */
export function ruins(s: Settings, tri: Triangle<Finish>) {
  let seed = 90731
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  /** A six-sided stone with worn edges. Bits 1, 2 and 4 of a corner's index
   * give its end along each axis. */
  function stone(corners: Point[], kind = dressed, cut = 0.016) {
    const tone = 0.84 + 0.24 * rand()
    const mid = [0, 1, 2].map((i) => corners.reduce((sum, p) => sum + p[i]! / 8, 0))
    const flat = (...ring: Point[]) => {
      const a = ring[0]!
      for (let i = 2; i < ring.length; i++) {
        const b = ring[i - 1]!, c = ring[i]!
        const u = b.map((v, k) => v - a[k]!), w = c.map((v, k) => v - a[k]!)
        const out =
          (u[1]! * w[2]! - u[2]! * w[1]!) * (a[0] - mid[0]!) +
          (u[2]! * w[0]! - u[0]! * w[2]!) * (a[1] - mid[1]!) +
          (u[0]! * w[1]! - u[1]! * w[0]!) * (a[2] - mid[2]!)
        if (out > 0) tri(a, b, c, kind, tone)
        else tri(a, c, b, kind, tone)
      }
    }
    // Draw every corner back along its edges, once for each face it touches.
    const worn = corners.map((p, v) => {
      const wear = cut * (0.6 + 2 * rand() ** 3)
      return [1, 2, 4].map((axis): Point => {
        const q: Point = [...p]
        for (const along of [1, 2, 4]) {
          if (along === axis) continue
          const e = corners[v ^ along]!
          const t = min(0.42, wear / hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2]))
          for (const k of [0, 1, 2] as const) q[k] += t * (e[k] - p[k])
        }
        return q
      })
    })
    for (let f = 0; f < 3; f++) {
      const g = (f + 1) % 3, h = (f + 2) % 3
      const axis = 1 << f, u = 1 << g, w = 1 << h
      for (const v of [0, axis]) flat(worn[v]![f]!, worn[v | u]![f]!, worn[v | u | w]![f]!, worn[v | w]![f]!)
      if (!cut) continue
      for (const v of [0, u, w, u | w]) flat(worn[v]![g]!, worn[v | axis]![g]!, worn[v | axis]![h]!, worn[v]![h]!)
    }
    if (cut) for (const [a, b, c] of worn) flat(a!, b!, c!)
  }
  function slab(x: number, z: number, w: number, d: number, low: number, high: number, kind?: number, cut?: number) {
    stone(Array.from({ length: 8 }, (_, v): Point =>
      [x + (v & 1 ? w : -w), v & 2 ? high : low, z + (v & 4 ? d : -d)]), kind, cut)
  }
  // The pool reads its bed from material 4, just inside the stone in view.
  function bed(x: number, z: number, w: number, d: number, y: number) {
    const a: Point = [x - w, y, z + d], c: Point = [x + w, y, z - d]
    tri(a, [x + w, y, z + d], c, 4, 0.9)
    tri(a, c, [x - w, y, z - d], 4, 0.9)
  }

  function turned(x: number, z: number, rows: Profile) {
    const sides = 24
    const reach = max(...rows.map(([r]) => r))
    const spot = (j: number, i: number) => {
      const [r, y] = rows[j]!
      const [r0, y0] = rows[max(0, j - 1)]!, [r1, y1] = rows[min(rows.length - 1, j + 1)]!
      const a = (TAU * i) / sides, l = hypot(r1 - r0, y1 - y0)
      const p: Point = [x + r * sin(a), y, z + r * cos(a)]
      const n: Point = [((y1 - y0) / l) * sin(a), (r0 - r1) / l, ((y1 - y0) / l) * cos(a)]
      return { p, n, shade: 1 - 1.5 * (reach - r) }
    }
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < sides; i++) {
        const a = spot(j - 1, i), b = spot(j - 1, i + 1), c = spot(j, i), d = spot(j, i + 1)
        tri(a.p, b.p, c.p, dressed, [a.shade, b.shade, c.shade], a.n, b.n, c.n)
        tri(c.p, b.p, d.p, dressed, [c.shade, b.shade, d.shade], c.n, b.n, d.n)
      }
  }

  type Rim = readonly [y: number, shade: number, lift?: (angle: number) => number]
  /** Twenty concave flutes between the rims. */
  function drum(x: number, z: number, ...rims: Rim[]) {
    const step = TAU / 40
    const spot = (k: number, [y, , lift]: Rim): Point => {
      const a = step * k
      const r = (0.507 - (0.12 * (y - shaftFoot)) / (shaftTop - shaftFoot)) * (k % 2 ? 0.957 : 1)
      const rim = lift ? r - 0.027 * (1 + sin(7 * a + z)) ** 2 : r
      return [x + rim * sin(a), y + (lift?.(a) ?? 0), z + rim * cos(a)]
    }
    const last = rims.at(-1)!
    for (let k = 0; k < 40; k++) {
      const a = step * k, b = a + step
      const n: Point = [sin(a), 0, cos(a)], m: Point = [sin(b), 0, cos(b)]
      // Add 0, 2 or 4 to the shade for the way rockVS leans each normal:
      // back at a right arris, not at all in a hollow, forward at a left arris.
      const [f, g] = k % 2 ? [2, 0] : [4, 2]
      for (let j = 1; j < rims.length; j++) {
        const low = rims[j - 1]!, high = rims[j]!
        const p = spot(k + 1, low), q = spot(k, high)
        tri(spot(k, low), p, q, fluted, [f + low[1], g + low[1], f + high[1]], n, m, n)
        tri(q, p, spot(k + 1, high), fluted, [f + high[1], g + low[1], g + high[1]], n, m, m)
      }
    }
    // Fan the fracture into a shallow hollow. Strips across a chipped
    // rim would bridge the missing pieces and leave slivers in the air.
    if (last[2]) for (let k = 0; k < 40; k++) {
      tri(spot(k, last), spot(k + 1, last), [x, last[0] + 0.21, z], dressed, [0.98, 0.98, 0.56])
    }
  }

  // An eight-petal rosette, repeated from the keystone on the
  // two front plinths. Only its centre and the lip of the rim retain gold.
  function rosette(x: number, y: number, z: number, size: number) {
    const point = (i: number, r: number, relief: number): Point => {
      const a = i * PI / 16
      return [x + size * r * cos(a), y + size * r * sin(a), z + size * relief]
    }
    const lip = (j: number) => point(j, 0.9, 0.22)
    const petal = (j: number) => point(j, 0.7, j % 4 === 2 ? 0.32 : 0.05)
    const boss = (j: number) => point(j, 0.24, 0.28)
    const band = (a: Point, b: Point, c: Point, d: Point, kind: number) => {
      tri(a, b, c, kind, 1)
      tri(c, b, d, kind, 1)
    }
    for (let i = 0; i < 32; i++) {
      band(point(i, 1, -0.06), point(i + 1, 1, -0.06), lip(i), lip(i + 1), gilding)
      band(lip(i), lip(i + 1), petal(i), petal(i + 1), dressed)
      band(petal(i), petal(i + 1), boss(i), boss(i + 1), dressed)
      tri(boss(i), boss(i + 1), point(0, 0, 0.42), gilding, 1.08)
    }
  }

  for (const side of [-1, 1]) {
    for (let bay = 0; bay < 5; bay++) {
      const z = front - bay * bayDepth
      const x = columnX(s, side, z)
      const drums = bay === 0 ? (side > 0 ? 2 : 4) : bay === 1 ? 6 : 8
      slab(x, z, 0.99, 0.99, -s.depth - 0.1, 0.7, coursed)
      slab(x, z, 1.02, 1.02, 0.7, 0.804)
      if (bay === 0) {
        slab(x, z, 1.025, 1.025, 0.055, 0.17)
        slab(x, z, 1.005, 1.005, 0.604, 0.69, carving)
        rosette(x, 0.39, z + 0.99, 0.2)
      }
      bed(x, z, 0.966, 0.966, 0.79)
      slab(x, z, 0.65, 0.65, 0.804, 0.95)
      turned(x, z, base)
      for (let k = 0; k < drums; k++) {
        const y = shaftFoot + k * drumHeight, tone = 0.84 + 0.2 * rand()
        drum(x, z, [y, 0.4], [y + 0.03, tone], [y + drumHeight, tone])
      }
      if (bay < 2) {
        // The next drum snapped off on a slant.
        const y = shaftFoot + drums * drumHeight
        const snap = (a: number) => max(0.065, 0.36 + (bay ? -side : side) * 0.23 * sin(a)
          + 0.08 * sin(3 * a + z) + 0.047 * sin(8 * a + x) + 0.027 * cos(17 * a + z))
        drum(x, z, [y, 0.4], [y + 0.03, 0.95], [y, 1, snap])
        continue
      }
      turned(x, z, capital)
      slab(x, z, 0.655, 0.655, shaftTop + 0.31, shaftTop + 0.385, gilding)
      slab(x, z, 0.69, 0.69, shaftTop + 0.385, shaftTop + 0.47)
    }

    // Two long stones meet over the middle column, under dentils and a
    // cornice that has lost one of its five blocks.
    const x = columnX(s, side, -1.7)
    for (const end of [-1, 1]) slab(x, -1.7 + end * 1.4545, 0.54, 1.4545, shaftTop + 0.47, shaftTop + 0.8)
    slab(x, -1.7, 0.53, 2.9, shaftTop + 0.8, shaftTop + 0.93, carving)
    for (let i = 0; i < 24; i++)
      for (const face of [-1, 1])
        slab(x + face * 0.57, 1.1 - i * 0.243, 0.045, 0.06, shaftTop + 0.82, shaftTop + 0.93, dressed, 0)
    for (let i = 0; i < 5; i++)
      if (i !== (side > 0 ? 2 : 1)) slab(x, 0.66 - i * 1.18, 0.64, 0.59, shaftTop + 0.93, shaftTop + 1.1)
    if (side > 0) insetRelief(tri, 'cornice', (u, v, d) => [x + u, shaftTop + 0.66 + v, 1.209 + d])

    // Each tread joins the next along the same edge even where the bays
    // fan out. The contact surface follows the sloping sides of the stone.
    const ends = [-1.7, -0.55, 0.6, 1.75, 2.9, 4.05, front, 6.12]
    for (let step = 0; step < 5; step++) {
      let back = -2.62
      for (const near of ends) {
        const top = min(0.77, step * 0.18 + 0.108 + rand() * 0.036)
        const corner = (v: number, y: number, w: number): Point => {
          const z = v & 4 ? near : back
          const x = columnX(s, side, min(front, z)) + side * (step * 0.39 - 1.48)
          return [x + (v & 1 ? w : -w), y, z]
        }
        stone(Array.from({ length: 8 }, (_, v) => corner(v, v & 2 ? top + 0.014 : -s.depth - 0.08, 0.21)),
          dressed, step < 2 ? 0.011 : 0)
        const a = corner(4, top, 0.2), b = corner(5, top, 0.2), c = corner(1, top, 0.2), d = corner(0, top, 0.2)
        tri(a, b, c, 4, 0.9)
        tri(a, c, d, 4, 0.9)
        back = near
      }
    }
  }

  // Radial wedges with a raised outer band, locked by a proud keystone.
  function wedge(j: number, low: number, high: number, near: number, kind?: number) {
    stone(Array.from({ length: 8 }, (_, v): Point => {
      const a = ((j + (v & 1)) * PI) / 23, r = v & 2 ? high : low
      return [centerX + (3.42 + r) * cos(a), 8.275 + (0.81 + r) * sin(a), v & 4 ? near : -4.56]
    }), kind)
  }
  for (let j = 0; j < 23; j++) {
    if (j === 11) {
      wedge(j, -0.19, 0.94, -3.16, carving)
      rosette(centerX, 9.47, -3.16, 0.22)
      continue
    }
    wedge(j, 0, 0.68, -3.39 - 0.045 * rand())
    wedge(j, -0.1, 0, -3.28, gilding)
    wedge(j, 0.68, 0.84, -3.31)
  }
}
