import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Finish, Point, Triangle } from '@waterfallsim/studio/graphics/architecture'
import type { bankBlades } from '@waterfallsim/studio/graphics/blades'

type Variety = Exclude<Settings['hempForm'], 'Classic fans'>
type Blade = ReturnType<typeof bankBlades>['blade']
type Shape = {
  height: number
  scatter: number
  start: number
  reach: number
  branches: number
  crown: number
  width: number
  length: number
  flower: number
  radius: number
  leaf: Point
  plum: number
  frost: number
}

// Local art directions. The scene still owns root sites, density, wind,
// scale, maturity, lighting and camera. Only the topology varies per form.
const shapes: Record<Variety, Shape> = {
  'Regular hemp': {
    height: 1.55,
    scatter: 0.83,
    start: 0.2,
    reach: 0.32,
    branches: 4,
    crown: 0.62,
    width: 0.031,
    length: 0.35,
    flower: 0.15,
    radius: 0.052,
    leaf: [0.95, 1.04, 1.03],
    plum: 0,
    frost: 0.61,
  },
  'Low screen of green': {
    height: 0.68,
    scatter: 0.08,
    start: 0.26,
    reach: 0.55,
    branches: 6,
    crown: 0.97,
    width: 0.031,
    length: 0.31,
    flower: 0.16,
    radius: 0.066,
    leaf: [0.87, 1.03, 0.8],
    plum: 0.04,
    frost: 0.82,
  },
  'Tall stand': {
    height: 2.77,
    scatter: 0.95,
    start: 0.38,
    reach: 0.26,
    branches: 4,
    crown: 0.65,
    width: 0.03,
    length: 0.41,
    flower: 0.22,
    radius: 0.058,
    leaf: [1.23, 1.05, 0.85],
    plum: 0,
    frost: 0.72,
  },
  'Northern Lights': {
    height: 1.32,
    scatter: 0.48,
    start: 0.19,
    reach: 0.39,
    branches: 5,
    crown: 0.69,
    width: 0.035,
    length: 0.37,
    flower: 0.245,
    radius: 0.081,
    leaf: [0.61, 0.77, 1.5],
    plum: 0.43,
    frost: 1.31,
  },
  Indica: {
    height: 0.99,
    scatter: 0.36,
    start: 0.14,
    reach: 0.42,
    branches: 6,
    crown: 0.73,
    width: 0.043,
    length: 0.34,
    flower: 0.185,
    radius: 0.085,
    leaf: [0.54, 0.76, 1.2],
    plum: 0.19,
    frost: 1,
  },
  Sativa: {
    height: 1.98,
    scatter: 0.73,
    start: 0.22,
    reach: 0.34,
    branches: 5,
    crown: 0.56,
    width: 0.026,
    length: 0.43,
    flower: 0.285,
    radius: 0.058,
    leaf: [1.29, 1.08, 0.85],
    plum: 0.035,
    frost: 0.88,
  },
}

// Reuse the same silhouettes in the Growroom illustrations.
export { shapes as hempShapes }

export function hempUniforms(s: Settings) {
  if (s.hempForm === 'Classic fans') return [0, 0, 0, 0, 1, 1, 1, 0]
  const { leaf, plum, frost } = shapes[s.hempForm]
  const gold = Math.max(0, -s.hempTint / 100)
  const violet = Math.max(0, s.hempTint / 100)
  return [
    s.hempWidth,
    s.hempFlower / 100,
    s.hempResin * frost,
    s.hempFiber,
    leaf[0] * (1 + gold * 1.25 + violet * 0.6),
    leaf[1] * (1 - violet * 0.38),
    leaf[2] * (1 + violet * 1.53 - gold * 0.32),
    plum * (1 - gold) + (1 - plum) * violet,
  ]
}

const turn = Math.PI * 2
const spiral = 2.399963
const section = (sides: number) =>
  Array.from({ length: sides }, (_, j) => {
    const theta = (turn * j) / sides
    return { theta, c: Math.cos(theta), s: Math.sin(theta) }
  })
const stemRings = { 3: section(3), 6: section(6) }
const step = (p: Point, angle: number, reach: number, rise: number): Point => [
  p[0] + Math.cos(angle) * reach,
  p[1] + rise,
  p[2] + Math.sin(angle) * reach,
]

// Reserve bit 23 for the flowers. Bits 21 and 22 distinguish bract folds,
// their lit shoulders, filaments and small leaves. The rest carry offsets
// from the branch tip in seven bits per axis. At full size the positions
// retain the complete floating-point silhouette, even for hair-thin tips.
function flower(
  tip: Point,
  mat: number,
  height: number,
  radius: number,
  angle: number,
  central: boolean,
  preview: boolean,
  tri: Triangle<Finish>,
) {
  const finish: Point = [0, 0, 0]
  const encode = (p: Point, part: number) =>
    (1 << 23) |
    (part << 21) |
    ((64 + Math.round((p[0] - tip[0]) * 288)) << 14) |
    ((35 + Math.round((p[1] - tip[1]) * 240)) << 7) |
    (64 + Math.round((p[2] - tip[2]) * 288))
  function face(a: Point, b: Point, c: Point, part = 0, end = part, edge = end) {
    finish[0] = encode(a, part)
    finish[1] = encode(b, end)
    finish[2] = encode(c, edge)
    tri(a, b, c, mat, finish)
  }
  // Staggered rings of swollen and recessed bracts form a single, closed
  // surface. Silhouettes and filament bases stay connected at every size.
  const length = height * (0.995 + 0.063 * Math.cos(3 * angle))
  const centre = (t: number) =>
    step(tip, angle + 0.49 * Math.sin(t * 8.1 + angle), radius * t * t * 0.31, t * length)
  const sides = preview ? (central ? 6 : 4) : central ? 12 : 6
  const layers = preview ? 5 : central ? 15 : 8
  let last: Point[] = []
  let shades: number[] = []
  for (let i = 0; i <= layers; i++) {
    const t = i / layers
    const pos = centre(t)
    const band =
      radius *
      Math.sin(Math.PI * t) ** 0.51 *
      (0.91 - 0.36 * t + 0.055 * Math.sin(18 * t + angle) + 0.033 * Math.sin(32 * t - angle))
    const ring: Point[] = []
    const raised: number[] = []
    for (let j = 0; j < sides; j++) {
      const a = angle + (turn * (j + 0.36 * i + 0.136 * Math.sin(i * 4.72 + j * 1.92))) / sides
      const curl = 0.093 * Math.cos(1.98 * a + 8 * t) + 0.062 * Math.sin(a * 3.34 + i * 1.13)
      const shoulder = (i + 2 * j) % 3 === 0
      const rise = ((0.24 * Math.sin(7.1 * a + i) + (shoulder ? 0.15 : -0.04)) * length) / layers
      const p = i === 0 || i === layers ? pos : step(pos, a, band * ((shoulder ? 1.07 : 0.9) + curl), rise)
      ring.push(p)
      raised.push(i === layers ? 1 : +(i > 0 && ((preview && shoulder) || curl > 0.13)))
    }
    if (i)
      for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides
        if (!preview && i > 1 && i < layers && (i + 2 * j) % 3 === 0) {
          // Split a single face around a lifted point. Its neighbours keep
          // their exact shared edges as the cluster opens in the shader.
          const a = angle + (turn * (j + 0.36 * i + 0.21 * Math.sin(1.97 * j + i))) / sides
          const crest = step(ring[j]!, a, radius * (0.117 + 0.058 * Math.cos(5 * a)), length * 0.015)
          face(last[j]!, last[k]!, crest, shades[j], shades[k], 1)
          face(last[k]!, ring[j]!, crest, shades[k], raised[j], 1)
          face(ring[j]!, last[j]!, crest, raised[j], shades[j], 1)
          const reach = (0.012 + 0.097 * radius) * (1.08 - 0.2 * t)
          filament(crest, a, reach, i % 2 ? -1 : 1)
          if (central && j < 3 && i % 2 === 0) filament(crest, a, reach * 0.78, -1)
        } else if (i > 1) face(last[j]!, last[k]!, ring[j]!, shades[j], shades[k], raised[j])
        if (i < layers) face(last[k]!, ring[k]!, ring[j]!, shades[k], raised[k], raised[j])
      }
    last = ring
    shades = raised
  }

  // Three parity bits give the little sugar leaves a station and side.
  // Rounding to the nearest matching offset retains their branch anchor
  // to within 4.2 mm per axis at minimum fullness. All corners of a shared
  // edge use the same code, so live movement cannot split the seam.
  function leafCorner(p: Point, station: number, side: number) {
    const near = (v: number, bit: number) => 2 * Math.round((v - bit) * 0.5) + bit
    const x = near(64 + (p[0] - tip[0]) * 288, side)
    const y = near(35 + (p[1] - tip[1]) * 240, station >> 1)
    const z = near(64 + (p[2] - tip[2]) * 288, station & 1)
    return (7 << 21) | (x << 14) | (y << 7) | z
  }
  function smallLeaf(root: Point, a: number, t: number) {
    const l = (0.143 + 0.031 * Math.sin(2.6 * a)) * (1 - t * 0.48)
    const rise = 0.13 + 0.32 * Math.cos(2.45 * a) + 0.73 * t
    const roll = 0.12 * Math.sin(a * 6.1)
    const angle = a + 0.3 * Math.sin(4 * a)
    const arc = (u: number) => step(root, a + (angle - a) * u, l * u, l * (rise + 0.48 * (1 - u)) * u)
    const end = arc(1)
    const one = arc(preview ? 0.5 : 1 / 3)
    const left = step(one, a - 1.57, 0.158 * l, -l * roll)
    const right = step(one, a + 1.57, 0.158 * l, l * roll)
    const base = leafCorner(root, 0, 0)
    const b = leafCorner(left, 1, 0),
      c = leafCorner(right, 1, 1)
    const point = leafCorner(end, 3, 0)
    tri(root, left, right, mat, [base, b, c])
    if (preview) tri(left, end, right, mat, [b, point, c])
    else {
      const two = arc(2 / 3)
      const x = step(two, angle - 1.57, 0.131 * l, -0.34 * l * roll)
      const y = step(two, angle + 1.57, 0.131 * l, 0.34 * l * roll)
      const d = leafCorner(x, 2, 0),
        e = leafCorner(y, 2, 1)
      tri(left, x, right, mat, [b, d, c])
      tri(right, x, y, mat, [c, d, e])
      tri(x, end, y, mat, [d, point, e])
    }
  }
  function filament(fold: Point, a: number, scale: number, hand: number) {
    // Reinvest the two innermost triangles of each filament in its
    // supporting bract. Vary the bend and roll to catch edge light.
    const theta = a + hand * (0.64 + 0.52 * Math.sin(2.3 * a))
    const length = scale * (0.84 + 0.31 * Math.sin(a * 6.13 + hand))
    const bend = 0.6 * Math.cos(2.9 * a)
    const p = step(fold, theta, length * 0.56, length * 0.6)
    const end = step(p, theta + hand * 0.91, length * 0.57, length * (0.46 + bend))
    const side = theta + Math.PI / 2
    const start = step(fold, side, 0.0023, 0)
    const b = step(p, side + hand * 0.54, 0.00141, 0.00037)
    face(fold, start, b, 2)
    face(fold, b, p, 2)
    face(p, b, end, 2)
  }
  const count = preview ? 3 : central ? 22 : 7
  for (let i = 0; i < count; i++) {
    const a = angle + spiral * i + 0.19 * Math.sin(7.1 * i + angle)
    const t = ((i + 0.3) * 0.912) / count
    smallLeaf(centre(t), a, t)
  }
}

export function hempPlant(
  form: Variety,
  root: Point,
  mat: number,
  scale: number,
  rand: () => number,
  tri: Triangle<Finish>,
  blade: Blade,
  preview: boolean,
) {
  const shape = shapes[form]
  const height = shape.height + (scale - 1.42) * shape.scatter
  const phase = rand() * turn
  const screen = form === 'Low screen of green'
  const tierCount = 8

  // Tube rings meet the moving branch joints exactly, including preview.
  function stalk(joints: Point[], width: number, sides: 3 | 6, petiole?: number) {
    const main = joints[0] === root
    const taper = petiole === undefined ? 0.74 : 0.36
    let last: Point[] = []
    let codes: number[] = []
    for (let i = 0; i < joints.length; i++) {
      const station = i / (joints.length - 1)
      const before = joints[Math.max(0, i - 1)]!
      const after = joints[Math.min(i + 1, joints.length - 1)]!
      const dx = after[0] - before[0],
        dy = after[1] - before[1],
        dz = after[2] - before[2]
      const rise = petiole === undefined ? 0 : dy / Math.hypot(dx, dz)
      const base = main && i === 1
      const r = width * (main && i === 2 ? 1.08 : 1 - taper * station)
      const shade = main && i < 2 ? 16 : 21
      const code = (Math.round(24 * station) << 18) | (3 << 16) | shade
      const next: number[] = []
      const ring = stemRings[sides].map(({ theta, c, s }, j) => {
        // The five width bits are free on stems. Store the elevation
        // of the normal perpendicular to this joint's actual tangent.
        if (petiole !== undefined) {
          // Opposite ends of the same short tube share a tangent.
          if (i) next.push(codes[j]! | code)
          else {
            const azimuth = petiole + Math.atan2(c, -s * rise)
            const elevation = 16 + Math.round((15 * s) / Math.sqrt(1 + s * s * rise * rise))
            next.push(code | ((Math.round((64 * azimuth) / turn) & 63) << 10) | (elevation << 5))
          }
          return step(joints[i]!, petiole + Math.PI / 2, r * c, r * s)
        }
        const slope = base ? 0.48 : -(c * dx + s * dz) / Math.max(0.0001, dy)
        const elevation = 16 + Math.round((15 * slope) / Math.sqrt(1 + slope * slope))
        next.push(code | (Math.round((64 * j) / sides) << 10) | (elevation << 5))
        if (base) {
          const lobe = Math.cos(3 * theta + phase) + 0.37 * Math.sin(theta + phase)
          return step(joints[i]!, theta, width * (1.86 + 0.62 * lobe), -0.008 * lobe)
        }
        return step(joints[i]!, theta, r, 0)
      })
      if (i)
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides
          tri(last[j]!, ring[j]!, last[k]!, mat, [codes[j]!, next[j]!, codes[k]!])
          tri(ring[j]!, ring[k]!, last[k]!, mat, [next[j]!, next[k]!, codes[k]!])
        }
      last = ring
      codes = next
    }
  }

  // Each fan shares a petiole and a low, folded palm. Opposing leaves
  // spread in the fan's plane instead of stacking along the same axis.
  function fan(base: Point, a: number, t: number, side: boolean) {
    const length =
      shape.length * (1.21 - 0.32 * t) * (side ? 0.91 : t > 0.83 ? 0.83 : 1) * (1 + 0.08 * Math.sin(a * 2.46))
    const reach = length * (0.57 + 0.08 * Math.cos(a * 4.1))
    const lift = (0.16 + 0.16 * t + 0.18 * Math.sin(a * 3.21)) * reach
    const palm = step(base, a, reach, lift)
    const narrow = form === 'Sativa' || form === 'Tall stand'
    const blades = preview && t >= 0.6 ? 1 : preview || side ? 2 : narrow && t < 0.67 ? 4 : 3
    const incline = (screen ? -0.23 : -0.44) + 0.48 * t + 0.16 * Math.sin(9.5 * a)
    const lean = 0.29 * Math.sin(2 * a)
    const spread = 0.402 + (1.51 * shape.width) / shape.length
    stalk([base, palm], 0.0049, 3, a)
    for (let k = -blades; k <= blades; k++) {
      const fraction = Math.abs(k) / blades
      const ratio = (1 - 0.63 * fraction ** 1.49) * (1 + 0.034 * Math.sin(13 * a + k * 3.9))
      const l = length * ratio
      const turn = k * (spread + 0.051 * fraction + 0.018 * Math.sin(k + a))
      const segments = preview || side || fraction === 1 ? 4 : k === 0 ? 8 : 6
      const pitch = incline * Math.cos(turn) + lean * Math.sin(turn) - 0.11 * fraction
      const width = shape.width * ratio ** 0.79 * (side || t >= 0.83 ? 0.82 : 1)
      const axis = a + turn
      const bow = 0.6 + 0.16 * Math.sin(2 * axis)
      blade(palm, axis, l, l * pitch, width, mat, 1, bow * l, segments, true)
    }
  }

  const trunk = [root]
  for (let i = 0; i < tierCount; i++) {
    const t = i / (tierCount - 1)
    const level = shape.start + (1 - shape.start) * t
    const joint = step(root, phase + t * 1.5, level * level * 0.057, level * height)
    trunk.push(joint)
  }
  // The bank contact sits 74 mm above the shared anchor. Spread a
  // scalloped collar there and close it back into the buried stalk.
  const collar: Point = [root[0], root[1] + 0.075, root[2]]
  const neck: Point = [root[0], root[1] + Math.min(0.124, height * shape.start * 0.84), root[2]]
  stalk([root, collar, neck, ...trunk.slice(1)], 0.016, preview ? 3 : 6)
  for (let i = 0; i < tierCount; i++) fan(trunk[i + 1]!, phase + spiral * i, i / tierCount, false)
  fan(trunk[tierCount]!, phase + 0.94, 0.76, true)
  fan(trunk[tierCount - 1]!, phase - 1.42, 0.69, true)
  flower(trunk[tierCount]!, mat, shape.flower, shape.radius, phase, true, preview, tri)
  for (let i = 0; i < shape.branches; i++) {
    const t = i / shape.branches
    const a = phase + 1.26 + spiral * i
    const base = trunk[1 + Math.floor(t * 5)]!
    const length = shape.reach * (1 + 0.18 * Math.sin(a * 2.72)) * (screen ? 1 : 1 - 0.4 * t)
    const level = shape.crown + (1 - shape.crown) * t + (rand() - 0.5) * 0.09
    const lift = root[1] + height * level - base[1]
    const joints: [Point, Point, Point, Point] = [
      base,
      step(base, a, length * 0.49, lift * 0.21),
      step(base, a + 0.07, length * 0.85, lift * 0.59),
      step(base, a + 0.12, length, lift),
    ]
    stalk(joints, 0.008, 3)
    if (!preview && (i % 2 === 0 || shape.branches < 6)) fan(joints[1], a - 0.57, 0.44, true)
    if (!preview && shape.branches === 4) fan(joints[2], a + 2.13, 0.64, true)
    if (!preview) fan(joints[2], a + 0.49, 0.66, true)
    fan(joints[3], a - 0.28, 0.86, true)
    const size = screen ? 0.96 : 0.7 + 0.18 * t
    flower(joints[3], mat, shape.flower * size, shape.radius * size, a, false, preview, tri)
  }
}
