import { galleryPost, gatePier } from '@waterfallsim/studio/graphics/court-plan'
import { poolAxis as axis } from '@waterfallsim/studio/scene/resort'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import {
  box,
  face,
  globe,
  rod,
  tau,
  turn,
  type Point,
  type Surface,
  type Triangle,
} from '@waterfallsim/studio/graphics/waterfront-parts'

const edges = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
] as const

// Stone uses the terrace finishes. Only the two alloys and their glass
// inserts need their own shading, all in the same static draw.
const foot = 0,
  masonry = 4,
  carving = 5,
  bone = 6,
  jade = 12,
  slate = 25
const bronze = 26,
  turquoise = 27,
  gold = 126,
  amber = 127
const sides = [-1, 1]

function place(draw: Surface, [x, y, z]: Point, yaw = 0, size = 1): Surface {
  const c = Math.cos(yaw) * size,
    s = Math.sin(yaw) * size
  const point = ([u, v, w]: Point): Point => [x + c * u + s * w, y + size * v, z + c * w - s * u]
  return (a, b, c, m) => draw(point(a), point(b), point(c), m)
}

// The raster reads just the tops of grounded blocks. Do not put a
// collision plane over the water between piers or beneath an arch.
function footing(draw: Surface, w: number, d: number, low: number, high: number, m: number) {
  box(draw, [0, (high + low) / 2, 0], w, (high - low) / 2, d, m)
  const y = high - 0.004
  face(draw, [-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d], foot)
}

function ring(draw: Surface, center: Point, r: number, w: number, d: number, m: number, n: number) {
  turn(
    draw,
    center,
    [
      [-d, r - w, m],
      [-d, r, m],
      [d, r, m],
      [d, r - w, m],
      [-d, r - w, m],
    ],
    n,
    Math.PI / 2,
  )
}

// Closed wedge of a barrel vault. Varying the arris and the depth of
// each stone gives a readable silhouette over the open sky.
function voussoir(
  draw: Surface,
  lo: number,
  hi: number,
  inner: number,
  outer: number,
  z: number,
  d: number,
  m: number,
) {
  const pt = (a: number, r: number, depth: number): Point => [Math.sin(a) * r, Math.cos(a) * r, z + depth]
  const rim = (t: number) => [pt(lo, inner, t), pt(hi, inner, t), pt(hi, outer, t), pt(lo, outer, t)] as const
  const a = rim(d),
    b = rim(-d)
  face(draw, a[0], a[1], a[2], a[3], m)
  face(draw, b[3], b[2], b[1], b[0], m)
  for (const [i, j] of edges) face(draw, a[j], a[i], b[i], b[j], m)
}

// Inset cabochon in a stepped bezel. The facets and narrow ribs give
// a highlight even with the luminous material dimmed all the way down.
function jewel(draw: Surface, center: Point, r: number, glass: number, preview: boolean) {
  const stone = place(draw, center, 0, r)
  const n = preview ? 8 : 16
  turn(
    stone,
    [0, 0, 0],
    [
      [-0.31, 0.93, bronze],
      [0.04, 1, gold],
      [0.17, 0.91, bronze],
      [0.17, 0.75, gold],
      [0.21, 0.68, glass],
      [0.39, 0.47, glass],
      [0.45, 0, glass],
    ],
    n,
    Math.PI / 2,
  )
  if (!preview)
    for (let i = 0; i < 4; i++) {
      const a = (i * tau) / 4
      box(stone, [0.76 * Math.sin(a), 0.76 * Math.cos(a), 0.185], 0.062, 0.145, 0.062, gold, a)
    }
}

function lamp(draw: Surface, p: Point, scale: number, preview: boolean) {
  const lens = place(draw, p, 0, scale)
  turn(
    lens,
    [0, 0, 0],
    [
      [0, 0.34, slate],
      [0.12, 0.33, gold],
      [0.18, 0.23, amber],
      [0.52, 0.185, bronze],
      [0.54, 0.26, gold],
      [0.71, 0.11, bronze],
      [0.91, 0, bronze],
    ],
    preview ? 6 : 10,
  )
  if (preview) return
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    box(lens, [0.206 * Math.sin(a), 0.35, 0.206 * Math.cos(a)], 0.018, 0.187, 0.022, bronze, 0, a)
  }
  turn(
    lens,
    [0, 0.27, 0],
    [
      [0, 0.223, gold],
      [0.032, 0.22, gold],
    ],
    10,
  )
}

function gate(draw: Surface, low: number, height: number, preview: boolean) {
  const spring = height * 4.37
  for (const sign of sides) {
    const pier = place(draw, [sign * gatePier.offset, 0, 0])
    footing(pier, gatePier.width, gatePier.depth, low, 0.36, slate)
    footing(pier, 1.19, 1.17, 0.36, 0.66, carving)
    footing(pier, 0.96, 0.89, 0.66, 0.66 + spring, masonry)
    const crown = place(pier, [0, 0.66 + spring, 0])
    for (const s of sides) {
      box(pier, [s * 0.805, 0.66 + spring / 2, 0.937], 0.09, spring / 2, 0.117, jade)
      box(pier, [s * 0.805, 0.66 + spring / 2, 1.06], 0.022, spring / 2, 0.014, gold)
      box(crown, [0, -0.12, s * 0.957], 1.09, 0.137, 0.097, bronze)
    }
    box(crown, [0, 0, 0], 1.17, 0.084, 1.19, carving)
    box(crown, [0, 0.128, 0], 1.04, 0.047, 1.13, gold)
    // Twin open clerestories, one cut back by a lost stone course.
    const tower = place(crown, [sign * 0.765, 0.17, 0])
    const h = sign < 0 ? 2.85 : 1.73
    box(tower, [0, 0.18, 0], 0.71, 0.18, 0.82, slate)
    for (const s of sides) {
      box(tower, [s * 0.405, 0.33 + h / 2, 0], 0.165, h / 2, 0.66, masonry)
      box(tower, [s * 0.405, 0.33 + h / 2, 0.68], 0.084, h / 2, 0.056, jade)
      if (!preview) box(tower, [s * 0.405, 0.33 + h / 2, 0.743], 0.018, h / 2, 0.012, gold)
    }
    box(tower, [0, h + 0.44, 0], 0.74, 0.125, 0.89, carving)
    box(tower, [0, h + 0.65, 0], 0.58, 0.092, 0.68, bronze)
    lamp(tower, [0, h + 0.72, 0], 0.98, preview)
    if (!preview)
      for (let i = 0; i < 9; i++) {
        const tile = i % 4 === 1 ? turquoise : gold
        box(crown, [(i - 4) * 0.215, -0.12, 1.062], 0.051, 0.051, 0.023, tile, Math.PI / 4)
      }
  }

  const arch = place(draw, [0, 0.826 + spring, 0])
  const delta = Math.PI / 35
  for (let i = -17; i <= 17; i++) {
    const phi = i * delta
    const low = phi - delta * 0.5,
      high = phi + delta * 0.5
    const z = 0.83 + (i % 4 === 0 ? 0.068 : 0.007 * Math.sin(3 * i))
    const key = i % 4 === 0
    voussoir(
      arch,
      low,
      high,
      3.49,
      key ? 4.52 : 4.28 + 0.049 * Math.sin(7 * i),
      0,
      z,
      key ? carving : masonry,
    )
    voussoir(arch, low, high, 3.54, 3.82, z, 0.05, jade)
    if (!preview) {
      voussoir(arch, low, high, 3.79, 3.86, z + 0.065, 0.034, gold)
      voussoir(arch, low + 0.006, high - 0.006, 3.62, 3.69, z + 0.057, 0.023, key ? turquoise : bronze)
      if (key)
        box(
          arch,
          [4.085 * Math.sin(phi), 4.085 * Math.cos(phi), z + 0.03],
          0.123,
          0.123,
          0.054,
          gold,
          phi + Math.PI / 4,
        )
    }
  }
  ring(arch, [0, 4.18, 0.978], 0.65, 0.21, 0.164, bronze, preview ? 14 : 32)
  jewel(arch, [0, 4.18, 1.134], 0.537, amber, preview)
  if (!preview)
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16
      box(
        arch,
        [0.68 * Math.sin(a), 4.18 + 0.68 * Math.cos(a), 1.097],
        0.042,
        i % 2 ? 0.102 : 0.19,
        0.047,
        gold,
        a,
      )
    }
}

function galleries(draw: Surface, low: number, bays: number, preview: boolean) {
  for (const sign of sides) {
    const row = place(draw, [axis + sign * galleryPost.offset, 0, galleryPost.z])
    const { span } = galleryPost
    const ruinedEnd = sign > 0 || bays > 2
    for (let i = 0; i <= bays; i++) {
      const post = place(row, [0, 0, i * span])
      const broken = i === bays && ruinedEnd
      const h = broken ? 1.14 + 0.28 * sign : 3.97 + 0.44 * sign
      footing(post, galleryPost.width, galleryPost.depth, low, 0.26, slate)
      footing(post, 0.57, 0.57, 0.26, 0.54, carving)
      footing(post, 0.374, 0.38, 0.54, h, masonry)
      if (broken) {
        box(post, [0.04, h, 0.026], 0.335, 0.108, 0.351, carving, -0.19)
        continue
      }
      box(post, [0, h - 0.21, 0], 0.452, 0.086, 0.45, bronze)
      box(post, [0, h - 0.034, 0], 0.527, 0.11, 0.534, carving)
      if (i === bays || (i === bays - 1 && ruinedEnd)) {
        lamp(post, [0, h + 0.07, 0], 0.84, preview)
        continue
      }
      box(post, [0, h + 0.238, span / 2], 0.483, 0.171, span / 2, masonry)
      box(post, [0, h + 0.476, span / 2], 0.555, 0.071, span / 2, slate)
      box(post, [-0.49 * sign, h + 0.224, span / 2], 0.051, 0.075, span / 2, jade)
      if (!preview) {
        for (const s of sides)
          box(post, [-0.38 * sign, h / 2 + 0.21, 0.261 * s], 0.048, (h - 0.71) / 2, 0.059, carving)
        for (let j = 0; j < 6; j++)
          box(
            post,
            [-0.546 * sign, h + 0.224, ((j + 0.5) * span) / 6],
            0.016,
            0.051,
            0.051,
            j % 3 ? gold : amber,
          )
      }
    }
  }
}

// Each ibis faces inward. Tapered overlapping feathers flank a pale
// rising neck, with a dark, recurved bill and a cut glass eye.
function ibis(draw: Surface, low: number, side: number, size: number, preview: boolean) {
  const base = place(draw, [axis + side * 4.28, 0, 1.31], -0.67 * side)
  footing(base, 0.88, 0.93, low, 0.45, slate)
  footing(base, 0.73, 0.8, 0.45, 1.21, masonry)
  footing(base, 0.84, 0.89, 1.21, 1.36, bronze)
  footing(base, 0.78, 0.83, 1.36, 1.57, carving)
  const bird = place(base, [0, 1.57, 0], 0, size)
  const round = (p: Point, [w, h, d]: Point, m: number, lean = 0) => {
    const local = place(bird, p)
    const scale = ([x, y, z]: Point): Point => [x * w, y * h, z * d + y * lean]
    globe((a, b, c, m) => local(scale(a), scale(b), scale(c), m), [0, 0, 0], 1, m, preview ? 6 : 10)
  }
  round([0, 0.25, -0.12], [0.46, 0.286, 0.66], slate)
  round([0, 0.923, -0.135], [0.525, 0.744, 0.811], carving, 0.35)
  round([0, 1.77, 0.335], [0.215, 0.858, 0.254], bone, 0.132)
  round([0, 2.504, 0.515], [0.316, 0.289, 0.39], jade, 0.054)
  turn(
    bird,
    [0, 2.693, 0.538],
    [
      [0, 0.258, bronze],
      [0.079, 0.284, gold],
      [0.124, 0.176, bronze],
      [0.39, 0, bronze],
    ],
    8,
  )
  for (const s of sides) {
    round([s * 0.27, 2.551, 0.672], [0.061, 0.1, 0.103], gold)
    round([s * 0.301, 2.552, 0.696], [0.042, 0.064, 0.061], turquoise)
    round([s * 0.445, 0.848, -0.237], [0.181, 0.506, 0.769], jade, 0.467)
    if (!preview)
      for (let i = 0; i < 7; i++) {
        const x = s * (0.61 - 0.009 * (i - 3) ** 2),
          y = 0.762 + 0.077 * i
        rod(
          bird,
          [x, y + 0.183, 0.256 - 0.033 * i],
          [x * 0.897, y - 0.39, -0.587 - 0.051 * i],
          0.041,
          i % 3 === 0 ? gold : bronze,
        )
      }
  }
  turn(
    bird,
    [0, 2.12, 0.381],
    [
      [-0.134, 0.236, gold],
      [-0.11, 0.246, bronze],
      [0.048, 0.227, gold],
      [0.073, 0.224, gold],
    ],
    10,
  )
  // Join tapered bill rings along a quadratic arc, ending in a point.
  const n = preview ? 4 : 9
  const pt = (i: number, j: number): Point => {
    const t = i / n,
      r = 0.128 * (1 - t),
      a = (j * tau) / 8
    return [r * Math.sin(a), 2.484 - 0.723 * t * t + r * Math.cos(a), 0.798 + 1.12 * t - 0.283 * t * t]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 8; j++) {
      const m = i === 0 || i === n - 1 ? gold : bronze
      bird(pt(i, j), pt(i + 1, j), pt(i, j + 1), m)
      if (i < n - 1) bird(pt(i, j + 1), pt(i + 1, j), pt(i + 1, j + 1), m)
    }
}

// Continuous fan of treads. Shared edges come from the same bearing at
// adjacent radii so the raster never encounters a crack in the stairs.
function stair(draw: Surface, low: number, steps: number, preview: boolean) {
  // A fixed sill reaches the rotated west plinth at the top of the flight.
  const landing = place(draw, [-4.935, 0, 2.454])
  footing(landing, 0.98, 0.56, low, 1.523, masonry)
  footing(landing, 1.025, 0.56, 1.523, 1.662, carving)
  for (const sign of sides) {
    box(landing, [sign * 0.887, 1.664, 0], 0.038, 0.006, 0.56, gold)
    box(landing, [sign * 0.755, 1.664, 0], 0.018, 0.006, 0.56, bronze)
  }
  const center = place(draw, [1.13, 0, 3.014])
  const point = (i: number, r: number, y: number): Point => [
    -r * Math.cos(i * 0.059),
    y,
    r * Math.sin(i * 0.059),
  ]
  const tread = (i: number, r: number, y: number, h: number, w: number, m: number) => {
    const top = (y: number) =>
      [point(i, r, y), point(i + 1, r, y), point(i + 1, r + w, y), point(i, r + w, y)] as const
    const a = top(y),
      b = top(h)
    face(center, a[3], a[2], a[1], a[0], m)
    for (const [j, k] of edges) face(center, a[j], a[k], b[k], b[j], m)
    if (h === low) {
      const c = top(y - 0.004)
      face(center, c[3], c[2], c[1], c[0], foot)
    }
  }
  for (let i = 0; i < steps; i++) {
    const y = 1.662 - 0.152 * i
    const w = i < 3 ? 2.05 : 1.75 + 0.074 * Math.cos(6 * i)
    tread(i, 5.04, y, low, w, i % 4 ? carving : slate)
    if (!preview && i % 4 === 0) {
      // Each fourth riser repeats the diamond carved into the gate.
      const a = (i + 0.5) * 0.059
      const r = 5.04 + 0.5 * w
      box(center, point(i + 0.5, r, y + 0.003), 0.107, 0.006, 0.107, gold, 0, Math.PI / 4 + a)
      box(center, point(i + 0.5, r, y + 0.012), 0.071, 0.005, 0.071, jade, 0, Math.PI / 4 + a)
    }
    if (!preview || i % 4 === 0)
      for (const r of [5.14, 4.864 + w]) {
        tread(i, r, y + 0.009, y - 0.025, 0.076, i % 4 ? bronze : turquoise)
      }
  }
}

function gauge(draw: Surface, low: number, side: number, preview: boolean) {
  const post = place(draw, [axis + 1.92 * side, 0, 4.86], -0.29 * side)
  footing(post, 0.425, 0.41, low, -0.37, slate)
  footing(post, 0.268, 0.211, -0.37, 1.645, carving)
  footing(post, 0.31, 0.256, 1.645, 1.753, bronze)
  box(post, [0, 0.691, 0.213], 0.198, 0.903, 0.031, bronze)
  for (const sign of sides) box(post, [0.19 * sign, 0.691, 0.249], 0.013, 0.91, 0.016, gold)
  // Marks stay at fixed world heights even as tide and waves rise.
  for (let i = 0; i <= 14; i++) {
    const major = i % 5 === 0,
      w = major ? 0.158 : 0.082
    box(post, [w - 0.158, i / 10, 0.248], w, major ? 0.021 : 0.012, 0.014, major ? turquoise : amber)
    if (!preview && i > 0 && i % 5 === 0)
      box(post, [0, i / 10, 0.282], 0.044, 0.044, 0.022, gold, Math.PI / 4)
  }
  lamp(post, [0, 1.752, 0], 0.768, preview)
}

function dial(draw: Surface, low: number, size: number, preview: boolean) {
  const base = place(draw, [3.026, 0, 3.923], -0.481)
  footing(base, 1.05, 0.7, low, 0.28, slate)
  footing(base, 0.886, 0.614, 0.28, 0.503, carving)
  footing(base, 0.566, 0.402, 0.503, 0.805, bronze)
  const wheel = place(base, [0, 0.804 + 1.37 * size, 0], 0, size)
  const origin: Point = [0, 0, 0]
  const pt = (a: number, r: number, z: number): Point => [Math.sin(a) * r, Math.cos(a) * r, z]
  const n = preview ? 28 : 64
  ring(wheel, origin, 1.51, 0.224, 0.118, bronze, n)
  ring(wheel, [0, 0, 0.125], 1.524, 0.048, 0.033, gold, n)
  ring(wheel, [0, 0, 0.131], 1.31, 0.039, 0.022, turquoise, n)
  ring(wheel, origin, 0.972, 0.063, 0.062, gold, n)
  ring(wheel, origin, 0.377, 0.076, 0.073, bronze, n / 2)
  if (!preview) ring(wheel, [0, 0, 0.077], 0.914, 0.026, 0.019, bronze, n)
  for (let i = 0; i < 48; i++) {
    const major = i % 6 === 0,
      a = (i * tau) / 48
    if (major || !preview)
      box(
        wheel,
        pt(a, 1.395, 0.138),
        major ? 0.041 : 0.017,
        major ? 0.092 : 0.043,
        0.028,
        major ? amber : gold,
        a,
      )
    if (!major) continue
    // Open compass rose. Each point has a raised central arris.
    const tip = pt(a, i % 12 === 0 ? 1.346 : 0.968, 0.02)
    const root = pt(a, 0.28, 0.137)
    const left = pt(a - 0.371, 0.315, 0.019),
      right = pt(a + 0.371, 0.315, 0.019)
    wheel(left, root, tip, gold)
    wheel(root, right, tip, bronze)
    wheel(right, left, tip, slate)
    if (i % 12 === 0) jewel(wheel, pt(a, 0.956, 0.107), 0.127, amber, preview)
    if (!preview) {
      const mid = a + tau / 16
      const pos = pt(mid, 1.122, 0.031)
      ring(wheel, pos, 0.168, 0.034, 0.045, bronze, 12)
      box(wheel, pt(mid, 1.122, 0.116), 0.115, 0.115, 0.029, gold, mid + Math.PI / 4)
      box(wheel, pt(mid, 1.122, 0.154), 0.07, 0.07, 0.019, jade, mid + Math.PI / 4)
      box(wheel, pt(mid, 1.122, 0.182), 0.034, 0.034, 0.016, amber, mid + Math.PI / 4)
    }
  }
  jewel(wheel, [0, 0, 0.193], 0.374, turquoise, preview)
  for (const s of sides) {
    rod(wheel, [s * 0.264, -1.433, 0], [s * 0.943, -1.071, 0], 0.071, bronze)
    if (!preview) globe(wheel, [s * 1.492, 0, 0], 0.134, gold, 8)
  }
}

export function floodedCity(s: Settings, tri: Triangle, preview: boolean) {
  if (!(s.relicGate || s.relicBays || s.relicIbis || s.relicSteps || s.relicGauge || s.relicDial)) return 0
  const draw: Surface = (a, b, c, m) => {
    if (m === foot) tri(a, b, c, 4, 0.72)
    else tri(a, b, c, 6 + (m % 100) / 256, m === bronze || m === turquoise ? 0.38 : 1)
  }
  const low = -s.depth - 0.23
  if (s.relicGate) gate(place(draw, [axis, 0, gatePier.z]), low, s.relicGate, preview)
  if (s.relicBays) galleries(draw, low, s.relicBays, preview)
  if (s.relicIbis) for (const side of sides) ibis(draw, low, side, s.relicIbis, preview)
  // Keep the protected trailing vertex count so creepers may colonise
  // masonry without hiding the scales or growing across the treads.
  let vertices = 0
  const bare: Surface = (a, b, c, m) => {
    vertices += 3
    draw(a, b, c, m)
  }
  if (s.relicSteps) stair(bare, low, s.relicSteps, preview)
  if (s.relicGauge) gauge(bare, low, 1, preview)
  if (s.relicGauge > 1) gauge(bare, low, -1, preview)
  if (s.relicDial) dial(bare, low, s.relicDial, preview)
  return vertices
}
