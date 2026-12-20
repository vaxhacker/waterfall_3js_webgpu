import type { Settings } from '../sim/settings'
import type { Point } from './architecture'
import type { Yard } from './foundry'

// Dimensions in metres. Yard boxes take half extents. Only the footings
// participate in the pool raster, so the upper works can overhang the water.
const axis = -0.72
const sides = [-1, 1] as const
const footing = 0,
  concrete = 32,
  panel = 33,
  grate = 34,
  iron = 35,
  pipe = 36,
  steel = 37,
  paint = 38,
  cable = 39,
  loft = 41,
  tube = 44,
  pink = 45,
  lamp = 46,
  warning = 47,
  beacon = 48,
  screen = 49,
  screenB = 50,
  louvre = 53,
  rubber = 54,
  soffit = 55,
  train = 88,
  carriage = 89,
  bogie = 90,
  headlamp = 91,
  coping = 95,
  safety = 96,
  tape = 97

function handrail({ box, preview }: Yard, x: number, y: number, z: number, half: number, along: boolean) {
  const posts = Math.ceil((2 * half) / 1.45)
  for (let i = 0; i <= posts; i++) {
    const d = half * ((i * 2) / posts - 1)
    box(x + (along ? 0 : d), y + 0.5, z + (along ? d : 0), 0.026, 0.51, 0.026, iron)
  }
  for (const level of [0.51, 1.02]) {
    if (preview && level < 1) continue
    box(x, y + level, z, along ? 0.025 : half, 0.026, along ? half : 0.025, level > 1 ? steel : iron)
  }
}

// Inspection staff stand on the service deck. Keep the helmet and retro-
// reflective shoulder band large enough to survive the low detail pass.
function operator({ box, rod, preview }: Yard, x: number, y: number, z: number, side: number) {
  const at = (u: number, h: number, d = 0): Point => [x + side * u, y + h, z + d]
  for (const k of sides) {
    const foot = at(0.049 * k, 0.094, 0.14 * k)
    box(...foot, 0.152, 0.09, 0.074, rubber)
    const knee = at(-0.053, 0.57, k * 0.097)
    rod(foot, knee, 0.071, iron, 6)
    rod(knee, at(0.042, 0.915, k * 0.09), 0.094, iron, 6)
    const elbow = at(0.02, 1.117, k * 0.229)
    rod(at(0.039, 1.361, k * 0.186), elbow, 0.079, safety, 6)
    if (!preview) rod(at(0.029, 1.273, k * 0.202), at(0.026, 1.224, k * 0.211), 0.084, tape, 6)
    rod(elbow, at(-0.223, 1.126, 0.093 * k), 0.068, iron, 6, true)
  }
  box(...at(0.025, 1.157), 0.139, 0.274, 0.174, safety, 0.112, 0.21)
  box(...at(0.018, 1.196), 0.14, 0.034, 0.202, tape)
  box(...at(0.19, 1.17), 0.061, 0.196, 0.128, iron)
  rod(at(0, 1.386), at(-0.043, 1.627), 0.117, rubber, 8, true)
  rod(at(-0.034, 1.609), at(-0.043, 1.728), 0.148, safety, 8, true)
  rod(at(-0.061, 1.589), at(-0.061, 1.621), 0.157, steel, 8)
  if (!preview) box(...at(-0.163, 1.547), 0.023, 0.038, 0.096, tube)
}

// The short feeder starts 2.49 m behind the crest. Enclose that edge
// inside a dark intake and leave the approach unobstructed for a live river.
function gatehouse(yard: Yard, s: Settings) {
  const { box, rod, light, preview } = yard
  const lift = 6.48 + s.citySluice
  const deck = lift + 1.03
  const depth = -s.depth - 0.3
  const extent = s.cityChannel + 2.42
  box(axis, (6.18 + depth) / 2, -5.57, extent, (6.18 - depth) / 2, 2.29, footing)
  box(axis, 3.1, -3.341, 2.72, 3.2, 0.105, panel)
  box(axis, 6.295, -3.63, 2.72, 0.119, 0.39, iron)
  box(axis, 6.417, -3.284, 2.75, 0.024, 0.103, steel)
  box(axis, 6.156, -3.291, 2.47, 0.042, 0.036, soffit)
  if (!s.riverEnabled) {
    box(axis, 6.19, -4.72, 2.73, 0.037, 1.51, iron)
    box(axis, (deck + 6.09) / 2, -5.73, 2.86, (deck - 6.09) / 2, 0.26, rubber)
    box(axis, deck - 0.14, -4.56, 2.82, 0.13, 1.19, iron)
    // A backlit debris screen gives the opening depth above the water.
    box(axis, 6.57, -5.392, 1.89, 0.061, 0.048, soffit)
    for (let j = -7; j <= 7; j++) {
      box(axis + 0.259 * j, (deck + 6.21) * 0.5, -5.239, 0.028, (deck - 6.21) * 0.5, 0.048, iron)
    }
  }
  for (let i = -3; i <= 3; i++) {
    box(axis + i * 0.68, 3.06, -3.239, 0.049, 3.11, 0.051, iron)
    if (!preview) box(axis + i * 0.68, 1.21, -3.163, 0.079, 0.058, 0.036, pipe)
  }
  for (const y of [0.46, 2.37, 4.28]) box(axis, y, -3.196, 2.33, 0.043, 0.031, iron)
  // Counterbalanced leaf, stiffening ribs and paired hydraulic rams.
  box(axis, lift + 0.372, -3.98, 2.53, 0.37, 0.135, panel)
  box(axis, lift + 0.078, -3.818, 2.53, 0.08, 0.069, iron)
  box(axis, lift + 0.647, -3.805, 2.53, 0.069, 0.053, steel)
  for (let j = -3; j <= 3; j++) box(axis + j * 0.71, lift + 0.355, -3.782, 0.028, 0.28, 0.064, iron)
  for (const side of sides) {
    const local = (u: number) => axis + side * u
    const lampColor = side < 0 ? tube : pink
    const jamb = local(2.56)
    const wall = local(s.cityChannel)
    const half = (extent - 2.37) * 0.5
    const body = local(2.37 + half)
    box(body, 3, -3.44, half, 3.34, 0.51, concrete)
    box(body, (deck + 5.84) / 2, -4.53, half, (deck - 5.84) / 2, 1.27, panel)
    // Normalized edging shares channelSection with the live lip width.
    box(1.18 * side, 0.106, 0.49, 0.124, 0.312, 0.51, coping)
    box(jamb, (deck - 0.27) / 2, -2.9, 0.429, (deck + 0.27) / 2, 0.419, concrete, 0.342, 0.286)
    box(jamb, deck - 0.048, -2.85, 0.455, 0.138, 0.451, iron)
    box(jamb, 3.24, -2.44, 0.284, 2.93, 0.123, iron)
    box(jamb, 3.13, -2.28, 0.194, 2.49, 0.057, rubber)
    light(jamb, 3.15, -2.215, 0.053, 2.39, lampColor)
    for (const k of sides) box(jamb + 0.235 * k, 3.21, -2.298, 0.033, 2.83, 0.051, steel)
    for (let j = 0; j < 7; j++) {
      const y = 0.54 + j * 0.843
      box(jamb, y, -2.199, 0.291, 0.046, 0.064, pipe)
      if (!preview) {
        box(jamb + side * 0.233, y, -2.121, 0.042, 0.042, 0.018, steel)
        box(jamb - side * 0.229, y, -2.12, 0.041, 0.043, 0.017, steel)
      }
    }
    box(jamb, 6.869, -2.451, 0.312, 0.602, 0.127, panel)
    light(jamb, 6.79, -2.27, 0.099, 0.241, warning)
    const ram = local(1.57)
    rod([ram, lift + 0.211, -3.643], [ram, deck + 0.13, -3.643], 0.081, steel, 8)
    rod([ram, lift + 0.436, -3.643], [ram, deck - 0.131, -3.643], 0.141, pipe, 10, true)
    box(ram, lift + 0.28, -3.637, 0.123, 0.092, 0.148, iron)
    light(local(0.804), lift + 0.053, -3.721, 0.594, 0.036, lampColor)
    box(local(1.986), lift + 0.075, -3.712, 0.411, 0.081, 0.054, paint)
    // The split spillway walks return into the side galleries.
    const reach = (s.cityChannel - 2.65) * 0.5 + 0.68
    box(local(2.37 + reach), 6.096, -2.477, reach, 0.113, 0.659, grate)
    handrail(yard, local(2.62 + reach), 6.206, -1.892, reach - 0.233, false)
    const rear = wall + side * 0.37
    const top = lift + 2.2 + side * 0.48
    const stack = (h: number): Point => [rear, h, -4.41]
    // Join the stack to the boiler room under the deck.
    rod(stack(deck - 0.36), stack(deck + 0.216), 0.422, iron, 12, true)
    rod(stack(deck + 0.148), stack(deck + 0.204), 0.439, steel, 12)
    rod(stack(deck - 0.23), stack(top - 0.06), 0.337, pipe, preview ? 9 : 15)
    rod(stack(top - 0.45), stack(top - 0.248), 0.367, lampColor, 12)
    rod(stack(top - 0.245), stack(top), 0.397, iron, 12, true)
    rod(stack(top), stack(top + 0.013), 0.304, rubber, 12, true)
    box(rear + side * 0.59, deck + 0.495, -4.51, 0.328, 0.497, 0.486, louvre)
    // One short ladder bridges the gap from the inspection walk.
    const rungs = Math.ceil((deck - 6.21) / 0.31)
    const climb = local(3.203)
    for (const k of sides)
      box(climb + k * 0.231, (deck + 6.788) * 0.5, -2.666, 0.024, (deck - 5.622) * 0.5, 0.035, steel)
    for (let step = 0; step < rungs; step++)
      box(climb, 6.307 + (step * (deck - 6.255)) / rungs, -2.65, 0.243, 0.021, 0.031, steel)
  }
  box(axis, deck - 0.131, -3.314, extent, 0.131, 0.779, iron)
  box(axis, deck - 0.151, -2.523, 2.23, 0.12, 0.057, panel)
  box(axis, deck - 0.261, -2.453, 2.13, 0.032, 0.067, steel)
  handrail(yard, axis, deck, -2.609, 2.886, false)
  if (s.cityWorks > 0.82) operator(yard, axis + 1.79, deck, -3.015, 1)
}

function mains({ rod, box, preview }: Yard, s: Settings, side: number) {
  const n = Math.round(s.cityPipes)
  if (!n) return
  const deck = 7.51 + s.citySluice
  for (let i = 0; i < n; i++) {
    const x = axis + side * (3.227 + i * 0.404)
    const radius = i % 2 ? 0.117 : 0.168
    const top = 5.55 - 0.283 * i
    const at = (y: number, z = -2.044): Point => [x, y, z]
    rod(at(-0.29), at(top - 0.34), radius, pipe, preview ? 6 : 10)
    // Tangent quadrants turn the service feeds into the pump room.
    const arc = (u: number) =>
      at(top - 0.34 + 0.34 * Math.sin((u * Math.PI) / 2), -2.384 + 0.34 * Math.cos((u * Math.PI) / 2))
    const count = preview ? 3 : 6
    for (let j = 0; j < count; j++) rod(arc(j / count), arc((j + 1) / count), radius, pipe, preview ? 6 : 10)
    rod(arc(1), at(top, -3.04), radius, pipe, preview ? 6 : 10)
    for (const y of [0.45, 1.86, 3.36, top - 0.57]) {
      rod(at(y - 0.06), at(y + 0.06), radius + 0.034, steel, 8, true)
    }
    if (i === 0) {
      // A short spindle couples the isolating wheel to the largest riser.
      const center: Point = [x, 2.51, -1.51]
      rod(at(2.51), center, 0.079, steel, 8, true)
      const p = (u: number): Point => [x + 0.312 * Math.cos(u), 2.51 + 0.312 * Math.sin(u), -1.507]
      const sections = preview ? 8 : 16
      for (let j = 0; j < sections; j++) {
        const angle = (j * 2 * Math.PI) / sections
        const point = p(angle)
        rod(point, p(((j + 1) * 2 * Math.PI) / sections), 0.035, pipe, 5)
        if (j % (sections / 4) === 0) rod(center, point, 0.024, steel, 4)
      }
    }
    if (!preview) {
      rod(at(top, -2.85), at(top, -2.742), radius + 0.054, paint, 10, true)
      rod(at(0.58), at(0.78), radius + 0.011, iron, 8)
    }
  }
  for (const h of [0.45, 1.86, 3.36]) {
    const mid = axis + side * (3.228 + (n - 1) * 0.202)
    box(mid, h, -1.813, n * 0.207, 0.054, 0.051, iron)
    for (const edge of sides) box(mid + edge * (n * 0.206), h, -2.386, 0.042, 0.047, 0.566, iron)
  }
  const x = axis + side * (s.cityChannel + 1.05)
  box(x, deck + 0.041, -3.285, 0.96, 0.088, 0.521, grate)
  box(x, deck + 0.537, -3.061, 0.54, 0.41, 0.387, louvre)
  box(x, deck + 0.984, -3.061, 0.567, 0.059, 0.397, steel)
}

// Each outlet borrows the simulation's pipe axis. A tank above the roofs
// bears on two trestles. Lower mains enter a recessed pump room instead.
function discharge(yard: Yard, s: Settings, side: number, z: number, roof: number) {
  const { box, rod, preview } = yard
  const wall = axis + side * s.cityChannel
  const at = (d: number) => wall + side * d
  const height = s.outfallHeight
  const r = 0.5 * s.outfallWidth
  const under = height - r - 0.113
  const high = height - r > roof + 0.28
  const lampColor = side === -1 ? tube : pink
  const support = at(2.49)
  const center = (h: number): Point => [support, h, z]
  box(at(0.824), under, z, 1.001, 0.098, r + 0.182, iron)
  box(at(0.791), under + 0.095, z, 0.925, 0.034, r + 0.162, panel)
  box(at(-0.188), under, z, 0.041, 0.072, r + 0.169, paint)
  box(at(-0.183), height + r + 0.11, z, 0.091, 0.072, 0.131, warning)
  // Inspection ring behind the bolted flange and a pressure gauge.
  rod([at(-0.435), height, z], [at(-0.368), height, z], r + 0.061, lampColor, preview ? 10 : 18, true)
  const gauge = at(0.258)
  const dial = height + r + 0.29
  rod([gauge, height + r, z], [gauge, dial, z], 0.046, steel, 6)
  rod([gauge, dial, z - 0.092], [gauge, dial, z + 0.084], 0.167, iron, 12, true)
  rod([gauge, dial, z + 0.085], [gauge, dial, z + 0.091], 0.131, lamp, 12, true)
  if (!preview)
    rod([gauge, dial, z + 0.102], [gauge + 0.055, dial + 0.087, z + 0.102], 0.017, rubber, 5, true)
  for (const k of sides) {
    const leg = z + k * (r + 0.13)
    if (under > 0.67)
      rod([at(-0.07), under - 0.037, leg], [at(1.16), Math.max(0.32, under - 0.88), leg], 0.058, steel, 5)
    box(at(0.59), under - 0.078, leg, 0.752, 0.081, 0.051, pipe)
  }
  if (!high) {
    // A near-roof outlet may project through the slab as its elevation
    // changes. Enclose the exposed rear joint in a raised valve chest.
    if (height + r + 0.091 > roof) {
      const half = (height + r + 0.29 - roof) / 2
      box(support, roof + half, z, 0.782, half, r + 0.178, panel)
      box(support, roof + half * 2, z, 0.842, 0.065, r + 0.216, iron)
    }
    return
  }
  const level = Math.max(roof + 0.16, height - r - 1.31)
  const tall = height - roof > 2.4
  const h = height + r + (tall ? 2.27 : 1.57)
  const starter = level - 0.167
  if (starter > roof) {
    const bays = Math.max(1, Math.ceil((starter - roof) / 2.42))
    for (const k of sides) {
      const face = z + 0.779 * k
      for (const post of [0.264, 1.73, 3.27]) {
        box(at(post), (starter + roof) / 2, face, 0.112, (starter - roof) / 2, 0.102, iron)
        box(at(post), roof + 0.119, face, 0.204, 0.142, 0.2, steel)
      }
      for (let bay = 0; bay < bays; bay++) {
        const y = roof + ((starter - roof) * bay) / bays
        const next = roof + ((starter - roof) * (bay + 1)) / bays
        box(at(1.774), y, face, 1.638, 0.104, 0.125, iron)
        for (const dx of [0, 1.49]) {
          rod([at(0.26 + dx), y, face], [at(1.744 + dx), next, face], 0.072, steel, 4)
          if (!preview) rod([at(0.26 + dx), next, face], [at(1.744 + dx), y, face], 0.06, pipe, 4)
        }
      }
    }
    rod([at(1.11), roof - 0.08, z], [at(1.11), under, z], 0.227, pipe, 10)
    rod([at(1.11), under - 0.21, z], [at(1.11), under + 0.08, z], 0.276, steel, 10, true)
  }
  box(at(1.896), level - 0.116, z, 1.918, 0.117, 1.024, iron)
  box(at(1.897), level - 0.132, z + 1.022, 1.851, 0.063, 0.029, steel)
  box(at(0.633), level - 0.134, z + 1.071, 0.373, 0.054, 0.028, lampColor)
  box(at(1.31), under - 0.158, z, 0.894, 0.075, r + 0.15, iron)
  if (under - level > 0.14) {
    for (const k of sides)
      box(at(0.637), (level + under) / 2, z + k * (r + 0.129), 0.084, (under - level) / 2, 0.074, iron)
  }
  // A ribbed pressure vessel on its own plinth. Single vats have room
  // for a larger diameter and a walk around the tapering shoulder.
  const n = preview ? 12 : 20
  const width = tall && s.outfallCount <= 2 ? 1.254 : 0.881
  const cover = h - (tall ? 0.728 : 0.461)
  const shell = (y: number, radius: number, j: number): Point => [
    support + Math.sin((j * 2 * Math.PI) / n) * width * radius,
    y,
    z + Math.cos((j * 2 * Math.PI) / n) * width * radius,
  ]
  const profile = [
    [level, 0.79, iron],
    [level + 0.224, 1, panel],
    [cover, 1, pipe],
    [cover + 0.158, 0.947, panel],
    [h - 0.091, 0.64, steel],
    [h, 0.43, iron],
  ] as const
  for (const [i, [y, a, material]] of profile.entries()) {
    const next = profile[i + 1]
    if (!next) break
    const [v, b] = next
    for (let j = 0; j < n; j++) {
      yard.face(shell(y, a, j), shell(y, a, j + 1), shell(v, b, j + 1), shell(v, b, j), material)
      if (!preview && i === 1) rod(shell(y, 1, j), shell(v, 1, j), 0.039, iron, 5)
    }
  }
  rod(center(h - 0.049), center(h + 0.024), 0.53 * width, iron, n, true)
  for (const y of [level + 0.11, height + r + 0.202, cover])
    rod(center(y - 0.069), center(y + 0.069), width + 0.042, steel, n, true)
  rod(center(cover - 0.255), center(cover - 0.124), width + 0.022, lampColor, n)
  rod(center(h), center(h + 0.35), 0.217, iron, n, true)
  rod(center(h + 0.34), center(h + 0.471), 0.178, beacon, n, true)
  if (tall && s.outfallCount <= 2) {
    box(at(1.934), level - 0.154, z, 2.014, 0.121, width + 0.483, grate)
    handrail(yard, at(1.92), level, z + width + 0.41, 1.827, false)
    const y = cover - 0.5
    for (let j = 0; j < n; j++) {
      const a = shell(y, 1.16, j),
        b = shell(y, 1.16, j + 1)
      const c = shell(y + 0.576, 1.16, j),
        d = shell(y + 0.576, 1.16, j + 1)
      rod(a, b, 0.056, iron, 5)
      rod(c, d, 0.029, steel, 5)
      if (j % 2 === 0) {
        rod(a, c, 0.026, iron, 4)
        rod(shell(y, 0.976, j), a, 0.042, steel, 5)
      }
    }
    if (side === 1) operator(yard, at(0.69), level, z + 1.11, side)
  }
}

function gallery(yard: Yard, s: Settings, side: number) {
  const { box, rod, preview } = yard
  const edge = axis + side * s.cityChannel
  const x = (u: number) => edge + side * u
  const hue = side < 0 ? tube : pink
  const floor = 0.465
  const roof = floor + 6.09 * s.cityWorks
  const bottom = -s.depth - 0.28
  const last = Math.ceil((Math.round(s.outfallCount) - (side < 0 ? 0 : 1)) / 2)
  const rear = -3.8,
    front = 9.76
  const mid = (rear + front) / 2
  const half = (front - rear) / 2
  box(x(2.56), (bottom + 0.312) / 2, mid, 2.53, (0.312 - bottom) / 2, half, footing)
  box(x(2.555), -0.013, mid, 2.578, 0.369, half + 0.016, concrete)
  box(x(2.55), 0.389, mid, 2.625, 0.076, half + 0.048, grate)
  if (s.cityWorks > 0) {
    box(x(3.243), (roof + floor) / 2, mid, 1.981, (roof - floor) / 2, half, concrete)
    box(x(3.243), roof - 0.074, mid, 2.119, 0.087, half + 0.065, panel)
    const levels = Math.max(1, Math.floor((roof - floor) / 2.64))
    const spacing = (roof - floor) / levels
    for (let j = -1; j <= 4; j++) {
      const z = -0.27 + 2.18 * j
      const occupied = j >= 0 && j < last
      const anchor = z + 0.989
      box(x(1.182), (floor + roof) / 2, anchor, 0.146, (roof - floor) / 2, 0.093, panel)
      if (j < 4) {
        box(x(-0.081), 0.274, z, 0.044, 0.031, 0.84, hue)
        box(x(-0.114), 0.058, anchor, 0.099, 0.39, 0.135, rubber)
        box(x(-0.116), 0.441, anchor, 0.107, 0.06, 0.148, paint)
      }
      for (let l = 0; l < levels; l++) {
        const lower = floor + spacing * l
        const upper = lower + spacing
        const across = occupied && Math.abs(upper - s.outfallHeight) < 0.5 * s.outfallWidth + 0.268
        const room =
          occupied &&
          s.outfallHeight + 0.5 * s.outfallWidth > lower &&
          s.outfallHeight - 0.5 * s.outfallWidth < upper
        const left = z - 0.994,
          right = z + 0.994
        if (room) {
          box(x(1.189), (upper + lower) / 2, z, 0.121, spacing * 0.451, 0.898, iron)
          box(x(1.065), (upper + lower) / 2, z, 0.047, spacing * 0.411, 0.831, louvre)
        } else if (spacing > 2.23 && (j === 3 || (j === 1 && l === 0))) {
          // Recessed doors, wire glass and a warm lamp over the threshold.
          box(x(1.198), lower + 1.061, z, 0.081, 1.062, 0.57, iron)
          box(x(1.093), lower + 1.03, z, 0.043, 1.029, 0.451, panel)
          box(x(1.048), lower + 1.576, z, 0.014, 0.279, 0.366, rubber)
          box(x(1.027), lower + 1.572, z, 0.011, 0.223, 0.307, loft)
          box(x(1.012), lower + 1.054, z + 0.318, 0.046, 0.027, 0.101, steel)
          box(x(1.066), lower + 2.177, z, 0.18, 0.082, 0.428, iron)
          box(x(1.042), lower + 2.117, z, 0.136, 0.037, 0.314, lamp)
        } else if (spacing > 1.26) {
          const bay = (j + l + (side < 0 ? 0 : 1)) % 3
          const glass = upper - 0.875
          box(x(1.231), glass, z, 0.069, 0.491, 0.836, iron)
          box(x(1.163), glass, z, 0.027, 0.437, 0.743, bay === 1 ? louvre : loft)
          if (!preview) {
            for (const k of sides) box(x(1.089), glass, z + 0.456 * k, 0.054, 0.46, 0.032, steel)
            box(x(1.167), glass - 0.484, z, 0.233, 0.052, 0.874, panel)
          }
        }
        if (!across) {
          box(x(0.744), upper - 0.095, z, 0.593, 0.087, 1.09, grate)
          box(x(0.152), upper - 0.109, z, 0.087, 0.116, 1.091, iron)
          if ((j + 2 * l) % 3 !== 1) {
            box(x(0.194), upper - 0.192, z, 0.099, 0.041, 0.708, hue)
          } else box(x(0.051), upper - 0.103, z, 0.031, 0.077, 0.516, paint)
          if (spacing > 1.08)
            rod([x(0.274), upper - 0.184, anchor], [x(1.196), upper - 0.863, anchor], 0.078, iron, 4)
          if (
            !occupied ||
            s.outfallHeight + 0.5 * s.outfallWidth <= upper ||
            s.outfallHeight - 0.5 * s.outfallWidth > upper + 1.1
          )
            handrail(yard, x(0.181), upper, z, 1.088, true)
        }
        if (!preview) {
          for (const a of [left, right])
            box(x(1.063), (upper + lower) / 2, a, 0.053, spacing * 0.499, 0.025, steel)
        }
      }
    }
    if (roof > 2.92) {
      const z = 6.184
      const rows = Math.ceil((roof - floor) / 0.302)
      const center = x(0.684)
      for (const k of sides)
        box(center + 0.237 * k, (roof + floor) / 2 + 0.446, z, 0.026, (roof - floor) / 2 + 0.45, 0.036, steel)
      for (let j = 1; j <= rows; j++)
        box(center, floor + ((roof - floor) * j) / rows, z, 0.251, 0.025, 0.033, iron)
      box(center, roof - 0.094, z, 0.367, 0.093, 0.197, paint)
      if (last < 2) {
        box(x(2.35), roof + 0.36, 2.851, 1.041, 0.356, 0.937, louvre)
        box(x(2.35), roof + 0.781, 2.851, 1.083, 0.071, 0.985, panel)
        if (side < 0 && last === 1 && s.outfallHeight < roof - 1.1)
          operator(yard, x(0.673), roof, 1.475, side)
      }
    }
  } else if (last > 0) {
    // Free-standing drains still need a load path if the quays are lowered.
    box(x(2.41), 0.321, -0.27 + 1.09 * (last - 1), 1.43, 0.149, 1.09 * last, concrete)
  }
  for (let j = 0; j < last; j++) discharge(yard, s, side, -0.27 + j * 2.18, roof)
  if (s.cityWorks && last >= 2) {
    // A pair of supply mains and an inspection bridge return behind the
    // tanks. Each tee lies on its own outlet axis, even on an odd bank.
    const feed = roof + 0.74
    const count = Math.min(2, Math.max(1, Math.round(s.cityPipes)))
    box(x(4.38), roof + 0.09, mid, 0.746, 0.079, half, grate)
    handrail(yard, x(5.02), roof + 0.162, mid, half, true)
    for (let i = 0; i < count; i++) {
      const offset = 3.977 + 0.61 * i
      const p = (z: number): Point => [x(offset), feed, z]
      const r = i === 0 ? 0.236 : 0.169
      rod(p(-3.124), p(8.695), r, pipe, 10, true)
      rod(p(8.627), [x(offset), roof - 0.14, 8.627], r, pipe, 8, true)
      for (let j = 0; j < 6; j++) {
        const z = -2.15 + j * 1.984
        box(x(offset), feed - 0.337, z, 0.17, 0.29, 0.152, iron)
        rod(p(z - 0.069), p(z + 0.069), r + 0.065, j % 2 ? steel : paint, 10, true)
      }
    }
    for (let j = 0; j < last; j++) {
      const z = -0.27 + j * 2.18
      const y = Math.min(feed, s.outfallHeight)
      rod([x(2.49), y, z], [x(3.98), y, z], 0.159, pipe, 8, true)
      if (y < feed) rod([x(3.98), y, z], [x(3.98), feed, z], 0.157, pipe, 8, true)
      if (y < s.outfallHeight) rod([x(2.49), y, z], [x(2.49), s.outfallHeight, z], 0.162, pipe, 8, true)
    }
  }
}

// Paved yards replace the natural ridge. Keep both sides solid all
// the way to the downstream limit of the pressure grid. A low capping
// course lets a water-level camera pass the end of the tall galleries.
function banks(yard: Yard, s: Settings) {
  const { box, rod, preview } = yard
  const bed = -s.depth - 0.32
  const front = s.basin - 10
  const rear = -16
  box(axis, (bed + 0.11) * 0.5, -11.22, 9, (0.11 - bed) * 0.5, 5.16, footing)
  box(axis, 0.108, -11.23, 9.01, 0.058, 5.21, panel)
  // Keep the street visible beneath the skyline on a high oblique view.
  box(axis, -0.048, -73.9, 96, 0.111, 58.07, panel)
  for (const side of sides) {
    const x = (d: number) => axis + side * (s.cityChannel + d)
    const hue = side < 0 ? tube : pink
    const length = front - rear
    box(x(15.08), (bed + 0.11) * 0.5, rear + length * 0.5, 15, (0.11 - bed) * 0.5, length * 0.5, footing)
    box(x(45.08), 0.092, rear + length * 0.5, 45.026, 0.071, length * 0.5, panel)
    const mid = (9.76 + front) * 0.5
    const run = (front - 9.76) * 0.5
    box(x(1.96), 0.12, mid, 1.989, 0.265, run, concrete)
    box(x(1.96), 0.425, mid, 2.058, 0.04, run, grate)
    for (let j = 11.16; j < front - 0.9; j += 2.56) {
      box(x(0.03), 0.251, j, 0.079, 0.041, 1.12, hue)
      box(x(0.69), 0.741, j, 0.107, 0.276, 0.106, iron)
      box(x(0.69), 1.041, j, 0.089, 0.072, 0.091, lamp)
    }
    if (!s.cityWorks) continue
    // A distant compressor shed and heat exchangers at street scale.
    // Leave the near maintenance walk clear on both sides.
    for (let j = 0; j < 3; j++) {
      const z = -3.68 + 6.39 * j
      const h = 1.84 + 1.37 * s.cityWorks + 0.82 * ((j + (side > 0 ? 1 : 0)) % 3)
      const centre = x(9.29)
      box(centre, h * 0.5, z, 2.37, h * 0.5, 2.87, panel)
      box(centre, h + 0.06, z, 2.469, 0.093, 2.931, iron)
      box(x(6.921), h - 0.763, z, 0.101, 0.458, 2.49, loft)
      box(x(6.824), h - 0.185, z, 0.016, 0.041, 2.619, hue)
      for (const k of sides) {
        const p = (height: number): Point => [centre, height, z + 1.344 * k]
        const top = h + 0.98 + (j === 0 ? 2.18 * k + 2.49 : 0.13 * k)
        rod(p(h), p(top), 0.551, pipe, preview ? 6 : 10, true)
        rod(p(top - 0.24), p(top - 0.11), 0.638, steel, preview ? 6 : 10, true)
        rod(p(top), p(top + 0.012), 0.45, rubber, preview ? 6 : 10, true)
      }
    }
    // Fenced transformer yard behind the sheds. Keep it below the
    // railway and leave a service lane clear beside the gatehouse.
    if (!s.cityBridge || s.cityBridge > 4.2) {
      const yardX = x(8.78)
      box(yardX, 0.272, -10.66, 3.932, 0.134, 3.82, concrete)
      for (let j = -1; j <= 1; j++) {
        const tx = yardX + j * 2.47
        const y = 2.24 + 0.19 * j
        box(tx, (y + 0.39) / 2, -10.31, 0.875, (y - 0.39) / 2, 2.31, iron)
        box(tx, 1.31, -7.972, 0.796, 0.628, 0.052, louvre)
        box(tx, y, -10.31, 0.914, 0.074, 2.46, steel)
        for (const k of sides) {
          const u = tx + 0.51 * k
          rod([u, y, -9.31], [u, y + 0.732, -9.31], 0.097, pipe, 6, true)
          box(u, y + 0.77, -9.31, 0.101, 0.045, 0.102, j ? iron : lamp)
        }
      }
      handrail(yard, yardX, 0.405, -6.91, 3.856, false)
      handrail(yard, x(4.945), 0.405, -10.67, 3.764, true)
    }
  }
}

function signs({ box, rod, preview }: Yard, s: Settings, side: number) {
  const wall = axis + side * s.cityChannel
  const glow = side < 0 ? tube : pink
  for (let i = side < 0 ? 0 : 1; i < Math.round(s.citySigns); i += 2) {
    const row = Math.floor(i / 2)
    const z = 0.82 + 2.18 * row
    const x = wall - side * (0.504 + 0.089 * (row % 2))
    const y = 5.17 + Math.sin(i * 2.73) * 0.95 + 0.58 * row
    const w = 0.378 + 0.083 * (i % 3)
    const h = 1.196 + 0.183 * (i % 2)
    const mast = wall + side * 0.362
    box(mast, y * 0.5 + h * 0.51, z - 0.189, 0.069, y * 0.5 + h * 0.51, 0.086, iron)
    for (const k of sides) {
      box((x + mast) * 0.5, y + k * h * 0.69, z - 0.119, 0.51, 0.05, 0.091, steel)
      box(x + k * w, y, z, 0.033, h, 0.087, k === side ? glow : steel)
    }
    box(x, y, z, w + 0.063, h + 0.094, 0.094, iron)
    box(x, y, z + 0.124, w, h, 0.023, i % 3 === 0 ? screenB : screen)
    box(x + side * w, y, z + 0.158, 0.024, h, 0.038, glow)
    box(x, y - h, z + 0.141, w, 0.023, 0.026, glow)
    if (row === 0) {
      const end = wall + side * 0.544
      const support = 7.51 + s.citySluice
      for (let j = 0; j < (preview ? 1 : 3); j++) {
        const pt = (u: number): Point => [
          mast + (end - mast + 0.146 * j) * u,
          (y + h) * (1 - u) + support * u - 4 * u * (1 - u) * (0.772 + j * 0.238),
          z - 0.176 - u * 3.7,
        ]
        for (let k = 0; k < 9; k++) rod(pt(k / 9), pt((k + 1) / 9), 0.018, cable, 4)
      }
    }
  }
}

// Opposing trains run on physically separate decks. Use one transform
// per vehicle so their lights, wheelsets, shadows and reflections agree.
function rail(yard: Yard, s: Settings) {
  if (!s.cityBridge) return
  const { box, rod, light, preview } = yard
  const h = s.cityBridge
  for (const side of sides) {
    const x = axis + side * (s.cityChannel + 0.74)
    box(x, (h - 1.6) / 2, -10, 0.477, h * 0.5 + 0.8, 2.731, concrete)
    box(x, h - 0.879, -10, 0.53, 0.619, 2.79, panel, 1.73, 3.112)
    box(x, h - 0.195, -10, 1.873, 0.195, 3.133, iron)
    light(x, h - 0.844, -6.971, 0.146, 0.233, warning)
    const terminal = axis + side * 23.54
    box(terminal, (h + 2.6) / 2, -10, 5.42, (h + 3.48) / 2, 4.42, panel)
    box(terminal, h + 3.402, -10, 5.477, 0.112, 4.539, iron)
    box(terminal, h + 2.383, -5.612, 4.914, 0.495, 0.112, loft)
  }
  for (const line of sides) {
    const z = -10 + line * 1.53
    const front = z + 1.434
    box(axis, h - 0.168, z, 21, 0.159, 1.459, iron)
    box(axis, h - 0.359, front, 20.99, 0.074, 0.06, steel)
    box(axis, h - 0.121, front + 0.062, 20.99, 0.034, 0.039, line > 0 ? pink : tube)
    for (const edge of sides) box(axis, h + 0.044, z + edge * 0.689, 20.99, 0.071, 0.062, steel)
    if (line > 0) {
      for (let i = -6; i <= 6; i++) {
        const x = axis + i * 2.94
        box(x, h + 1.437, front, 0.057, 1.552, 0.07, iron)
        if (i % 2 === 0) box(x, h + 3.021, front, 0.064, 0.083, 0.076, beacon)
        if (i < 6) rod([x, h + 2.871, front], [x + 2.94, h + 2.871, front], 0.031, cable, 4)
      }
    }
    for (let j = -1; j <= 1; j++) {
      const x = 7.43 * j
      box(x, h + 1.301, z, 3.586, 0.926, 1.046, train, 3.456, 0.974)
      box(x, h + 2.246, z, 3.38, 0.106, 0.937, bogie, 3.206, 0.781)
      box(x, h + 1.524, z + 0.99, 3.26, 0.387, 0.058, carriage)
      box(x, h + 1.524, z - 0.99, 3.26, 0.387, 0.058, carriage)
      box(x, h + 0.473, z, 3.421, 0.13, 0.978, bogie)
      for (const k of sides) {
        box(x + k * 2.37, h + 0.279, z, 0.63, 0.176, 0.837, bogie)
        box(x + k * 1.91, h + 1.29, z + 1.047, 0.023, 0.881, 0.028, bogie)
        if (!preview) {
          box(x + k * 1.376, h + 2.41, z, 0.741, 0.082, 0.692, bogie)
          for (const wheel of sides) {
            const u = x + k * 2.37 + 0.36 * wheel
            rod([u, h + 0.349, z - 0.892], [u, h + 0.349, z + 0.892], 0.247, bogie, 8, true)
          }
        }
      }
      if (j < 1) box(x + 3.7, h + 1.26, z, 0.256, 0.74, 0.86, bogie)
      if (j) {
        box(x + j * 3.512, h + 1.541, z, 0.033, 0.369, 0.832, bogie)
        for (const edge of sides) box(x + j * 3.59, h + 0.766, z + edge * 0.688, 0.06, 0.081, 0.134, headlamp)
      }
    }
  }
}

export function floodworks(yard: Yard, s: Settings) {
  banks(yard, s)
  gatehouse(yard, s)
  rail(yard, s)
  for (const side of sides) {
    gallery(yard, s, side)
    mains(yard, s, side)
    signs(yard, s, side)
  }
}
