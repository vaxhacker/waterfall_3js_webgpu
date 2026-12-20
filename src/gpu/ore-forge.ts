import { box, rod, tau, turn, type Point, type Surface } from './meridian-parts'
import type { Site } from './terraces'

// Cast iron, charcoal and timber have their own finishes in the stone
// pass. The last three codes move with the mill in forgeMotion().
const footing = 0,
  granite = 6 + 9 / 256,
  iron = 6 + 10 / 256,
  bronze = 6 + 11 / 256,
  oak = 6 + 13 / 256,
  coal = 6 + 14 / 256,
  firebox = 6 + 15 / 256,
  cam = 6 + 17 / 256,
  hammer = 6 + 18 / 256,
  helve = 6 + 19 / 256,
  soot = 6 + 20 / 256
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
    face(...front, granite, shade)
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
function chain(draw: Surface, x: number, top: number, z: number, n: number) {
  for (let i = 0; i < n; i++) {
    const y = top - 0.172 * (i + 0.5)
    const at = (j: number): Point => {
      const a = (j * tau) / 8
      const w = 0.079 * Math.sin(a)
      return [x + (i % 2 ? 0.21 : 1) * w, y + 0.126 * Math.cos(a), z + (i % 2 ? 1 : -0.21) * w]
    }
    for (let j = 0; j < 8; j++) rod(draw, at(j), at(j + 1), 0.023, iron, 4)
  }
  return top - 0.172 * n
}

function ore(draw: Surface, x: number, y: number, z: number, w: number, depth: number, hot: boolean) {
  // Split billets and black charcoal among small, glowing fractures.
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996,
      k = Math.sqrt((i + 0.5) / 26)
    const u = x + w * Math.sin(a) * k,
      v = z + depth * Math.cos(a) * k
    const size = 0.085 + 0.035 * Math.sin(i * 8.31)
    const material = hot && i % 3 === 0 ? coal : i % 4 === 0 ? iron : soot
    box(draw, [u, y + 0.062 * (1 - k), v], size, size * 0.78, size, material, a, a * 3.1)
  }
}

function headframe({ bed, block, draw, plaque }: Site, preview: boolean) {
  // A cantilever carries the hoist clear of the wheel. Put the shoe
  // at the headgate, well behind both paddles and hammer.
  block(3.474, 1.182, 0.291, 0.324, bed, 0.634, footing)
  block(3.474, 1.182, 0.344, 0.362, -0.147, 0.913, granite)
  block(3.474, 1.182, 0.216, 0.218, 0.913, 7.483, oak)
  for (const y of [0.776, 3.295, 5.091, 7.319]) {
    block(3.474, 1.182, 0.252, 0.276, y, y + 0.246, iron)
    for (const d of sides) plaque(3.474 + 0.143 * d, y + 0.123, 1.451, 0.053, 0.054, 0.038, bronze, tau / 8)
  }
  block(3.474, 1.334, 0.143, 0.19, 4.61, 6.322, oak, 1, 0.143, 0.19, 0, 2.916)
  block(3.474, 2.579, 0.173, 2.098, 6.264, 6.607, oak)
  block(4.598, 4.609, 1.482, 0.216, 6.153, 6.549, oak)
  block(4.598, 4.806, 1.547, 0.064, 6.188, 6.264, iron)
  block(5.811, 4.609, 0.137, 0.161, 4.458, 6.367, oak, 1, 0.137, 0.161, -0.91)
  block(6.36, 4.609, 0.764, 0.211, 4.237, 4.499, oak)
  block(5.829, 4.609, 0.242, 0.228, 4.239, 4.504, iron)
  plaque(5.829, 4.373, 4.832, 0.082, 0.082, 0.046, bronze, tau / 8)
  for (const u of [3.474, 4.458, 5.453]) {
    block(u, 4.609, 0.087, 0.242, 6.126, 6.592, iron)
    plaque(u, 6.361, 4.846, 0.061, 0.061, 0.061, bronze, tau / 8)
  }
  // The tackle and counterweight hang above the helve at maximum lift.
  const x = 4.82
  turn(
    draw,
    [x, 5.746, 4.628],
    [
      [-0.266, 0, iron],
      [-0.266, 0.451, iron],
      [-0.111, 0.497, bronze],
      [-0.075, 0.431, oak],
      [0.079, 0.431, bronze],
      [0.113, 0.497, iron],
      [0.19, 0.451, oak],
      [0.19, 0.186, iron],
      [0.238, 0.158, bronze],
      [0.238, 0, bronze],
    ],
    preview ? 12 : 24,
    tau / 4,
  )
  for (const d of sides) {
    block(x, 4.628 + d * 0.24, 0.091, 0.05, 5.733, 6.311, iron)
    const u = x + 0.431 * d
    const h = chain(draw, u, 5.747, 4.628, d === 1 ? 12 : 6)
    block(u, 4.628, 0.116, 0.15, h - 0.429, h, iron)
    block(u, 4.628, 0.13, 0.164, h - 0.334, h - 0.269, bronze)
  }
}

// The flood enters through the elevated headgate. Nothing crosses the
// lower part of the channel, including in the shoreline height raster.
export function sluice(site: Site, preview: boolean) {
  const { bed, block, draw, plaque } = site
  for (const side of sides) {
    const x = side * 3.2
    block(x, 0, 0.748, 0.79, bed, 0.41, footing)
    block(x, 0, 0.891, 0.94, -0.122, 0.67, granite, 0.91, 0.816, 0.87)
    block(x, 0, 0.777, 0.769, 0.67, 4.51, granite, 0.91)
    block(x, 0, 0.865, 0.913, 0.67, 0.815, iron)
    block(x, 0, 0.821, 0.849, 4.17, 4.31, bronze)
    block(x, 0, 0.895, 0.934, 4.31, 4.51, iron)
    // Projecting skewbacks and iron tension bands.
    block(side * 4.13, -0.11, 0.37, 0.805, 0.06, 4.172, granite, 0.74, 0.195, 0.622, -0.18 * side, 0)
    for (const edge of sides) {
      const u = x + 0.53 * edge
      block(u, 0.771, 0.119, 0.089, 0.802, 4.17, iron)
      for (const y of [1.03, 2.526, 3.972]) plaque(u, y, 0.861, 0.087, 0.087, 0.035, bronze, tau / 8)
    }
    plaque(x, 2.444, 0.769, 0.353, 1.23, 0.085, iron, 0, 0.18)
    plaque(x, 2.444, 0.85, 0.229, 0.869, 0.048, bronze, 0, 0.3)
    plaque(x, 2.444, 0.899, 0.143, 0.63, 0.044, soot, 0, 0.32)
    block(x, -0.46, 0.883, 0.294, 4.51, 7.842, granite, 0.68)
  }
  vault(site, 4.51, 0, 0.746, 2.43, 3.42, 17, iron)
  // A partially raised iron sluice gate and a planked maintenance walk.
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.284
    const y = 6.65 - 0.207 * x * x
    block(x, -0.483, 0.067, 0.085, y, 7.891, iron)
    block(x, -0.483, 0.025, 0.038, y - 0.24, y, bronze, 0.87, 0.067, 0.085)
  }
  for (const y of [6.897, 7.674]) block(0, -0.37, 2.461, 0.067, y, y + 0.127, iron)
  block(0, 0.06, 6.883, 0.744, 7.834, 8.12, granite)
  block(0, 0.851, 6.763, 0.114, 7.733, 8.042, oak)
  block(0, 0.973, 6.819, 0.066, 7.74, 7.86, iron)
  for (let j = -6; j <= 6; j++) {
    block(j * 1.051, 0.775, 0.054, 0.061, 8.12, 8.93, iron)
    plaque(j * 1.051, 7.904, 0.976, 0.096, 0.094, 0.059, bronze, tau / 8)
  }
  block(0, 0.775, 6.64, 0.072, 8.87, 8.976, iron)
  // A crane on the headgate holds a bowl of ore above the loading pier.
  const x = -2.637
  block(x, 1.284, 0.147, 0.696, 7.499, 7.862, oak)
  block(x, 1.821, 0.173, 0.098, 7.44, 7.948, iron)
  block(x, 1.051, 0.083, 0.134, 6.271, 7.551, iron, 0.8, 0.083, 0.134, 0, 0.749)
  const h = chain(draw, x, 7.544, 1.82, 16)
  for (const side of sides) {
    rod(draw, [x, h, 1.82], [x + 0.372 * side, h - 0.531, 1.82], 0.024, bronze)
  }
  turn(
    draw,
    [x, h, 1.82],
    [
      [-0.886, 0, iron],
      [-0.886, 0.239, iron],
      [-0.81, 0.339, iron],
      [-0.564, 0.4, bronze],
      [-0.511, 0.423, bronze],
      [-0.479, 0.384, iron],
      [-0.493, 0, iron],
    ],
    preview ? 10 : 16,
  )
  ore(draw, x, h - 0.447, 1.82, 0.29, 0.29, false)
  headframe(site, preview)
}

// Tall, battered stone stack tapering above the hearth. The firebox is
// recessed behind the grate and masonry arch rather than painted onto it.
export function furnace(site: Site, preview: boolean) {
  const { bed, block, draw, plaque } = site
  block(0, 0.486, 1.893, 2.053, bed, 0.395, footing)
  block(0, 0.486, 1.937, 2.112, -0.173, 0.487, granite, 0.89)
  block(0, 0.486, 1.972, 2.134, 0.487, 0.592, iron)
  for (let i = -4; i <= 4; i++)
    block(i * 0.431, 0.486, 0.209, 2.107, 0.592, 0.694, granite, 0.87 + 0.084 * Math.cos(23 * i))
  block(0, -0.128, 1.61, 1.334, 0.694, 1.237, granite)
  block(0, -0.128, 1.647, 1.388, 1.237, 1.372, iron)
  block(0, -0.627, 1.494, 0.767, 1.372, 3.564, granite, 0.66)
  for (const sign of sides) {
    block(sign * 1.204, 0.642, 0.294, 0.552, 1.372, 2.296, granite)
    block(sign * 1.349, 0.11, 0.171, 1.021, 2.296, 3.56, granite, 0.72)
    block(sign * 1.521, 0.168, 0.168, 0.888, 0.689, 3.461, granite, 0.86, 0.127, 0.778, -0.127 * sign, -0.282)
    block(sign * 1.232, 1.249, 0.293, 0.08, 1.445, 2.241, iron)
    plaque(sign * 1.232, 1.905, 1.338, 0.178, 0.178, 0.063, bronze, tau / 8)
    // Iron air nozzles advance through the side walls toward the coals.
    rod(draw, [sign * 1.624, 0.994, 0.643], [sign * 0.764, 1.657, 0.641], 0.111, iron, 8)
  }
  block(0, 0, 1.476, 0.109, 2.296, 3.607, soot, 0.64)
  vault(site, 2.296, 0.948, 0.283, 0.917, 1.356, 11, iron)
  // A concave firebed, brightest at the hearth and fading to soot
  // inside the chimney. The lower coals overlap its entire base.
  for (let i = 0; i < 12; i++) {
    const wall = (j: number, h: number): Point => {
      const x = (j - 6) * 0.156
      const y = 1.374 + h * (0.918 + Math.sqrt(1.064 - x * x))
      return [x, y, 0.261 + 0.429 * x * x]
    }
    site.face(wall(i, 0), wall(i + 1, 0), wall(i + 1, 1), wall(i, 1), firebox, 1, 0.01)
  }
  block(0, 0.662, 0.931, 0.501, 1.374, 1.477, coal)
  for (let j = 0; j < 4; j++) ore(draw, (-1.5 + j) * 0.426, 1.526, 0.887, 0.248, 0.326, true)
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.208
    block(x, 1.17, 0.026, 0.034, 1.371, 1.844, iron)
    block(x, 1.17, 0.035, 0.036, 1.846, 1.975, bronze, 1, 0.007, 0.013)
  }
  block(0, 1.212, 0.942, 0.029, 1.648, 1.698, iron)
  // A riveted smoke hood contracts to the flue.
  block(0, -0.087, 1.606, 1.367, 3.559, 3.722, iron)
  block(0, -0.087, 1.553, 1.305, 3.722, 5.49, granite, 0.97, 0.849, 0.671)
  block(0, -0.087, 0.847, 0.671, 5.49, 8.22, granite)
  for (const y of [3.75, 4.112, 5.422, 5.641, 7.326, 7.962]) {
    const t = Math.max(0, (5.49 - y) / 1.76)
    const w = 0.883 + 0.696 * t,
      d = 0.703 + 0.669 * t
    block(0, -0.087, w, d, y, y + 0.084, iron)
    for (let i = -2; i <= 2; i++) plaque(w * i * 0.395, y + 0.044, d - 0.089, 0.036, 0.032, 0.041, bronze)
  }
  for (const sign of sides) {
    block(sign * 1.211, 1.216, 0.096, 0.083, 3.724, 5.491, iron, 0.87, 0.096, 0.083, -sign * 0.638, -0.656)
    block(sign * 0.709, 1.227, 0.085, 0.047, 3.784, 5.405, bronze, 0.84, 0.084, 0.047, -sign * 1.135, -0.581)
  }
  plaque(0.014, 4.836, 0.87, 0.184, 0.189, 0.112, iron, tau / 8)
  plaque(0.014, 4.836, 0.98, 0.094, 0.094, 0.051, bronze, tau / 8)
  // Iron-bound timber staging, tongs and bars stacked beside the anvil.
  for (const side of sides) {
    block(side * 1.736, 2.388, 0.111, 0.119, bed, 0.777, footing)
    block(side * 1.736, 2.388, 0.13, 0.132, -0.18, 1.561, oak)
    for (const y of [0.36, 1.252, 1.482]) block(side * 1.736, 2.388, 0.146, 0.148, y, y + 0.059, iron)
  }
  for (let i = -2; i <= 2; i++) {
    block(i * 0.351 - 0.754, 2.026, 0.158, 0.368, 0.713, 0.839, iron, 0.76, 0.116, 0.341)
    if (i !== 2) block(i * 0.351 - 0.578, 2.026, 0.158, 0.368, 0.846, 0.978, iron, 0.89, 0.116, 0.341)
  }
  turn(
    draw,
    [0.931, 0.694, 2.09],
    [
      [0, 0.37, oak],
      [0.072, 0.367, iron],
      [0.112, 0.367, oak],
      [0.412, 0.327, iron],
      [0.469, 0.331, oak],
      [0.51, 0.321, oak],
      [0.51, 0, oak],
    ],
    preview ? 8 : 12,
  )
  block(0.934, 2.09, 0.279, 0.21, 1.196, 1.325, iron, 1, 0.168, 0.123)
  block(0.934, 2.09, 0.168, 0.123, 1.325, 1.479, iron, 1, 0.228, 0.18)
  block(0.934, 2.09, 0.364, 0.18, 1.479, 1.596, iron)
  block(1.402, 2.09, 0.233, 0.028, 1.547, 1.596, iron, 1, 0.234, 0.102)
  block(0.908, 2.09, 0.228, 0.037, 1.599, 1.656, coal)
  for (const side of sides)
    rod(draw, [0.913, 1.626, 2.09 + 0.043 * side], [0.024, 1.625, 2.09 - 0.131 * side], 0.023, iron)
  // Drowned loading steps. Only the masonry core excludes water. A
  // handrail terminates in the pool, just above the last submerged step.
  for (let i = 0; i < 5; i++) {
    const h = 0.563 - i * 0.155,
      z = 2.736 + i * 0.294
    block(-0.281, z, 0.923, 0.147, bed, h - 0.071, footing)
    block(-0.281, z, 0.956, 0.147, h - 0.192, h, granite, 0.76)
    block(-0.281, z + 0.143, 0.931, 0.029, h - 0.046, h, iron)
  }
  for (const x of [-1.278, 0.696]) {
    block(x, 2.658, 0.057, 0.059, 0.049, 1.31, iron)
    block(x, 3.937, 0.061, 0.063, -0.458, 0.635, iron)
    block(x, 3.937, 0.049, 0.093, 0.647, 1.348, bronze, 1, 0.049, 0.093, 0, -1.279)
  }
}

// The mill's rear spindle ends at -1.08 wheel units. A keyed extension
// carries three rollers, with its own outboard bearing and a two-post
// timber hinge. The platform stops below the hammer's full swing.
export function tiltHammer({ bed, block, draw }: Site, draft: number) {
  const y = 1.79 - draft,
    z = -1.749
  const level = y - 1.187
  block(1.231, -1.917, 1.948, 0.789, bed, level - 0.123, footing)
  block(1.231, -1.917, 1.984, 0.824, -0.155, level, granite)
  block(1.231, -1.917, 2.015, 0.859, level, level + 0.085, iron)
  block(0, -2.339, 0.263, 0.156, level + 0.085, y, oak)
  turn(
    draw,
    [0, y, -2.33],
    [
      [-0.22, 0, iron],
      [-0.22, 0.226, iron],
      [0.164, 0.225, bronze],
      [0.164, 0, bronze],
    ],
    14,
    tau / 4,
  )
  turn(
    draw,
    [0, y, 0],
    [
      [-2.38, 0.169, cam],
      [-2.04, 0.169, cam],
      [-1.976, 0.221, cam],
      [-1.526, 0.221, cam],
      [-1.425, 0.17, cam],
      [-1.062, 0.17, cam],
    ],
    18,
    tau / 4,
  )
  for (let j = 0; j < 3; j++) {
    const a = (j * tau) / 3
    const point = (r: number): Point => [r * Math.sin(a), y - r * Math.cos(a), z]
    box(draw, point(0.311), 0.074, 0.154, 0.164, cam, -a)
    turn(
      draw,
      point(0.475),
      [
        [-0.219, 0, cam],
        [-0.219, 0.077, cam],
        [0.219, 0.077, cam],
        [0.219, 0, cam],
      ],
      10,
      tau / 4,
    )
  }
  const hinge = y - 0.45
  for (const side of sides) {
    const u = z + side * 0.294
    block(1.12, u, 0.137, 0.104, level + 0.085, hinge + 0.158, oak)
    block(1.12, u, 0.149, 0.117, hinge - 0.13, hinge + 0.112, iron)
    block(1.12, u, 0.149, 0.117, level + 0.085, level + 0.136, bronze)
  }
  turn(
    draw,
    [1.12, hinge, z],
    [
      [-0.452, 0, bronze],
      [-0.452, 0.087, bronze],
      [0.451, 0.087, bronze],
      [0.451, 0, bronze],
    ],
    12,
    tau / 4,
  )
  box(draw, [1.108, hinge, z], 1.594, 0.119, 0.133, helve)
  for (const x of [-0.432, 0.558, 1.42, 2.269]) {
    box(draw, [x, hinge, z], 0.04, 0.125, 0.143, hammer)
    box(draw, [x, hinge, z + 0.143], 0.026, 0.026, 0.018, hammer, tau / 8)
  }
  box(draw, [2.598, hinge, z], 0.241, 0.302, 0.214, hammer)
  for (const d of sides) {
    box(draw, [2.598, hinge + d * 0.166, z], 0.258, 0.037, 0.225, hammer)
    box(draw, [2.598, hinge, z + d * 0.212], 0.082, 0.082, 0.034, hammer, tau / 8)
  }
  block(2.598, z, 0.181, 0.169, hinge - 0.386, hinge - 0.291, hammer, 1, 0.241, 0.214)
  block(2.598, z, 0.372, 0.341, level + 0.085, hinge - 0.566, iron, 1, 0.254, 0.232)
  block(2.598, z, 0.254, 0.232, hinge - 0.566, hinge - 0.478, iron, 1, 0.303, 0.259)
  block(2.598, z, 0.381, 0.264, hinge - 0.478, hinge - 0.423, iron)
  block(2.598, z, 0.295, 0.091, hinge - 0.423, hinge - 0.386, coal)
  for (let i = 0; i < 7; i++) {
    const x = i * 0.591 - 0.564
    block(x, -1.094, 0.221, 0.046, level - 0.217, level + 0.078, granite, 0.81)
    box(draw, [x, level - 0.061, -1.047], 0.048, 0.048, 0.017, bronze, tau / 8)
  }
}
