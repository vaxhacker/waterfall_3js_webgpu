import type { Settings } from '../sim/settings'
import type { Finish, Point, Triangle } from './architecture'
import type { bankBlades } from './blades'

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
    height: 1.55, scatter: 0.83, start: 0.2, reach: 0.32, branches: 4, crown: 0.62,
    width: 0.028, length: 0.35, flower: 0.15, radius: 0.052,
    leaf: [0.95, 1.04, 1.03], plum: 0, frost: 0.61,
  },
  'Low screen of green': {
    height: 0.68, scatter: 0.08, start: 0.26, reach: 0.55, branches: 6, crown: 0.97,
    width: 0.03, length: 0.31, flower: 0.16, radius: 0.066,
    leaf: [0.87, 1.03, 0.8], plum: 0.04, frost: 0.82,
  },
  'Tall stand': {
    height: 2.77, scatter: 0.95, start: 0.38, reach: 0.26, branches: 4, crown: 0.65,
    width: 0.026, length: 0.41, flower: 0.22, radius: 0.058,
    leaf: [1.23, 1.05, 0.85], plum: 0, frost: 0.72,
  },
  'Northern Lights': {
    height: 1.32, scatter: 0.48, start: 0.19, reach: 0.39, branches: 5, crown: 0.69,
    width: 0.035, length: 0.37, flower: 0.245, radius: 0.081,
    leaf: [0.61, 0.77, 1.5], plum: 0.43, frost: 1.31,
  },
  Indica: {
    height: 0.99, scatter: 0.36, start: 0.14, reach: 0.42, branches: 6, crown: 0.73,
    width: 0.043, length: 0.34, flower: 0.185, radius: 0.085,
    leaf: [0.54, 0.76, 1.2], plum: 0.19, frost: 1,
  },
  Sativa: {
    height: 1.98, scatter: 0.73, start: 0.22, reach: 0.34, branches: 5, crown: 0.56,
    width: 0.022, length: 0.43, flower: 0.285, radius: 0.058,
    leaf: [1.29, 1.08, 0.85], plum: 0.035, frost: 0.88,
  },
}

export function hempUniforms(s: Settings) {
  if (s.hempForm === 'Classic fans') return [0, 0, 0, 0, 1, 1, 1, 0]
  const { leaf, plum, frost } = shapes[s.hempForm]
  const gold = Math.max(0, -s.hempTint / 100)
  const violet = Math.max(0, s.hempTint / 100)
  return [
    s.hempWidth, s.hempFlower / 100, s.hempResin * frost, s.hempFiber,
    leaf[0] * (1 + gold * 1.25 + violet * 0.6),
    leaf[1] * (1 - violet * 0.38),
    leaf[2] * (1 + violet * 1.53 - gold * 0.32),
    plum * (1 - gold) + (1 - plum) * violet,
  ]
}

const turn = Math.PI * 2
const spiral = 2.399963
const step = (p: Point, angle: number, reach: number, rise: number): Point =>
  [p[0] + Math.cos(angle) * reach, p[1] + rise, p[2] + Math.sin(angle) * reach]

// Reserve bit 23 for the flowers. Bits 21 and 22 distinguish bract folds,
// their lit shoulders, filaments and small leaves. The rest carry offsets
// from the branch tip in seven bits per axis. At full size the positions
// retain the complete floating-point silhouette, even for hair-thin tips.
function flower(
  tip: Point, mat: number, height: number, radius: number, angle: number,
  central: boolean, preview: boolean, tri: Triangle<Finish>,
) {
  const finish: Point = [0, 0, 0]
  const encode = (p: Point, part: number) =>
    (1 << 23) | (part << 21) |
    ((64 + Math.round((p[0] - tip[0]) * 288)) << 14) |
    ((35 + Math.round((p[1] - tip[1]) * 240)) << 7) |
    (64 + Math.round((p[2] - tip[2]) * 288))
  function face(a: Point, b: Point, c: Point, part = 0, end = part, edge = end) {
    finish[0] = encode(a, part)
    finish[1] = encode(b, end)
    finish[2] = encode(c, edge)
    tri(a, b, c, mat, finish)
  }
  const centre = (t: number) => step(tip, angle, radius * t * t * 0.24, t * height)
  const span = (t: number) => radius * Math.sin(Math.PI * t) ** 0.52 * (0.99 - t * 0.5 + 0.1 * Math.sin(11 * t + angle))
  // A closed, slightly leaning core keeps the folds joined when backlit.
  const sides = preview ? 4 : central ? 6 : 5
  const layers = preview ? 3 : central ? 6 : 5
  let last: Point[] = []
  for (let i = 0; i <= layers; i++) {
    const t = i / layers
    const pos = centre(t)
    const band = span(t)
    const ring: Point[] = []
    for (let j = 0; j < sides; j++) {
      const theta = angle + j * turn / sides + t
      ring.push(step(pos, theta, band * (1 + 0.13 * Math.sin(3 * theta + i)), 0))
    }
    if (i) for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides
      if (i > 1) face(last[j]!, last[k]!, ring[j]!, 0, 1, 0)
      if (i < layers) face(ring[j]!, last[k]!, ring[k]!, 0, 1, 0)
    }
    last = ring
  }
  const count = preview ? (central ? 8 : 5) : central ? 29 : 14
  for (let i = 0; i < count; i++) {
    const a = angle + spiral * i + 0.19 * Math.sin(9.1 * i)
    const t = (i + 0.5) / count
    const level = 0.015 + t * 0.825
    const r = span(level + 0.09) * (1 + 0.16 * Math.sin(5.3 * a))
    const h = height * (0.23 - 0.068 * t) * (1 + 0.14 * Math.sin(2.7 * a))
    const root = step(centre(level), a, r * 0.47, 0)
    const middle = step(root, a, r * 0.33, h * 0.48)
    const left = step(middle, a - 1.76, r * 0.45, 0)
    const right = step(middle, a + 1.77, r * 0.43, h * 0.08)
    const fold = step(root, a, r * 0.63, h * 0.58)
    const end = step(root, a + 0.13, r * 0.48, h)
    face(root, left, fold, 0, 0, 1)
    face(root, fold, right, 0, 1, 0)
    face(left, end, fold, 0, 1)
    face(fold, end, right, 1, 1, 0)
    // Darker narrow leaves emerge between the folds, with long lower
    // leaves and short inward-curled ones toward the tip.
    if (i % (central ? 3 : 2) === 0 && t < 0.85) {
      const len = (1 - t * 0.57) * (0.137 + 0.013 * Math.sin(2.6 * a))
      const bend = -0.05 + 0.58 * Math.cos(2.45 * a) + 0.57 * t
      const base = step(root, a, r * 0.34, 0)
      const mid = step(base, a, len * 0.38, len * (0.17 + 0.49 * bend))
      const l = step(mid, a - 1.57, len * 0.16, -len * 0.07)
      const b = step(mid, a + 1.57, len * 0.16, len * 0.117)
      const point = step(base, a + 0.22, len, len * bend)
      face(root, l, b, 3)
      if (preview) face(l, point, b, 3)
      else {
        const nose = step(mid, a + 0.13, len * 0.29, len * bend * 0.19)
        const c = step(nose, a - 1.57, len * 0.093, 0)
        const d = step(nose, a + 1.57, len * 0.089, len * 0.058)
        face(l, c, b, 3)
        face(b, c, d, 3)
        face(c, point, d, 3)
      }
    }
    if (preview || i % 4 === 1) continue
    // Amber threads emerge in asymmetric pairs with individually curled tips.
    for (let j = 0; j <= i % 2; j++) {
      const curl = j ? 1 : -1
      const u = a + curl * (0.71 + 0.57 * Math.sin(a * 2))
      const elbow = step(fold, u, r * 0.2, h * (j ? 0.34 : 0.21))
      const point = step(elbow, u + curl * 1.13, r * 0.22, h * (j ? 0.09 : 0.21))
      const outer = step(fold, u + 1.37, 0.0029, 0)
      const inner = step(elbow, u + 1.37, 0.0022, 0)
      face(fold, outer, inner, 2)
      face(fold, inner, elbow, 2)
      face(elbow, inner, point, 2)
    }
  }
}

export function hempPlant(
  form: Variety, root: Point, mat: number, scale: number, rand: () => number,
  tri: Triangle<Finish>, blade: Blade, preview: boolean,
) {
  const shape = shapes[form]
  const height = shape.height + (scale - 1.42) * shape.scatter
  const phase = rand() * turn
  const screen = form === 'Low screen of green'
  const tierCount = 8

  // Tube rings meet the moving branch joints exactly, including preview.
  function stalk(joints: Point[], width: number, sides: number, petiole?: number) {
    let last: Point[] = []
    const code = (i: number, j: number) =>
      (Math.round(24 * i / (joints.length - 1)) << 18) + (3 << 16) +
      ((Math.round(64 * j / sides) & 63) << 10) + 21
    for (let i = 0; i < joints.length; i++) {
      const taper = petiole === undefined ? 0.74 : 0.36
      const r = width * (1 - taper * i / (joints.length - 1))
      const ring = Array.from({ length: sides }, (_, j) => {
        const theta = turn * j / sides
        // A flat petiole disappears edge-on and leaves a floating fan.
        if (petiole !== undefined)
          return step(joints[i]!, petiole + Math.PI / 2, r * Math.cos(theta), r * Math.sin(theta))
        return step(joints[i]!, theta, r, 0)
      })
      if (i) for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides
        const a = code(i - 1, j), b = code(i, j), c = code(i - 1, k)
        tri(last[j]!, ring[j]!, last[k]!, mat, [a, b, c])
        tri(ring[j]!, ring[k]!, last[k]!, mat, [b, code(i, k), c])
      }
      last = ring
    }
  }

  // Each fan shares a petiole and a low, folded palm. Opposing leaves
  // spread in the fan's plane instead of stacking along the same axis.
  function fan(base: Point, a: number, t: number, side: boolean) {
    const length = shape.length * (1.21 - 0.36 * t) * (side ? 0.88 : t > 0.83 ? 0.72 : 1) * (1 + 0.08 * Math.sin(a * 2.46))
    const reach = length * (0.57 + 0.08 * Math.cos(a * 4.1))
    const lift = (0.19 + 0.1 * t) * reach
    const palm = step(base, a, reach, lift)
    const blades = preview && t >= 0.6 ? 1 : preview || side || t >= 0.61 ? 2 : 3
    const incline = (screen ? -0.16 : -0.47) + 0.43 * t + 0.15 * Math.sin(9.5 * a)
    const lean = 0.36 * Math.sin(2 * a)
    stalk([base, palm], 0.0049, 3, a)
    for (let k = -blades; k <= blades; k++) {
      const ratio = 1 - 0.198 * Math.abs(k)
      const l = length * ratio
      const turn = k * (0.48 + 0.024 * Math.sin(3.1 * k + a))
      const segments = preview || (side && t >= 0.6) ? 4 : side ? 6 : t >= 0.45 ? 8 : 12
      blade(palm, a + turn, l, l * (incline + lean * Math.sin(turn)), shape.width * ratio * (side || t >= 0.83 ? 0.85 : 1),
        mat, 0.78 + 0.19 * Math.sin(a * 2 + k * 3) + 0.14 * t, 0.67 * l, segments, true)
    }
  }

  const trunk = [root]
  for (let i = 0; i < tierCount; i++) {
    const t = i / (tierCount - 1)
    const level = shape.start + (1 - shape.start) * t
    const joint = step(root, phase + t * 1.5, level * level * 0.057, level * height)
    trunk.push(joint)
  }
  stalk(trunk, 0.016, preview ? 3 : 6)
  for (let i = 0; i < tierCount; i++)
    fan(trunk[i + 1]!, phase + spiral * i, i / tierCount, false)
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
    const joints = [
      base,
      step(base, a, length * 0.49, lift * 0.21),
      step(base, a + 0.07, length * 0.85, lift * 0.59),
      step(base, a + 0.12, length, lift),
    ]
    stalk(joints, 0.008, 3)
    if (!preview && i % 2 === 0) fan(joints[1]!, a - 0.57, 0.44, true)
    if (!preview) fan(joints[2]!, a + 0.49, 0.66, true)
    fan(joints[3]!, a - 0.28, 0.86, true)
    const size = screen ? 0.96 : 0.7 + 0.18 * t
    flower(joints[3]!, mat, shape.flower * size, shape.radius * size, a, false, preview, tri)
  }
}
