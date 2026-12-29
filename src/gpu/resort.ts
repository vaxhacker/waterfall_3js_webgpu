import { sceneBase } from '@waterfallsim/studio/scene/scene-base'
import {
  poolAxis as axis,
  poolHead as head,
  resortLadders,
  resortPlan,
  type ResortPlan,
} from '@waterfallsim/studio/scene/resort'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { masonry, type Triangle } from '@waterfallsim/studio/graphics/architecture'
import { box, fixed, rod, rotor, tau, turn, type Point } from '@waterfallsim/studio/graphics/waterfront-parts'

// The existing built-material pass and shadow map cover these finishes.
// Only large solids receive caps in the shared contact raster. Rails and
// shades leave the moving water, swimmers and objects underneath them free.
const lining = 114,
  coping = 115,
  stone = 116,
  steel = 117,
  grille = 118,
  accent = 119

// Sweep a single tube over the bend. Shared rings and radial normals
// keep the reflected highlight continuous through the chrome elbow.
export function swimLadder(
  tri: Triangle,
  side: number,
  z: number,
  width: number,
  deck: number,
  preview: boolean,
  floor: number,
  pool = false,
) {
  const { block } = masonry(tri)
  const x = axis + side * (width - 0.25)
  const metal = pool ? steel : 102
  const foot = Math.max(floor + 0.084, Math.min(-0.32, deck - 1.53))
  if (deck - foot < 0.23) return
  const steps = preview ? 5 : pool ? 8 : 10
  const sides = preview ? 4 : 6
  for (const edge of [-1, 1]) {
    const p = z + edge * 0.334
    function ring(angle: number, y: number) {
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const u = x + side * 0.313 * (1 - c)
      return Array.from({ length: sides }, (_, k) => {
        const t = (k * tau) / sides
        const n: Point = [c * Math.cos(t), -side * s * Math.cos(t), Math.sin(t)]
        const v: Point = [u + 0.034 * n[0], y + 0.034 * n[1], p + 0.034 * n[2]]
        return { n, v }
      })
    }
    let a = ring(0, foot)
    for (let k = 0; k <= steps + 1; k++) {
      const angle = (Math.PI * Math.min(k, steps)) / steps
      const b = ring(angle, k > steps ? deck : deck + 0.36 + Math.sin(angle) * 0.313)
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides
        const lower = a[i]!,
          upper = b[i]!,
          next = b[j]!,
          base = a[j]!
        tri(lower.v, upper.v, next.v, 5.125, metal, lower.n, upper.n, next.n)
        tri(lower.v, next.v, base.v, 5.125, metal, lower.n, next.n, base.n)
      }
      a = b
    }
    block(x + side * 0.376, deck + 0.027, p, 0.14, 0.055, 0.14, pool ? grille : 103)
    block(x + side * 0.11, foot, p, 0.3, 0.068, 0.071, metal)
  }
  const rungs = Math.max(1, Math.round((deck - foot - 0.08) / 0.29))
  const pitch = (deck - foot - 0.08) / rungs
  for (let rung = 0; rung < rungs; rung++) block(x, deck - (rung + 0.56) * pitch, z, 0.1, 0.048, 0.676, metal)
}

function terrace(tri: Triangle, p: ResortPlan, preview: boolean) {
  // Alternate striped gores on a shallow domed canopy with a scalloped
  // valance. The canopy and the canvas sling cast actual moving shadows.
  for (let i = 0; i < p.seats; i++) {
    const side = i % 2 ? 1 : -1
    const n = side > 0 ? Math.floor(p.seats / 2) : Math.ceil(p.seats / 2)
    const z = head + p.service + ((p.length - p.service) * (Math.floor(i / 2) + 0.5)) / n
    const x = axis + side * (p.half + p.deck * 0.59)
    const draw = fixed(tri, [x, p.edge - 0.05, z], side > 0 ? 0 : Math.PI, 1)
    const h = 2.36 + 0.12 * Math.sin(i * 17)
    const radius = Math.min(1.57, p.deck * 0.39)
    rod(draw, [0, 0, 0], [0, h + 0.09, 0], 0.033, steel)
    turn(
      draw,
      [0, 0, 0],
      [
        [0, 0.23, steel],
        [0.12, 0.18, steel],
        [0.19, 0, steel],
      ],
      8,
    )
    const steps = preview ? 12 : 24
    const ring = (j: number, offset: number, drop: number): Point => {
      const angle = (j * tau) / steps + i * 0.54
      return [radius * offset * Math.cos(angle), h - drop, radius * offset * Math.sin(angle)]
    }
    for (let j = 0; j < steps; j++) {
      const shade = Math.floor(j / (steps / 12)) % 2 ? accent : stone
      const sag = (k: number) => (!preview && k % 2 ? 0.047 : 0)
      const a = ring(j, 0.48, 0.112 + sag(j) * 0.33)
      const b = ring(j + 1, 0.48, 0.112 + sag(j + 1) * 0.33)
      const c = ring(j + 1, 1, 0.52 + sag(j + 1)),
        d = ring(j, 1, 0.52 + sag(j))
      draw([0, h, 0], b, a, shade)
      draw(a, b, c, shade)
      draw(a, c, d, shade)
      const f = ring(j, 0.99, 0.655 + sag(j) * 1.62)
      draw(d, c, f, shade)
      draw(c, ring(j + 1, 0.99, 0.655 + sag(j + 1) * 1.62), f, shade)
    }
    for (const sign of [-1, 1]) {
      const t = sign * 0.63
      // Reclining slings, kickstands and folded towels.
      box(draw, [-0.37, 0.36, t], 0.64, 0.05, 0.322, stone)
      box(draw, [0.54, 0.575, t], 0.36, 0.05, 0.322, accent, -0.65)
      box(draw, [0.7, 0.764, t], 0.107, 0.044, 0.257, stone, -0.65)
      box(draw, [-0.55, 0.418, t], 0.13, 0.014, 0.331, accent)
      for (const leg of [-0.76, 0.31]) {
        box(draw, [leg, 0.178, t], 0.033, 0.186, 0.281, steel, Math.sign(leg) * 0.29)
      }
      if (!preview)
        for (const edge of [-0.336, 0.336]) {
          const at = t + edge
          rod(draw, [-1.02, 0.36, at], [0.26, 0.36, at], 0.027, steel)
          rod(draw, [0.26, 0.36, at], [0.847, 0.8, at], 0.027, steel)
        }
    }
  }
}

function railings(tri: Triangle, p: ResortPlan, height: number, preview: boolean) {
  const { block } = masonry(tri)
  const draw = rotor(tri, 5.125)
  const start = head + p.service
  const length = p.end - start
  if (length < 0.4) return
  const count = Math.ceil(length / 2.33)
  for (const side of [-1, 1]) {
    const x = axis + side * (p.half + Math.min(p.deck - 0.09, Math.max(0.56, p.coping + p.grate + 0.175)))
    const top = p.edge - 0.05 + height
    for (let i = 0; i <= count; i++) {
      const z = start + 0.08 + ((length - 0.16) * i) / count
      rod(draw, [x, p.edge - 0.084, z], [x, top, z], 0.044, steel)
      if (!preview) block(x, p.edge - 0.035, z, 0.17, 0.058, 0.17, steel)
    }
    rod(draw, [x, top, start], [x, top, p.end], 0.049, accent, 8)
    if (height > 0.28)
      rod(draw, [x, top - height * 0.45, start], [x, top - height * 0.45, p.end], 0.033, steel)
    block(x, p.edge + 0.008, start + length * 0.5, 0.075, 0.133, length, accent)
  }
}

function stair(tri: Triangle, p: ResortPlan, depth: number, steps: number) {
  const { block } = masonry(tri)
  const draw = rotor(tri, 5.125)
  const tread = p.stepRun / steps
  const rise = Math.min(0.235, (p.edge + depth - p.rise) / (steps + 1))
  const width = Math.min(2.68, p.half * 0.89)
  const x = axis + Math.max(0, p.half - p.radius - width * 0.5)
  for (let i = 0; i < steps; i++) {
    const y = p.edge - (i + 1) * rise
    const z = p.end - (i + 0.5) * tread
    block(x, (y - depth) * 0.5, z, width, y + depth, tread, lining, true)
    block(x, y - 0.015, z - tread * 0.5 + 0.021, width + 0.003, 0.039, 0.061, accent)
  }
  const post = x - width * 0.5 + 0.118
  const high: Point = [post, p.edge + 0.81, p.end + 0.106]
  const low: Point = [post, p.edge + 0.81 - rise * steps, p.end - tread * (steps - 0.5)]
  for (const q of [high, low]) rod(draw, [q[0], q[1] - 0.836, q[2]], q, 0.034, steel)
  rod(draw, high, low, 0.042, steel)
}

// Extrude the bullnose along the straight spans and around each return.
// The visible lip and its inset contact cap follow exactly the same arc.
function poolRim(tri: Triangle, p: ResortPlan, bottom: number) {
  const { face } = masonry(tri)
  const { radius, half, edge, end, coping: width } = p
  const lip = Math.min(width, p.apron)
  const profile = [
    [0.021, -0.122],
    [-0.037, -0.122],
    [-0.065, -0.095],
    [-0.065, -0.031],
    [-0.053, -0.011],
    [-0.032, 0],
    [1, 0],
    [1, -0.068],
  ] as const
  function section(x: number, z: number, dx: number, dz: number) {
    return profile.map(
      ([v, y]): Point => [x + dx * (v === 1 ? width : v), edge + y, z + dz * (v === 1 ? lip : v)],
    )
  }
  function span(a: Point[], b: Point[]) {
    for (let j = 1; j < a.length; j++) face(a[j - 1]!, b[j - 1]!, b[j]!, a[j]!, coping)
    const cap = ([x, , z]: Point): Point => [x, edge - 0.014, z]
    tri(cap(a[5]!), cap(b[5]!), cap(b[6]!), 4, 0.74)
    tri(cap(a[5]!), cap(b[6]!), cap(a[6]!), 4, 0.74)
  }
  for (const side of [-1, 1]) {
    const x = axis + side * half
    const a = section(x, head + radius, side, 0)
    const b = section(x, end - radius, side, 0)
    if (side > 0) span(a, b)
    else span(b, a)
  }
  span(section(axis + half - radius, end, 0, 1), section(axis - half + radius, end, 0, 1))
  if (!radius) return
  const count = Math.max(3, Math.ceil(Math.sqrt(radius) * 5.5))
  for (const side of [-1, 1])
    for (const direction of [-1, 1]) {
      const x = axis + side * half,
        z = direction > 0 ? end : head
      const top = edge - 0.047
      const low = ([u, , v]: Point): Point => [u, bottom, v]
      let a: Point = [0, 0, 0]
      let last: Point[] = []
      for (let i = 0; i <= count; i++) {
        const j = side === direction ? i : count - i
        const angle = (j * Math.PI) / (2 * count)
        const dx = side * Math.cos(angle),
          dz = direction * Math.sin(angle)
        const b: Point = [x + radius * (dx - side), top, z + radius * (dz - direction)]
        const next = section(b[0], b[2], dx, dz)
        if (i) {
          tri([x, top, z], a, b, 5.125, stone)
          tri([x, top - 0.014, z], [a[0], top - 0.014, a[2]], [b[0], top - 0.014, b[2]], 4, 0.74)
          face(a, low(a), low(b), b, lining)
          span(last, next)
        }
        last = next
        a = b
      }
    }
}

function headwall(s: Settings, p: ResortPlan, tri: Triangle) {
  const { block } = masonry(tri)
  // Keep existing intakes and the upstream river. An excavated outdoor
  // pool receives its own stepped headwall under the same 6.48 m lip.
  if (
    s.riverEnabled ||
    s.waterwayEntry !== 'Match' ||
    p.channel ||
    (p.indoor && s.hallBack) ||
    s.region === 'Power station'
  )
    return
  const width = p.half + p.deck
  if (p.indoor || s.resortWeir <= p.edge) {
    block(axis, (p.edge - 8) / 2, head - 0.58, width * 2, p.edge + 8, 1.16, lining, true)
    return
  }
  const mouth = Math.min(2.95, p.half)
  const h = s.resortWeir
  block(axis, (h - 8) / 2, head - 1.26, mouth * 2, h + 8, 2.44, lining, true)
  block(axis, h - 0.002, head - 0.67, mouth * 2 + 0.13, 0.111, 1.63, steel)
  block(axis, h - 0.139, head + 0.068, mouth * 2 + 0.13, 0.12, 0.15, accent)
  block(axis, h * 0.5 - 0.205, head - 0.005, mouth * 2 - 0.25, h - 0.03, 0.084, grille)
  for (const side of [-1, 1]) {
    const reach = width - mouth
    for (let j = 0; j < 3; j++) {
      const x = axis + side * (mouth + ((j + 0.5) * reach) / 3)
      const top = h * (1 - j * 0.288)
      block(x, (top - 8) / 2, head - 1.12, reach / 3, top + 8, 2.23, stone, true)
      block(x, top + 0.057, head - 1.12, reach / 3 + 0.13, 0.143, 2.35, coping)
      block(x, top - 0.106, head, reach / 3, 0.146, 0.047, accent)
    }
  }
}

export function resortPool(s: Settings, tri: Triangle, preview = false) {
  const p = resortPlan(s)
  const { half, length, end, rise, edge, deck, apron } = p
  const { face, block } = masonry(tri)
  const middle = head + length * 0.5
  const bottom = -s.depth
  // Stop the foundation inside the existing bed, including on a raised tank.
  const bed = bottom - 0.04
  const left = axis - half,
    right = axis + half
  // Two coincident slopes, one recessed just inside the visible tile.
  // The floor never replaces the wave surface or its depth buffer.
  const slope = (offset: number): [Point, Point, Point, Point] => [
    [left, bottom + rise + offset, end],
    [right, bottom + rise + offset, end],
    [right, bottom + offset, head],
    [left, bottom + offset, head],
  ]
  face(...slope(0.036), lining)
  const [a, b, c, d] = slope(0)
  tri(a, b, c, 4, 0.74)
  tri(a, c, d, 4, 0.74)
  // Even the lowest coping needs room for the recessed contact cap
  // above still water and the continuous paving under the deck.
  const top = sceneBase(s) === 'landscape' ? edge - 0.053 : Math.max(0.04, edge - 0.053)
  const extent = half + deck
  headwall(s, p, tri)
  for (const side of [-1, 1]) {
    const x = axis + side * half
    const lane = x + side * deck * 0.5
    block(lane, (top + bed) * 0.5, middle, deck, top - bed, length, lining, true)
    block(lane, top - 0.029, middle, deck - 0.012, 0.07, length - 0.003, stone)
    if (p.grate > 0)
      block(x + side * (p.coping + p.grate * 0.5 + 0.025), top, middle, p.grate, 0.03, length, grille)
  }
  block(axis, (top + bed) * 0.5, end + apron * 0.5, extent * 2, top - bed, apron, lining, true)
  block(axis, top - 0.026, end + apron * 0.5, extent * 2 - 0.013, 0.067, apron - 0.003, stone)
  poolRim(tri, p, bottom)
  if (s.resortSteps) stair(tri, p, s.depth, Math.round(s.resortSteps))
  if (s.resortRail) railings(tri, p, s.resortRail, preview)
  if (p.seats) terrace(tri, p, preview)
  for (const side of [-1, 1]) {
    for (const d of resortLadders(s, p, side).places) {
      const floor = bottom + (rise * (d + 0.37)) / length + 0.036
      swimLadder(tri, side, head + d, half, edge, preview, floor, true)
    }
  }
  return p
}
