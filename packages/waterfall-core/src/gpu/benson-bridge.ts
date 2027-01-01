/**
 * Benson Bridge, the footbridge of pale concrete over the V of the Basalt
 * gorge: a flat arch, a row of small arches on either side of it, the deck and
 * a rail of slender balusters between four pillars. Its place and its sizes are
 * those of gorgeBridgePlace(), and benson-bridge.wgsl holds how it looks.
 *
 * The mesh has everything but the rail. A baluster is two or three pixels wide,
 * so the rail is drawn by a pass of its own that lets the falls through between
 * the balusters. The mesh carries it only for the sun, whose shadow needs it.
 */
import { dice } from '@waterfallsim/studio/graphics/christmas/shape'
import { crossing, gorgeLand, seatAt } from '@waterfallsim/studio/scene/basalt-gorge'
import { bridgeFoot, gorgeBridgePlace } from '@waterfallsim/studio/scene/gorge-places'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Finish } from '@waterfallsim/studio/graphics/architecture'

type Point = [x: number, y: number, z: number]
type Triangle = (
  a: Point,
  b: Point,
  c: Point,
  material: Finish,
  shade: Finish,
  normal?: Point,
  nb?: Point,
  nc?: Point,
) => void
type Span = readonly [from: number, to: number]

/** The materials of the bridge, and of the rail that only the sun sees. */
export const concrete = 6.3125,
  masonry = 6.328125,
  railShade = 6 + 26 / 256

/** HAER OR-36-I, p. 11 specifies a 42 in rail with 5 in round balusters.
 * Bay spacing, the plinths, and the caps are fitted to photos I-2 and I-3.
 * x runs along the deck, y over it and z from its middle toward the pool. */
export const bridgeParts = {
  slab: 0.016,
  /** The paths continue beyond the pillars to meet the uneven ground. */
  ends: crossing.ends,
  /** How thick the arch is in its middle and where the opening ends. */
  ring: [0.019, 0.03],
  /** The small arches: posts this far apart, the first beside the crown. */
  posts: { first: 0.194, apart: 0.088, wide: 0.012, count: 4, wall: 0.016 },
  rail: { height: 3.5 * bridgeFoot, middle: 0.068, half: (5 * bridgeFoot) / 24, cap: 0.009 },
  pillars: { at: [-0.568, -0.194, 0.194, 0.568], half: 0.012, over: 0.014 },
  /** Middle and right bay. The left mirrors the right. */
  bays: [
    [-0.182, 0.182, 16],
    [0.206, 0.556, 15],
  ],
  /** Top of a square plinth, the two round collars, and the centre of the little arch. */
  open: { plinth: 0.0038, lower: 0.0055, upper: 0.0545, to: 0.0655 },
} as const
/** Per rail, the balusters plus two pitches, a fascia and the underside of
 * the beveled cap. None where a city or a machine has taken the gorge away. */
export const railVertices = (s: Settings) => (gorgeLand(s) && s.bridgeModel !== 'None' ? 2 * 5 * 6 : 0)

/** How bright a face below the deck still is. Under it the sky is out of sight. */
const under = (y: number) => 0.58 + 0.42 * Math.min(1, Math.max(0, -y - bridgeParts.slab) / 0.035)

export function bensonBridge(s: Settings, tri: Triangle, light = false) {
  if (!railVertices(s)) return
  const { middle, depth, length, crown, spring, open, half } = gorgeBridgePlace(s)
  const { slab, ends, ring, posts: standard, rail, pillars, bays, open: slit } = bridgeParts
  // Preserve both abutments as the number of openings changes.
  const count = Math.round(s.bridgeBays)
  const posts = { ...standard, count, apart: (standard.apart * standard.count) / count }
  const at = (x: number, y: number, z: number): Point => [middle.x + x, middle.y + y, middle.z + z]
  function quad(
    a: Point,
    b: Point,
    c: Point,
    d: Point,
    normal: Point,
    shade: number | readonly [number, number, number, number],
    material = concrete,
  ) {
    const [i, j, k, l] = typeof shade === 'number' ? [shade, shade, shade, shade] : shade
    tri(a, b, c, material, [i, j, k], normal)
    tri(a, c, d, material, [i, k, l], normal)
  }
  /** An upright face across the view, seen from the side that z points to. */
  function panel([l, r]: Span, [bl, br]: Span, [tl, tr]: Span, z: number, way: number, dim = 1) {
    quad(
      at(l, bl, z),
      at(r, br, z),
      at(r, tr, z),
      at(l, tl, z),
      [0, 0, way],
      [dim * under(bl), dim * under(br), dim * under(tr), dim * under(tl)],
    )
  }
  function box([x0, x1]: Span, [y0, y1]: Span, [z0, z1]: Span, shade = 1, material = concrete) {
    for (const [z, way] of [
      [z1, 1],
      [z0, -1],
    ] as const)
      quad(at(x0, y0, z), at(x1, y0, z), at(x1, y1, z), at(x0, y1, z), [0, 0, way], shade, material)
    for (const [x, way] of [
      [x1, 1],
      [x0, -1],
    ] as const)
      quad(at(x, y0, z0), at(x, y0, z1), at(x, y1, z1), at(x, y1, z0), [way, 0, 0], shade, material)
    quad(at(x0, y1, z0), at(x1, y1, z0), at(x1, y1, z1), at(x0, y1, z1), [0, 1, 0], shade, material)
    quad(at(x0, y0, z0), at(x1, y0, z0), at(x1, y0, z1), at(x0, y0, z1), [0, -1, 0], 0.5 * shade, material)
  }

  // A broken stone face over a continuous backing. Each block has its own
  // pitch and split edges. The small mesh keeps the backing and the coping.
  function courses([lo, hi]: Span, bottom: number, top: number, z: number, way: number, rows: number) {
    if (light) return
    const rand = dice(0.5 + 0.3 * lo + 0.11 * way + 0.17 * z),
      height = (top - bottom) / rows
    // Adjacent rows use the same uneven bed line at their common joint.
    const bedAt = (x: number, row: number) => {
      const split =
        row === 0 || row === rows ? 0 : 0.12 * Math.sin(122 * x + 4 * row) + 0.073 * Math.sin(237 * x + row)
      return bottom + (row + split) * height
    }
    for (let row = 0; row < rows; row++) {
      const seam = 0.00028
      let x = lo
      while (x < hi) {
        let next = x + height * (1.5 + 1.45 * rand()) * (row % 2 && x === lo ? 0.58 : 1)
        if (hi - next < 0.88 * height) next = hi
        const a = x + seam,
          b = next - seam
        const lip = (0.075 + 0.12 * rand()) * height
        const point = (x: number, y: number, bevel: number) =>
          at(x, y, z + way * (bevel ? lip * (0.78 + 0.34 * rand()) : -0.0003))
        const rim = (bevel: number) => {
          const cut = () => bevel * (0.035 + 0.16 * rand()) * height
          return [
            point(a + cut(), bedAt(a, row) + seam + cut(), bevel),
            point(b - cut(), bedAt(b, row) + seam + cut(), bevel),
            point(b - cut(), bedAt(b, row + 1) - seam - cut(), bevel),
            point(a + cut(), bedAt(a, row + 1) - seam - cut(), bevel),
          ] as const
        }
        const inside = rim(0),
          face = rim(1),
          tone = 0.64 + 0.36 * rand()
        quad(...face, [0, 0, way], tone, masonry)
        const normals: Point[] = [
          [0, -0.8, way * 0.6],
          [0.8, 0, way * 0.6],
          [0, 0.8, way * 0.6],
          [-0.8, 0, way * 0.6],
        ]
        for (const [i, n] of normals.entries()) {
          const k = (i + 1) % 4
          quad(inside[i]!, inside[k]!, face[k]!, face[i]!, n, [0.49, 0.49, tone, tone], masonry)
        }
        x = next
      }
    }
  }

  // ---- The arch
  const top = crown - middle.y,
    rise = crown - spring
  const inner = (x: number) => top - rise * (x / open) ** 2,
    lean = (x: number) => (-2 * rise * x) / open ** 2
  const outer = (x: number) =>
    inner(x) +
    (s.bridgeRing / 100) *
      (ring[0] + (ring[1] - ring[0]) * Math.min(1.3, (x / open) ** 2)) *
      Math.hypot(1, lean(x))
  // A short return beyond each anchor hides the join with the jagged rock.
  const face = depth / 2 - 0.008,
    foot = half + 0.068,
    steps = light ? 20 : 64
  const station = (i: number) => (i < 0 ? -foot : i > steps ? foot : half * ((2 * i) / steps - 1))
  for (let i = -1; i <= steps; i++) {
    const a = station(i),
      b = station(i + 1)
    for (const way of [1, -1]) panel([a, b], [inner(a), inner(b)], [outer(a), outer(b)], way * face, way)
    const facing = (x: number, way: number): Point => {
      const n = Math.hypot(1, lean(x))
      return [(-way * lean(x)) / n, way / n, 0]
    }
    // The belly of the arch is dark in the middle, and its back lies in the shade of the deck.
    for (const [y, way, dim] of [
      [inner, -1, 0.62],
      [outer, 1, 0.45],
    ] as const) {
      const na = facing(a, way),
        nb = facing(b, way),
        [p, q, r, t] = [at(a, y(a), -face), at(b, y(b), -face), at(b, y(b), face), at(a, y(a), face)]
      tri(p, q, r, concrete, dim, na, nb, nb)
      tri(p, r, t, concrete, dim, na, nb, na)
    }
  }

  // ---- The walls of small arches on both faces
  const under0 = -slab,
    round = (posts.apart - posts.wide) / 2,
    ceiling = under0 - 0.009,
    bends = light ? 8 : 14
  const archHeight = 0.74 * round
  const wall = face - 0.003,
    back = wall - posts.wall
  /** From x to x, the lower and upper edge of solid wall, with the underside where it is an opening. */
  const strip = (l: number, r: number, low: (x: number) => number) => {
    for (const way of [1, -1])
      for (const [z, out, dim] of [
        [wall, 1, 1],
        [back, -1, 0.5],
      ] as const)
        panel([l, r], [low(l), low(r)], [under0, under0], way * z, way * out, dim)
  }
  for (let i = -8; i < 8; i++) strip((i / 8) * posts.first, ((i + 1) / 8) * posts.first, outer)
  for (const side of [-1, 1])
    for (let i = 0; i <= posts.count; i++) {
      const from = posts.first + i * posts.apart,
        centre = from + posts.wide + round
      strip(side * from, side * (from + posts.wide), outer)
      // The sides of a post, down to the back of the arch.
      for (const [x, way] of [
        [from, -side],
        [from + posts.wide, side],
      ] as const)
        for (const z of [1, -1]) {
          const low = outer(x),
            high = ceiling - archHeight
          if (high > low)
            quad(
              at(side * x, low, z * back),
              at(side * x, low, z * wall),
              at(side * x, high, z * wall),
              at(side * x, high, z * back),
              [way, 0, 0],
              0.7,
            )
        }
      if (i === posts.count) break
      const arch = (x: number) =>
        Math.max(
          outer(x),
          ceiling - archHeight * (1 - Math.sqrt(Math.max(0, 1 - ((x - centre) / round) ** 2))),
        )
      for (let j = 0; j < bends; j++) {
        const [l, r] = [j, j + 1].map(k => centre - round * Math.cos((Math.PI * k) / bends)) as [
          number,
          number,
        ]
        strip(side * l, side * r, x => arch(Math.abs(x)))
        if (arch(l) === outer(l) && arch(r) === outer(r)) continue
        const dx = r - l,
          dy = arch(r) - arch(l),
          n = Math.hypot(dx, dy)
        const normal: Point = [(side * dy) / n, -dx / n, 0]
        for (const z of [1, -1])
          quad(
            at(side * l, arch(l), z * back),
            at(side * r, arch(r), z * back),
            at(side * r, arch(r), z * wall),
            at(side * l, arch(l), z * wall),
            normal,
            0.6,
          )
      }
    }
  // Embed a wider bearing beneath each spring. Its top overlaps the arch
  // slightly, even at the shallowest rise. The heel steps up to the last pier.
  const abutment = posts.first + posts.count * posts.apart + posts.wide
  const seat = seatAt(s),
    bed = inner(seat) + 0.012
  for (const side of [-1, 1]) {
    const span = (from: number, to: number): Span => (side < 0 ? [-to, -from] : [from, to])
    const heel = span(abutment, Math.abs(side < 0 ? ends[0] : ends[1]))
    box(heel, [-0.42, -slab], [-wall, wall], 0.64, masonry)
    const base = span(seat, abutment + 0.08)
    box(base, [-0.42, bed - 0.009], [-0.085, 0.085], 0.65, masonry)
    box(span(seat - 0.003, abutment + 0.08), [bed - 0.009, bed], [-0.091, 0.091], 0.78)
    for (const way of [-1, 1]) {
      courses(base, bed - 0.115, bed - 0.009, 0.085 * way, way, 3)
      courses(span(abutment, 0.72), -0.152, -slab, wall * way, way, 4)
    }
  }

  // ---- The deck and its pillars
  const edge = depth / 2,
    [left, right] = ends
  for (const way of [1, -1])
    quad(
      at(left, -slab, way * edge),
      at(right, -slab, way * edge),
      at(right, 0, way * edge),
      at(left, 0, way * edge),
      [0, 0, way],
      1,
    )
  quad(at(left, 0, -edge), at(right, 0, -edge), at(right, 0, edge), at(left, 0, edge), [0, 1, 0], 0.8)
  quad(
    at(left, -slab, -edge),
    at(right, -slab, -edge),
    at(right, -slab, edge),
    at(left, -slab, edge),
    [0, -1, 0],
    0.42,
  )
  for (const x of ends)
    quad(at(x, -slab, -edge), at(x, -slab, edge), at(x, 0, edge), at(x, 0, -edge), [Math.sign(x), 0, 0], 0.9)
  // A short outlet under the middle of the downstream lip is visible in
  // both HAER I-1 (1994) and the Forest Service elevation of May 2015.
  if (!light) {
    const z = face + 0.003,
      radius = 0.0022,
      low = -0.037
    const point = (angle: number, y: number) => at(radius * Math.cos(angle), y, z + radius * Math.sin(angle))
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        b = ((i + 1) * Math.PI) / 5,
        angle = (a + b) / 2
      quad(
        point(a, low),
        point(a, -slab),
        point(b, -slab),
        point(b, low),
        [Math.cos(angle), 0, Math.sin(angle)],
        0.76,
      )
      tri(at(0, low, z), point(a, low), point(b, low), concrete, 0.13, [0, -1, 0])
    }
  }
  for (const x of pillars.at)
    for (const way of [1, -1]) {
      const z = way * rail.middle,
        width = pillars.half,
        high = rail.height + pillars.over
      box([x - width, x + width], [-slab, high - 0.009], [z - width - 0.001, z + width + 0.001])
      // Shallow pyramids catch a thin strip of sky, even seen from the path.
      const cap = width + 0.003,
        slope = 0.004,
        lip = high - slope
      box([x - cap, x + cap], [high - 0.009, lip], [z - cap, z + cap])
      const tip = at(x, high, z),
        n = Math.hypot(cap, slope)
      for (const d of [-1, 1]) {
        tri(at(x - d * cap, lip, z + d * cap), at(x + d * cap, lip, z + d * cap), tip, concrete, 1, [
          0,
          cap / n,
          (d * slope) / n,
        ])
        tri(at(x + d * cap, lip, z + d * cap), at(x + d * cap, lip, z - d * cap), tip, concrete, 1, [
          (d * slope) / n,
          cap / n,
          0,
        ])
      }
    }
  // Low retaining walls take over from the three bays of open rail.
  for (const x of ends)
    for (const way of [-1, 1]) {
      const span: Span = x < 0 ? [x, -length / 2] : [length / 2, x]
      const z = way * rail.middle
      box(span, [-slab, 0.046], [z - 0.013, z + 0.013], 0.54, masonry)
      for (const out of [-1, 1]) courses(span, -slab, 0.046, z + 0.013 * out, out, 3)
      box(span, [0.046, 0.051], [z - 0.017, z + 0.017])
    }

  // ---- The rail as the sun sees it, a little inside of what is drawn
  const thin = rail.half - 0.0005
  for (const way of [1, -1]) {
    const z: Span = [way * rail.middle - thin, way * rail.middle + thin]
    box([pillars.at[0], pillars.at[3]], [slit.to + 0.001, rail.height - 0.002], z, 1, railShade)
    for (const [i, [from, to, count]] of bays.entries())
      for (const side of i ? [-1, 1] : [1])
        for (let k = 0; k <= count; k++) {
          const x = side * (from + ((to - from) * k) / count)
          box([x - thin, x + thin], [0, slit.to + 0.001], z, 1, railShade)
        }
  }
}
