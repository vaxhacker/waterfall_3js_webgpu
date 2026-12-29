import { helve, tailLength } from '@waterfallsim/studio/scene/forge'
import { box, rod, tau, turn, type Point, type Surface } from '@waterfallsim/studio/graphics/waterfront-parts'
import type { Site } from '@waterfallsim/studio/graphics/terraces'

// Cast iron, charcoal and timber have their own finishes in the stone
// pass. The cam, hammer and oak beam move with the wheel in forgeMotion().
const footing = 0,
  granite = 6 + 9 / 256,
  iron = 6 + 10 / 256,
  bronze = 6 + 11 / 256,
  oak = 6 + 13 / 256,
  coal = 6 + 14 / 256,
  firebox = 6 + 15 / 256,
  cam = 6 + 17 / 256,
  hammer = 6 + 18 / 256,
  oakBeam = 6 + 19 / 256,
  soot = 6 + 20 / 256,
  billet = 6 + 21 / 256,
  windowLight = 6 + 22 / 256,
  ironBath = 6 + 23 / 256,
  millstone = 6 + 25 / 256
const sides = [-1, 1] as const

// Wedge-shaped voussoirs carry the vault, each with a projecting front
// arris. Cut the centre stone deeper to lock the shoulders together.
function vault(
  { face }: Site,
  y: number,
  z: number,
  depth: number,
  inner: number,
  outer: number,
  count: number,
  trim: number,
) {
  const arc = (a: number, r: number, d: number): Point => [Math.sin(a) * r, y + Math.cos(a) * r, z + d]
  const angle = Math.PI / count
  for (let i = 0; i < count; i++) {
    const key = i * 2 === count - 1
    const a = i * angle - tau / 4,
      b = a + angle
    const low = inner * (key ? 0.94 : 1)
    const high = outer * (key ? 1.052 : 1)
    const out = depth + (key ? 0.138 : 0.034 * Math.sin(3 * i))
    const shade = 0.84 + 0.11 * Math.cos(i * 3.62)
    const front = [arc(a, low, out), arc(b, low, out), arc(b, high, out), arc(a, high, out)] as const
    const rear = [
      arc(a, low, -depth),
      arc(b, low, -depth),
      arc(b, high, -depth),
      arc(a, high, -depth),
    ] as const
    face(...front, millstone, shade)
    face(rear[3], rear[2], rear[1], rear[0], granite, shade)
    for (const [j, k] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ] as const)
      face(rear[j], rear[k], front[k], front[j], granite, shade * 0.76)
    const u = a + angle * 0.076,
      v = b - angle * 0.076
    const lo = low + 0.067,
      hi = high - 0.067,
      d = out + 0.054
    face(arc(u, lo, d), arc(v, lo, d), arc(v, hi, d), arc(u, hi, d), key ? bronze : trim, shade)
    face(arc(u, lo, out), arc(v, lo, out), arc(v, lo, d), arc(u, lo, d), iron)
    face(arc(u, hi, d), arc(v, hi, d), arc(v, hi, out), arc(u, hi, out), iron)
    face(arc(u, lo, out), arc(u, lo, d), arc(u, hi, d), arc(u, hi, out), iron)
    face(arc(v, lo, d), arc(v, lo, out), arc(v, hi, out), arc(v, hi, d), iron)
  }
}

// Alternating iron links have a clear centre and cast a single silhouette
// across the mist, even under the arch.
function chain({ face }: Site, x: number, top: number, z: number, n: number) {
  for (let i = 0; i < n; i++) {
    const y = top - 0.172 * (i + 0.5)
    const yaw = 0.52 + ((i % 2) * tau) / 4
    const at = (j: number, r: number): Point => {
      const a = (j * tau) / 8
      const w = (0.081 + r) * Math.sin(a)
      return [x + Math.cos(yaw) * w, y + (0.129 + r) * Math.cos(a), z + Math.sin(yaw) * w]
    }
    for (let j = 0; j < 8; j++) face(at(j, -0.024), at(j + 1, -0.024), at(j + 1, 0.024), at(j, 0.024), iron)
  }
  return top - 0.172 * n
}

function ore(draw: Surface, x: number, y: number, z: number, w: number, depth: number, hot: boolean) {
  // Split billets and black charcoal among small, glowing fractures.
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39996,
      k = Math.sqrt((i + 0.5) / 18)
    const u = x + w * Math.sin(a) * k,
      v = z + depth * Math.cos(a) * k
    const size = 0.085 + 0.035 * Math.sin(i * 8.31)
    const material = hot && i % 3 === 0 ? coal : i % 4 === 0 ? iron : soot
    box(draw, [u, y + 0.062 * (1 - k), v], size, size * 0.78, size, material, a, a * 3.1)
  }
}

// Each brass ring surrounds a deep vent. Opening the shutter lets the
// furnace glow between the ribs without lighting the rest of the masonry.
function vent({ block, plaque, face }: Site, x: number, y: number, z: number, w: number, h: number) {
  block(x, z, w + 0.096, 0.062, y - 0.09, y + h + 0.07, soot)
  const pane = z + 0.079
  face([x - w, y, pane], [x + w, y, pane], [x + w, y + h, pane], [x - w, y + h, pane], windowLight)
  for (const side of sides) {
    block(x + side * w, z + 0.087, 0.044, 0.079, y, y + h, iron)
    const k = y + (side > 0 ? h : 0)
    block(x, z + 0.088, w + 0.074, 0.123, k - 0.054, k + 0.061, iron)
    plaque(x, k, z + 0.207, 0.076, 0.071, 0.029, bronze, tau / 8)
  }
  for (let i = -1; i <= 1; i++) {
    const u = x + w * i * 0.48
    for (const sign of sides) {
      const edge = u + sign * 0.024
      const tip = z + 0.138
      face([u, y, tip], [edge, y, pane], [edge, y + h, pane], [u, y + h, tip], iron)
    }
  }
  for (const t of [0.17, 0.76]) block(x, z + 0.124, w, 0.033, y + t * h, y + t * h + 0.048, iron)
}

function catwalk({ block, plaque }: Site, y: number, z: number, width: number) {
  block(0, z - 0.52, width, 0.601, y - 0.273, y, granite)
  block(0, z + 0.093, width, 0.081, y - 0.207, y - 0.057, iron)
  const n = Math.ceil(width)
  for (let i = -n; i <= n; i++) {
    const u = ((width - 0.091) * i) / n
    block(u, z, 0.035, 0.042, y, y + 0.818, iron)
    block(u, z, 0.059, 0.057, y - 0.247, y + 0.145, iron)
    plaque(u, y - 0.126, z + 0.159, 0.054, 0.05, 0.047, bronze, tau / 8)
  }
  for (const h of [0.341, 0.804]) block(0, z, width, 0.045, y + h - 0.041, y + h + 0.039, iron)
}

// The raised furnace gallery turns around the pool on masonry arcades.
// Two cutwaters on each side carry the iron walk above the flood.
function gallery(site: Site, preview: boolean) {
  const { bed, block, draw, plaque, turn: lathe } = site
  for (const side of sides) {
    const x = 7.632 * side
    for (const z of [2.122, 5.363]) {
      block(x, z, 0.621, 0.744, bed, 0.73, footing)
      block(x, z, 0.493, 0.522, 0.71, 4.69, footing)
      block(x, z, 0.698, 0.791, -0.306, 0.608, granite)
      block(x, z, 0.729, 0.834, 0.603, 0.794, millstone)
      block(x, z, 0.644, 0.781, 0.793, 4.169, granite, 0.87, 0.521, 0.569)
      block(x, z, 0.644, 0.668, 4.162, 4.322, iron)
      block(x, z, 0.633, 0.689, 4.31, 4.72, granite, 1, 0.717, 0.981)
      for (const d of sides) {
        block(x + d * 0.394, z + 0.623, 0.052, 0.073, 0.793, 4.164, iron, 1, 0.052, 0.073, 0, -0.065)
        for (const y of [1.05, 2.24, 3.671]) plaque(x + d * 0.394, y, z + 0.699, 0.049, 0.055, 0.036, bronze)
      }
      vent(site, x, 2.046, z + 0.71, 0.216, 1.694)
    }
    block(x, 3.51, 0.701, 3.039, 4.716, 5.051, granite)
    block(x, 3.539, 0.771, 3.073, 4.834, 4.944, iron)
    // A glazed upper gallery and a tiny walkway give scale to the shaft.
    block(x, 3.501, 0.632, 2.719, 5.049, 9.27, granite)
    block(x, 3.57, 0.741, 2.981, 8.176, 8.467, millstone)
    block(x, 3.534, 0.768, 3.083, 8.179, 8.292, iron)
    vent(site, x, 5.801, 6.23, 0.332, 1.991)
    for (let i = 0; i <= 3; i++) block(x + (i - 1.5) * 0.442, 6.512, 0.031, 0.035, 5.04, 5.82, iron)
    block(x, 6.514, 0.724, 0.046, 5.766, 5.841, iron)
    // Return the side gallery to the main structure. Its walls enclose
    // the rough back of the water gate even when the banks are spread.
    block(side * 7.828, 2.667, 0.418, 3.736, bed, 9.33, footing)
    block(side * 7.828, 2.667, 0.447, 3.767, -0.148, 9.38, granite, 0.67)
  }
  // A loading cage on the left gallery. Its drum, suspension and cradle
  // sit wholly outside the stepping stones and the casting ladle.
  const x = -6.327
  const z = 6.014
  block(-6.984, z, 1.07, 0.14, 6.98, 7.262, oak)
  block(-7.273, z, 0.102, 0.115, 5.992, 7.004, iron, 1, 0.102, 0.115, 0.863)
  for (const u of [x - 0.366, x + 0.254]) {
    block(u, z, 0.052, 0.182, 6.912, 7.308, iron)
    plaque(u, 7.136, z + 0.176, 0.043, 0.061, 0.047, bronze)
  }
  turn(
    draw,
    [x, 6.907, z],
    [
      [-0.167, 0, iron],
      [-0.167, 0.227, bronze],
      [0.165, 0.226, iron],
      [0.165, 0.198, bronze],
      [0.182, 0.179, iron],
      [0.182, 0, iron],
    ],
    12,
    tau / 4,
  )
  const h = 3.961
  if (preview) rod(draw, [x, 6.908, z], [x, h, z], 0.057, iron)
  else chain(site, x, 6.866, z, 17)
  for (const d of sides) rod(draw, [x, h + 0.051, z], [x + d * 0.382, h - 0.736, z], 0.031, iron)
  lathe(
    x,
    z,
    [
      [h - 1.091, 0, iron],
      [h - 1.091, 0.239, iron],
      [h - 0.942, 0.338, bronze],
      [h - 0.856, 0.359, iron],
      [h - 0.741, 0.415, bronze],
      [h - 0.68, 0.419, iron],
      [h - 0.687, 0, iron],
    ],
    preview ? 10 : 18,
  )
  ore(draw, x, h - 0.635, z, 0.282, 0.297, true)
}

// Chamfer the head in three dimensions. The broad faces stay quiet, the
// narrow edges pick up a moving reflection from the hot steel below.
function dieHead({ face, plaque }: Site, pivot: number, hit: number) {
  const { die, z } = helve
  type Octagon = [Point, Point, Point, Point, Point, Point, Point, Point]
  function ring(y: number, w: number, d: number, cut: number): Octagon {
    return [
      [die - w + cut, y, z + d],
      [die + w - cut, y, z + d],
      [die + w, y, z + d - cut],
      [die + w, y, z - d + cut],
      [die + w - cut, y, z - d],
      [die - w + cut, y, z - d],
      [die - w, y, z - d + cut],
      [die - w, y, z + d - cut],
    ]
  }
  const base = ring(hit, 0.191, 0.204, 0.036)
  const crown = ring(pivot + 0.302, 0.237, 0.193, 0.061)
  let low = base
  for (const high of [
    ring(hit + 0.048, 0.203, 0.211, 0.036),
    ring(hit + 0.136, 0.286, 0.249, 0.061),
    ring(pivot + 0.229, 0.286, 0.249, 0.061),
    crown,
  ]) {
    for (const [i, j] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 0],
    ] as const) {
      face(low[i], low[j], high[j], high[i], hammer, i % 2 ? 1.34 : 0.86)
    }
    low = high
  }
  for (const [a, b, c] of [
    [1, 2, 3],
    [3, 4, 5],
    [5, 6, 7],
  ] as const) {
    face(base[c], base[b], base[a], base[0], hammer)
    face(crown[0], crown[a], crown[b], crown[c], hammer)
  }
  for (const side of sides) {
    const front = z + side * 0.247
    for (const y of [pivot + 0.19, pivot - 0.241])
      plaque(die, y, front, 0.224, 0.024, side * 0.029, hammer, 0, 0.11)
    plaque(die, pivot, front, 0.142, 0.141, side * 0.036, hammer, tau / 8)
    plaque(die, pivot, front + side * 0.034, 0.087, 0.088, side * 0.024, hammer, tau / 8)
    for (const d of sides) plaque(die + d * 0.187, pivot, front, 0.027, 0.029, side * 0.022, hammer, tau / 8)
  }
}

// The water passes through two independent rings of cut stone. Anchor
// the outer piers to the pool bed. Open space below the walk does not
// enter the pool raster or stop the advancing whitewater.
export function sluice(site: Site, preview: boolean) {
  const { bed, block, draw, plaque } = site
  gallery(site, preview)
  const spring = 4.72
  vault(site, spring, -1.04, 0.45, 2.751, 3.633, 17, iron)
  vault(site, spring, 0, 0.594, 2.69, 3.617, 19, millstone)
  for (const side of sides) {
    const x = side * 3.396
    block(x, -0.452, 0.673, 1.013, bed, spring - 0.047, footing)
    block(x, -0.452, 0.78, 1.158, -0.255, 0.678, granite)
    block(x, -0.452, 0.711, 1.041, 0.678, spring, granite)
    block(x, -0.456, 0.787, 1.129, 0.678, 0.912, millstone)
    block(x, -0.416, 0.794, 1.104, 4.321, spring, millstone)
    block(x, -0.414, 0.803, 1.113, 4.322, 4.391, bronze)
    for (const d of sides) block(x + d * 0.526, 0.621, 0.067, 0.046, 0.912, 4.327, iron)
    vent(site, x, 1.939, 0.613, 0.251, 1.401)
    block(x + side * 0.078, -0.591, 0.832, 0.809, spring, 9.76, granite)
    block(side * 5.978, -0.902, 1.929, 1.631, bed, 10.89, footing)
    block(side * 5.978, -0.902, 1.982, 1.659, -0.291, 10.92, granite, 0.76)
    for (let j = 0; j < 3; j++) {
      const u = side * (4.478 + 1.211 * j)
      for (const y of [1.18, 4.651, 8.21]) vent(site, u, y, 0.78, 0.303, 1.862)
      block(u + 0.57 * side, 0.668, 0.16, 0.31, 0.179, 10.83, millstone)
    }
    for (const y of [0.694, 3.61, 7.177]) {
      block(side * 5.994, 0.739, 2.021, 0.372, y, y + 0.372, granite)
      block(side * 5.994, 1.081, 2.057, 0.071, y + 0.21, y + 0.285, bronze)
    }
    // Windlass over the raised sluice. Suspend its balance weights just
    // outside the waterway, fixed to the drum and clear of both piers.
    const u = side * 2.476
    block(u, 0.903, 0.149, 0.73, 7.787, 8.211, iron)
    block(u, 1.477, 0.176, 0.179, 7.721, 8.349, oak)
    plaque(u, 7.963, 1.656, 0.112, 0.111, 0.043, bronze, tau / 8)
    const h = chain(site, u, 7.854, 1.463, preview ? 10 : 17)
    const low = 4.201
    if (preview) rod(draw, [u, h, 1.463], [u, 4.942, 1.463], 0.042, iron)
    block(u, 1.463, 0.136, 0.128, low, preview ? 4.98 : h, iron)
    for (const y of [low + 0.109, low + 0.529]) block(u, 1.463, 0.151, 0.146, y, y + 0.074, bronze)
  }
  for (let i = -8; i <= 8; i++) {
    const x = i * 0.262
    const y = 7.148 - 0.203 * x * x
    block(x, -0.71, 0.048, 0.062, y, 8.605, iron)
    block(x, -0.71, 0.012, 0.019, y - 0.16, y, bronze, 1, 0.048, 0.062)
  }
  block(0, -0.649, 2.801, 0.091, 7.644, 7.842, iron)
  // A raised shutter fills the back of the arch. Its bottom edge hangs
  // just above the headwater, with a clear slot beneath for the crest.
  block(0, -1.389, 2.816, 0.093, 6.524, 8.409, oak)
  block(0, -1.286, 2.817, 0.071, 6.532, 6.748, iron)
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.468
    block(x, -1.248, 0.039, 0.051, 6.715, 8.241, iron)
    plaque(x, 6.638, -1.22, 0.044, 0.043, 0.027, bronze, tau / 8)
  }
  plaque(0, 6.827, -1.194, 0.191, 0.191, 0.056, iron, tau / 8)
  plaque(0, 6.827, -1.143, 0.127, 0.127, 0.033, bronze, tau / 8)
  block(0, -0.863, 3.92, 0.762, 8.209, 11.673, granite)
  catwalk(site, 8.523, 0.993, 7.89)
}

// The collision raster only sees the buried stone cores. Take them
// nearly to the walking surface or a dropped object sinks into the step.
export function furnace(site: Site, preview: boolean) {
  const { bed, block, draw, plaque, turn: lathe } = site
  block(0, 0.491, 1.956, 2.16, bed, 0.629, footing)
  block(0, -0.082, 1.57, 1.36, 0.618, 1.43, footing)
  block(0, -0.666, 1.551, 0.779, 1.415, 3.784, footing)
  block(0, 0, 0.91, 0.708, 3.813, 9.825, footing)
  block(0, 0.491, 2.032, 2.202, -0.216, 0.461, granite, 0.83)
  block(0, 0.491, 2.065, 2.229, 0.46, 0.569, iron)
  for (let i = -4; i <= 4; i++) {
    block(i * 0.447, 0.491, 0.222, 2.186, 0.569, 0.649, millstone, 0.78 + Math.sin(i * 3.2) * 0.15)
    plaque(i * 0.447, 0.512, 2.697, 0.06, 0.055, 0.04, bronze)
  }
  block(0, -0.072, 1.62, 1.419, 0.648, 1.332, granite)
  block(0, -0.052, 1.73, 1.519, 1.332, 1.512, iron)
  block(0, -0.648, 1.607, 0.861, 1.509, 3.829, soot)
  for (const sign of sides) {
    block(sign * 1.285, 0.581, 0.311, 0.69, 1.492, 2.419, granite)
    block(sign * 1.389, 0.511, 0.199, 0.511, 2.419, 3.853, granite)
    block(sign * 1.662, 0.19, 0.254, 1.04, 0.643, 3.723, granite, 0.83, 0.132, 0.971, -0.177 * sign, -0.138)
    block(sign * 1.372, 1.327, 0.272, 0.094, 1.579, 2.361, iron)
    plaque(sign * 1.365, 2.011, 1.417, 0.139, 0.144, 0.075, bronze, tau / 8)
    // Tuyères turn the blast down into the bed.
    rod(draw, [sign * 1.782, 0.981, 0.728], [sign * 0.815, 1.873, 0.742], 0.121, iron, 8)
    block(sign * 1.748, 1.024, 0.138, 0.196, 0.636, 3.87, iron)
    for (const y of [0.853, 1.463, 2.468, 3.489]) {
      block(sign * 1.748, 1.024, 0.178, 0.217, y, y + 0.137, bronze)
      plaque(sign * 1.748, y + 0.061, 1.237, 0.061, 0.062, 0.041, iron, tau / 8)
    }
    vent(site, sign * 1.273, 0.854, 1.354, 0.197, 0.354)
  }
  vault(site, 2.419, 1.109, 0.334, 0.976, 1.522, 13, millstone)
  for (let i = 0; i < 16; i++) {
    const wall = (j: number, h: number): Point => {
      const x = (j - 8) * 0.128
      return [x, 1.49 + h * (0.969 + Math.sqrt(1.073 - x * x)), 0.292 + 0.53 * x * x]
    }
    site.face(wall(i, 0), wall(i + 1, 0), wall(i + 1, 1), wall(i, 1), firebox, 1, 0.01)
  }
  block(0, 0.819, 1.024, 0.549, 1.507, 1.611, coal)
  for (let j = 0; j < 4; j++) ore(draw, (j - 1.5) * 0.456, 1.633, 1.086, 0.253, 0.281, true)
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.216
    block(x, 1.387, 0.023, 0.032, 1.49, 1.863, iron)
    block(x, 1.387, 0.029, 0.036, 1.862, 1.989, bronze, 1, 0.003, 0.006)
  }
  block(0, 1.415, 1.114, 0.038, 1.711, 1.776, iron)
  // Riveted hood and chimney. The iron bands follow the batter of the
  // hood. A round relief is bolted to its vertical lintel.
  block(0, 0, 1.873, 1.541, 3.79, 4.109, iron)
  block(0, 0, 1.774, 1.454, 4.109, 5.951, granite, 0.89, 0.977, 0.765)
  block(0, 0, 0.977, 0.765, 5.95, 9.847, granite)
  for (const y of [3.887, 4.138, 5.689, 5.967, 6.432, 8.621, 9.708]) {
    const t = Math.min(1, Math.max(0, (5.951 - y) / 1.842))
    const w = 1.021 + 0.881 * t
    const d = 0.811 + 0.75 * t
    block(0, 0, w, d, y, y + 0.114, iron)
    for (let j = -2; j <= 2; j++) plaque(w * j * 0.418, y + 0.056, d - 0.002, 0.053, 0.049, 0.026, bronze)
  }
  for (const sign of sides) {
    block(sign * 1.58, 1.491, 0.086, 0.123, 4.106, 5.951, iron, 1, 0.086, 0.114, -sign * 0.712, -0.681)
    block(sign * 1.099, 1.484, 0.048, 0.084, 4.106, 5.951, bronze, 1, 0.048, 0.093, -sign * 0.484, -0.682)
    vent(site, sign * 0.347, 6.88, 0.786, 0.232, 1.361)
  }
  turn(
    draw,
    [0, 4.137, 1.619],
    [
      [-0.29, 0, iron],
      [-0.29, 0.428, iron],
      [-0.046, 0.448, bronze],
      [0.032, 0.388, iron],
      [0.032, 0.284, bronze],
      [0.025, 0, soot],
    ],
    preview ? 10 : 20,
    tau / 4,
  )
  plaque(0, 4.137, 1.641, 0.161, 0.161, 0.049, bronze, tau / 8)
  plaque(0, 4.137, 1.682, 0.091, 0.091, 0.029, windowLight, tau / 8)
  // Tapping spout and refractory-lined ladle, seated on a low plinth.
  block(0, 1.605, 0.218, 0.328, 1.295, 1.432, iron)
  for (const sign of sides) {
    block(sign * 0.158, 1.672, 0.068, 0.274, 1.359, 1.553, bronze)
    block(sign * 0.527, 2.121, 0.104, 0.124, 0.64, 1.133, iron)
    rod(draw, [sign * 0.39, 1.018, 2.122], [sign * 0.62, 1.018, 2.122], 0.068, iron)
    plaque(sign * 0.527, 1.024, 2.235, 0.059, 0.06, 0.046, bronze, tau / 8)
  }
  block(0, 2.121, 0.243, 0.216, 0.81, 1.106, footing)
  lathe(
    0,
    2.121,
    [
      [0.648, 0.314, iron],
      [0.772, 0.361, iron],
      [0.866, 0.422, bronze],
      [0.921, 0.421, iron],
      [1.118, 0.493, bronze],
      [1.177, 0.495, iron],
      [1.177, 0.413, soot],
      [1.134, 0.403, ironBath],
      [1.134, 0, ironBath],
    ],
    preview ? 12 : 24,
  )
  for (let j = 0; j < 4; j++) {
    const x = -1.692 + j * 0.312
    block(x, 2.114, 0.139, 0.313, 0.643, 0.813, iron, 0.78, 0.106, 0.302)
    if (j < 3) block(x + 0.146, 2.113, 0.139, 0.313, 0.812, 0.985, iron, 0.819, 0.106, 0.302)
  }
  // The handrail disappears into the submerged loading steps.
  for (let i = 0; i < 6; i++) {
    const y = 0.533 - i * 0.156
    const z = 2.861 + i * 0.299
    block(-0.631, z, 1.005, 0.143, bed, y - 0.017, footing)
    block(-0.631, z, 1.053, 0.151, y - 0.196, y, granite)
    block(-0.631, z + 0.149, 1.054, 0.023, y - 0.061, y + 0.003, iron)
  }
  for (const x of [-1.709, 0.447]) {
    for (const i of [0, 2, 5]) {
      const z = 2.863 + i * 0.291
      const y = 0.535 - i * 0.156
      block(x, z, 0.032, 0.035, y - 0.143, y + 0.641, iron)
      block(x, z, 0.049, 0.051, y + 0.492, y + 0.55, bronze)
    }
    rod(draw, [x, 1.193, 2.836], [x, 0.361, 4.383], 0.042, iron)
  }
}

// The flume sits above a pair of curved cheeks. One stone pier supports
// its head, while the diagonal braces take the cantilever back to the pier.
function flume({ block, plaque, bed }: Site, hub: number) {
  const high = hub + 2.417
  block(2.844, 0, 0.504, 0.694, bed, high + 0.391, footing)
  block(2.844, 0, 0.543, 0.728, -0.178, high + 0.427, granite)
  block(2.844, 0, 0.637, 0.779, 0.337, 0.447, iron)
  for (const y of [1.238, high - 0.932, high + 0.179]) {
    block(2.844, 0, 0.59, 0.776, y, y + 0.147, iron)
    for (const d of sides) plaque(2.844 + 0.406 * d, y + 0.072, 0.767, 0.058, 0.054, 0.027, bronze, tau / 8)
  }
  block(1.057, 0, 1.267, 0.486, high - 0.11, high, iron)
  block(1.053, 0, 1.27, 0.503, high - 0.17, high - 0.104, oak)
  for (const sign of sides) {
    block(1.052, sign * 0.431, 1.271, 0.061, high, high + 0.231, oak)
    block(1.052, sign * 0.431, 1.271, 0.073, high + 0.211, high + 0.263, bronze)
    for (const x of [-0.134, 0.509, 1.142, 1.766, 2.191]) {
      block(x, sign * 0.435, 0.039, 0.086, high - 0.173, high + 0.271, iron)
      plaque(x, high + 0.112, sign * 0.519, 0.028, 0.028, sign * 0.021, bronze)
    }
    block(2.361, sign * 0.411, 0.112, 0.062, high - 1.269, high - 0.133, iron, 1, 0.113, 0.062, -1.111)
  }
  block(2.294, 0, 0.102, 0.368, high - 0.014, high + 0.356, soot)
}

function bearings({ bed, block, draw, plaque }: Site, hub: number) {
  for (const side of sides) {
    const z = side * 0.866
    block(0, z, 0.347, 0.169, bed, 0.435, footing)
    block(0, z, 0.196, 0.129, 0.417, hub - 0.169, footing)
    block(0, z, 0.38, 0.193, -0.133, 0.381, granite)
    block(0, z, 0.392, 0.196, 0.377, 0.458, iron)
    block(0, z, 0.351, 0.189, 0.458, hub - 0.16, granite, 0.91, 0.214, 0.15)
    block(0, z, 0.334, 0.187, hub - 0.29, hub - 0.143, iron)
    for (const sign of sides) plaque(sign * 0.253, hub - 0.217, z + 0.182, 0.048, 0.041, 0.028, bronze)
    turn(
      draw,
      [0, hub, z],
      [
        [-0.16, 0.15, iron],
        [-0.16, 0.236, bronze],
        [-0.136, 0.262, iron],
        [0.136, 0.262, bronze],
        [0.16, 0.236, iron],
        [0.16, 0.15, iron],
      ],
      16,
      tau / 4,
    )
  }
}

export function tiltHammer(site: Site, draft: number) {
  const { bed, block, draw, plaque } = site
  const { x, y: rise, z, die, radius, roller, half, depth, cams } = helve
  const hub = 1.79 - draft
  const pivot = hub + rise
  const hit = pivot - depth
  const level = hit - 0.389
  flume(site, hub)
  bearings(site, hub)
  // Key the four cam rollers to the protruding shaft. The end of the
  // helve clears both the bearing blocks and the body of the shaft.
  turn(
    draw,
    [0, hub, 0],
    [
      [1.041, 0.15, cam],
      [1.309, 0.15, cam],
      [1.352, 0.212, cam],
      [1.709, 0.212, cam],
      [1.756, 0.169, cam],
      [1.788, 0.173, cam],
      [1.806, 0.123, cam],
      [1.806, 0, cam],
    ],
    16,
    tau / 4,
  )
  for (let j = 0; j < cams; j++) {
    const a = (j * tau) / cams
    const point = (r: number): Point => [r * Math.sin(a), hub - r * Math.cos(a), z]
    box(draw, point(0.302), 0.057, 0.164, 0.152, cam, -a)
    turn(
      draw,
      point(radius),
      [
        [-0.194, 0, cam],
        [-0.194, roller, cam],
        [0.183, roller, cam],
        [0.201, roller * 0.8, cam],
        [0.201, 0, cam],
      ],
      12,
      tau / 4,
    )
  }
  block(-1.236, z, 1.625, 0.504, bed, level - 0.018, footing)
  block(die, z, 0.229, 0.131, level - 0.031, hit - 0.013, footing)
  block(-1.236, z, 1.657, 0.521, -0.317, level - 0.073, granite)
  block(-1.236, z, 1.674, 0.538, level - 0.073, level, iron)
  for (let i = 0; i < 9; i++) {
    const u = -2.778 + i * 0.387
    block(u, z + 0.512, 0.038, 0.043, level - 0.261, level + 0.017, iron)
    plaque(u, level - 0.071, z + 0.548, 0.029, 0.029, 0.024, bronze)
  }
  for (const side of sides) {
    const u = z + side * 0.24
    block(x, u, 0.18, 0.068, level, pivot + 0.054, oak)
    block(x, u, 0.208, 0.083, pivot - 0.168, pivot + 0.111, iron)
    block(x, u, 0.226, 0.094, level, level + 0.132, bronze)
    for (const dir of sides)
      block(x + 0.429 * dir, u, 0.07, 0.067, level, pivot - 0.116, iron, 1, 0.061, 0.068, -0.315 * dir)
  }
  turn(
    draw,
    [x, pivot, z],
    [
      [-0.35, 0, bronze],
      [-0.35, 0.099, bronze],
      [0.36, 0.098, bronze],
      [0.361, 0.147, iron],
      [0.411, 0.143, bronze],
      [0.431, 0.111, bronze],
      [0.431, 0, bronze],
    ],
    16,
    tau / 4,
  )
  // The driving roller contacts a straight timber. Binding straps stop
  // short of the contact track. The face of the die sits on the hot bar.
  const end = x + tailLength
  box(draw, [(end + die) / 2, pivot, z], (end - die) / 2, half, 0.119, oakBeam)
  for (const u of [x - 0.28, x + 0.278, die + 0.43, die + 0.546]) {
    box(draw, [u, pivot, z], 0.039, 0.129, 0.128, hammer)
    plaque(u, pivot, z + 0.124, 0.03, 0.031, 0.021, hammer, tau / 8)
  }
  dieHead(site, pivot, hit)
  block(die, z, 0.425, 0.389, level, hit - 0.286, iron, 1, 0.32, 0.24)
  block(die, z, 0.32, 0.24, hit - 0.286, hit - 0.187, iron, 1, 0.268, 0.221)
  block(die, z, 0.27, 0.222, hit - 0.187, hit - 0.144, iron, 1, 0.423, 0.301)
  block(die, z, 0.423, 0.301, hit - 0.144, hit - 0.074, iron)
  block(die, z, 0.467, 0.161, hit - 0.074, hit - 0.016, billet)
  block(die, z, 0.467, 0.161, hit - 0.016, hit, billet, 1, 0.443, 0.143)
}
