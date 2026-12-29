/**
 * The Basalt gorge formation: a high, hollow wall far behind, a pool at its
 * foot, and a lower wall in front whose two shoulders leave a narrow V for the
 * water. It is one land with one shape: no setting changes it.
 *
 * Places are laid out after Multnomah Falls, with x along the falls, y over the
 * lower pool and z toward the viewer. Water and rock read the same lines, so
 * the water lies on the stone. What stands on this land is in gorge-places.ts.
 */
import { machineExcavated } from '@waterfallsim/studio/scene/machine-presence'
import { rockNoise } from '@waterfallsim/studio/scene/rock-profile'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const hasGorge = (s: Pick<Settings, 'region'>) => s.region === 'Basalt gorge'
/** False where a city or a machine has taken the land away. */
export const gorgeLand = (s: Settings) => hasGorge(s) && !(s.cityBasin > 0 || s.citySluice > 0 || machineExcavated(s))

export interface Spot { x: number; y: number; z: number }

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
/** The trail, terrain cut and bridge use the same local coordinates. */
export const crossing = {
  x: -0.459459, y: 2.42, z: 2.15, ends: [-0.81, 1.14],
  crown: -0.045, open: 0.45,
} as const

/** Distance from the centre to the inner face of either bearing. */
export const seatAt = (s: Settings) => 0.556 - 0.102 * s.bridgeSeat
export const archRise = (s: Settings) => 0.141 * s.bridgeRise / 100

/** Two short sections of the trail. Keep the centre just under the concrete
 * until the last post, then turn into the bank. See the gravel in basalt-gorge.wgsl. */
export function approach(x: number, z: number) {
  const along = x - crossing.x, distance = Math.abs(along)
  const past = Math.max(0, distance - (along < 0 ? -crossing.ends[0] : crossing.ends[1]))
  const side = Math.abs(z - crossing.z + 0.58 * past * past)
  return smooth(0.54, 0.72, distance) * smooth(1.92, 1.57, distance) * smooth(0.23, 0.113, side)
}

/** The lower of two heights, rounded over `r` metres where they meet. */
const lower = (a: number, b: number, r: number) => {
  const h = Math.max(0, r - Math.abs(a - b))
  return Math.min(a, b) - (h * h) / (4 * r)
}

type Line = readonly (readonly [at: number, value: number])[]
/** A curve through the points that never swings past them. A mesh asks for the
 * same place a whole column long, so the last answer is kept. */
function curve(line: Line) {
  const n = line.length, xs = Float64Array.from(line, ([x]) => x), ys = Float64Array.from(line, ([, y]) => y)
  const pace = line.slice(1).map((_, i) => (ys[i + 1]! - ys[i]!) / (xs[i + 1]! - xs[i]!))
  const slope = Float64Array.from(line, (_, i) => {
    const a = pace[i - 1], b = pace[i]
    if (a === undefined || b === undefined) return a ?? b ?? 0
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  const value = (x: number) => {
    if (x <= xs[0]!) return ys[0]!
    if (x >= xs[n - 1]!) return ys[n - 1]!
    let i = 0
    while (xs[i + 1]! < x) i++
    const h = xs[i + 1]! - xs[i]!, t = (x - xs[i]!) / h, t2 = t * t, t3 = t2 * t
    return ys[i]! * (2 * t3 - 3 * t2 + 1) + h * slope[i]! * (t3 - 2 * t2 + t) + ys[i + 1]! * (3 * t2 - 2 * t3) + h * slope[i + 1]! * (t3 - t2)
  }
  let asked = NaN, answer = 0
  return (x: number) => {
    if (x !== asked) {
      answer = value(x)
      asked = x
    }
    return answer
  }
}

/** Metres along a line of the plan from its middle, so that rock keeps its size where the line turns. */
function lengthOf(line: (x: number) => number) {
  const step = 0.1, half = 200, table = new Float64Array(2 * half + 1)
  for (const way of [-1, 1]) for (let i = 1; i <= half; i++)
    table[half + way * i] = table[half + way * (i - 1)]! + way * Math.hypot(step, line(way * i * step) - line(way * (i - 1) * step))
  return (x: number) => {
    const u = x / step + half, i = clamp(Math.floor(u), 0, 2 * half - 1)
    return mix(table[i]!, table[i + 1]!, u - i)
  }
}

/** Broken rock: pieces of uneven size with flat faces, each leaning its own way
 * and stepping past the next, with a joint of this depth between them. Returns
 * about -0.8 to 0.8. */
function pieces(x: number, y: number, seed: number, joint = 0) {
  const cx = Math.floor(x), cy = Math.floor(y)
  let near = 9, next = 9, own = 0
  for (let i = cx - 1; i <= cx + 1; i++) for (let j = cy - 1; j <= cy + 1; j++) {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed, 1274126177)
    h = Math.imul(h ^ (h >>> 13), 1103515245)
    h ^= h >>> 16
    const dx = x - i - 0.05 - ((h & 255) / 255) * 0.9, dy = y - j - 0.05 - (((h >>> 8) & 255) / 255) * 0.9
    const d = (dx * dx + dy * dy) * (0.6 + 0.8 * (((h >>> 12) & 255) / 255))
    if (d >= next) continue
    if (d >= near) {
      next = d
      continue
    }
    next = near
    near = d
    own = ((h >>> 16) & 255) / 255 - 0.5 + 0.9 * dx * (((h >>> 20) & 15) / 15 - 0.5) + 0.9 * dy * (((h >>> 24) & 63) / 63 - 0.65)
  }
  return joint ? own - joint * (1 - smooth(0, 0.13, Math.sqrt(next) - Math.sqrt(near))) : own
}

const LIP_Z = -3.26, LIP_Y = 6.48
/** The height of the lower fall and the level of the pool between the two. */
export const lowerDrop = 1.65, upperLevel = 1.75
/** Where the lower fall leaves its lip and where it lands. */
export const lowerLipZ = 2.45, landingZ = 2.65
/** Every place moves aside by this much with each metre toward the viewer. The
 * landing of all falls lies at x -0.53, whatever the scene, and on the photographs
 * this one lies at -0.76. Seen from the front the land looks the same. */
export const LEAN = (0.76 - 0.53) / (landingZ - LIP_Z)
export const leaning = (z: number) => LEAN * (z - LIP_Z)

/** The shoulders where they stand highest against the wall behind. Its dip is the V. */
const shoulderLine = curve([
  [-110, 13], [-40, 12], [-14, 10.4], [-9, 8.2], [-6, 5.9], [-4.6, 4.7], [-4, 4.15], [-3.2, 3.6], [-2.3, 3.1], [-1.9, 2.72], [-1.5, 2.52], [-1.26, 2.43],
  [-1.12, 2.36], [-1.06, 2.25], [-1.01, 2.1], [-0.95, 1.95], [-0.89, 1.8], [-0.83, 1.69], [-0.76, 1.625], [-0.64, 1.61], [-0.52, 1.625], [-0.45, 1.69],
  [-0.39, 1.8], [-0.35, 1.95], [-0.3, 2.1], [-0.23, 2.27], [-0.15, 2.46], [0.1, 2.83], [0.4, 3], [1, 3.2], [1.8, 3.5], [3, 4], [4.6, 4.9], [6, 6.1], [9, 8.4], [14, 10.6], [40, 12], [110, 13],
])
/** How far forward that line lies: at the lip in the V, back on the shoulders. */
const shoulderZ = curve([[-1.6, 2], [-1.06, 2.17], [-0.86, 2.28], [-0.78, 2.36], [-0.5, 2.36], [-0.42, 2.28], [-0.23, 2.17], [0.3, 2]])
/** The foot of the lower wall on the pool, a cove with the fall in its middle. */
const coveLine = curve([
  [-110, 9], [-40, 8.6], [-20, 8], [-10, 7.2], [-6, 6.1], [-4.2, 5], [-2.8, 4.1], [-2.35, 3.8], [-1.9, 3.3], [-1.45, 2.9], [-1.05, 2.68], [-0.9, 2.6], [-0.64, 2.56],
  [-0.4, 2.6], [-0.3, 2.74], [0.16, 3.4], [0.78, 3.95], [1.6, 4.5], [2.6, 5], [4, 5.6], [6, 6.2], [10, 7.2], [20, 8], [40, 8.6], [110, 9],
])
/** The hollow wall behind, at the height of the lip. */
const wallLine = curve([
  [-110, 6], [-30, 5.4], [-13, 4.6], [-9, 3.4], [-7, 2.2], [-5.9, 1], [-5.2, -0.2], [-4.5, -1.1], [-3.7, -1.9], [-3, -2.5], [-2.2, -2.95], [-1.5, -3.2], [-0.72, -3.3],
  [0, -3.2], [0.8, -2.85], [1.5, -2.35], [2.2, -1.8], [3, -1], [3.8, -0.1], [4.6, 1], [5.6, 2.2], [7.5, 3.4], [12, 4.6], [30, 5.4], [110, 6],
])
/** The rim of that wall, with the small notch of the water. */
const rimLine = curve([
  [-110, 13], [-40, 12], [-14, 10.6], [-9, 9], [-6.5, 7.7], [-5, 7.05], [-4.2, 6.8], [-3.35, 6.65], [-2.5, 6.85], [-1.64, 6.68], [-1.1, 6.62], [-0.9, 6.58], [-0.82, 6.47], [-0.78, 6.44],
  [-0.66, 6.44], [-0.62, 6.47], [-0.54, 6.62], [-0.4, 6.74], [-0.1, 7.05], [0.37, 7.3], [0.86, 7.75], [1.3, 7.95], [2.65, 9.1], [4, 9.7], [7, 10.2], [15, 11], [40, 12], [110, 13],
])
/** How far the wall stands out at each height. It overhangs a dark seam in its
 * upper half and runs out in leaning slabs that carry the water. */
const slabLine = curve([
  [-0.6, 1.62], [1.2, 1.34], [1.75, 1.18], [2.65, 0.86], [3.3, 0.61], [3.62, 0.49], [3.75, 0.39], [4.15, 0.27], [4.6, 0.15], [5.3, 0.05], [5.9, -0.03], [6.5, 0], [7.5, -0.12], [10, -0.7], [14, -1.6],
])
const coveRun = lengthOf(coveLine), wallRun = lengthOf(wallLine)
/** The stone under the middle of the upper fall. */
export const gorgeSlab = (y: number) => wallLine(-0.74) + slabLine(y)
/** How far the valley widens behind the V. */
const valley = curve([[-3, 3.4], [-1.6, 3.1], [-0.6, 2.7], [0.4, 2.1], [1.3, 1.45], [2.1, 1], [2.6, 1]])
/** The edge of the lower pool on the near side, from the left wall around to the right one. */
const shore: Line = [
  [-3.4, 4.3], [-2.6, 4.15], [-2.15, 4.3], [-1.86, 4.7], [-1.62, 6.2], [-1.3, 7.2], [-0.7, 7.5], [0.3, 7.7], [1.5, 8.1], [3, 8.6], [5, 9.2], [7.5, 9.3], [9.3, 8.6], [9.9, 7.4], [10, 6.4],
]
/** Where one lava flow lies on the next, the rock below has worn back: height,
 * depth and how far down. The first is the dark recess all across the wall, the
 * last lies under the slabs. The others open and close along the wall. */
const recesses = [[5.55, 0.24, 0.42], [8.3, 0.13, 0.4], [7.25, 0.12, 0.35], [6.4, 0.09, 0.25], [4.72, 0.1, 0.3], [3.52, 0.17, 0.34]] as const

/** Metres that the lower pool reaches in front of the shore, below 0 on land. */
function poolReach(x: number, z: number) {
  // Nobody asks for more than four metres.
  if (z > 13.5 || x < -8 || x > 14.5) return -4
  let best = Infinity, inside = false
  const n = shore.length
  for (let i = 0; i < n + 2; i++) {
    // Two far corners behind the wall close the outline.
    const at = (k: number) => k < n ? shore[k]! : k === n ? [10, -4] as const : [-3.4, -4] as const
    const [ax, az] = at(i), [bx, bz] = at((i + 1) % (n + 2))
    if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) inside = !inside
    if (i >= n - 1) continue
    const ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1)
    const dx = x - ax - t * ux, dz = z - az - t * uz
    best = Math.min(best, dx * dx + dz * dz)
  }
  return inside ? Math.sqrt(best) : -Math.sqrt(best)
}

export type GorgeForm = ReturnType<typeof gorgeForm>
/** The shape of the whole gorge. `x` is that of the photographs in everything
 * but `top` and `water`. leaning() turns it into the x of the scene. */
export function gorgeForm(s: Settings) {
  const seed = Math.round(s.terrainSeed) % 997 + 11
  const noise = (x: number, y: number, id: number) => rockNoise(x + 31.7 * id, y + 100 * id, seed)

  // ---- The lower wall and its shoulders
  /** How much room the falling water needs: 1 on its line, 0 beside it. */
  const byLowerFall = (x: number) => 1 - smooth(0.36, 0.64, Math.abs(x + 0.72))
  const stepAt = (x: number) => mix(0.98 + 0.34 * (noise(x * 0.8, 0.5, 1) - 0.5), 1.5, byLowerFall(x))
  /** The upright rock over the pool: how far forward it stands at a height. */
  function cliffZ(x: number, y: number) {
    const near = byLowerFall(x), foot = coveLine(x), swell = 0.03 + 0.18 * noise(x * 0.75, 0.3, 22), hollow = 0.06 + 0.13 * noise(x * 1.1, 0.7, 23)
    // It hangs over the water in rounded masses and is undercut at their foot.
    const belly = swell * Math.sin(Math.PI * clamp(y / 1.15, 0, 1)) - hollow * Math.exp(-((Math.max(0, y) / 0.2) ** 2)) + 0.12 * clamp(-y, 0, 2)
    return foot + mix(belly, -0.05 - 0.13 * clamp(y / lowerDrop, 0, 1), near)
  }
  /** The ground from the step over the upright rock back to the line of the shoulders, `e` from 0 to 1. */
  function slope(x: number, e: number): [y: number, z: number] {
    const step = Math.min(stepAt(x), shoulderLine(x) - 0.06), from = cliffZ(x, step)
    return [mix(step, shoulderLine(x), Math.sin((Math.PI / 2) * e) ** 0.86), mix(from, shoulderZ(x), e ** 1.12)]
  }
  /** The ground behind that line, down into the valley and back to the high wall. */
  function glen(x: number, z: number) {
    const line = shoulderZ(x), back = Math.max(0, line - z), wide = valley(z), middle = -0.64 - 0.13 * smooth(2.2, -2.1, z)
    // The plunge scours a hollow behind the throat. Two uneven shelves
    // project back into it, clear of the central run and the bridge seats.
    let span = wide, relief = 0
    const side = x - middle
    if (z > -2.36 && z < 1.28 && Math.abs(side) < 2.4) {
      const bowl = smooth(-2.36, -1.3, z) * smooth(1.28, -.35, z) * smooth(2.4, 1.15, Math.abs(side))
      const margin = .47 + .28 * (noise(2.7 * x, 3.1 * z, 35) - .5) + .12 * Math.sin(6.4 * z + 2 * x)
      span *= 1 + bowl * margin * smooth(.26, .59, Math.abs(side))
      const shelf = (offset: number, at: number, w: number, length: number) =>
        1 - smooth(.35, 1, Math.hypot((side - offset) / w, (z - at) / length))
      const outcrop = .29 * shelf(.67, -.28, .39, .47) + .32 * shelf(-.53, .42, .31, .32)
      relief = outcrop * (1.12 + .42 * (noise(x * 8, z * 7, 36) - .5)) - .14 * bowl
    }
    // The shoulders go on climbing for a while before they level out.
    const inner = shoulderLine(middle + (x - middle) / span), climb = 0.95 * smooth(1.9, 2.6, inner) * smooth(0, 2.2, back)
    const bed = 0.09 * smooth(0.1, 1, back) * (1 - smooth(1.7, 2, inner))
    // Rubble lies against the foot of the high wall on both sides.
    const talus = wallLine(x) + slabLine(2.4), heap = lower(2.5 + 0.7 * (talus + 0.7 - z), 2.95 + 0.5 * noise(x * 0.9, 0.5, 24), 0.7)
    const ground = inner + climb - bed + relief
    return Math.max(ground, lower(heap, ground + 1.2, 0.6) * smooth(1.1, 2, Math.abs(x + 0.75)))
  }
  /** Rock and turf on both, along the base normal, in metres. `u` runs along the wall. */
  function frontRelief(x: number, u: number, y: number, z: number, upright: number) {
    const near = byLowerFall(x), calm = 1 - 0.55 * near, turf = smooth(1.75, 2.05, y) * (1 - upright), v = y - 0.8 * z
    // Hummocks over stones that the moss has long since buried.
    const mounds = 0.3 * (noise(u * 1.3, v * 1.2, 7) - 0.5) + 0.17 * (noise(u * 2.9, v * 2.4, 25) - 0.5) + 0.07 * (noise(u * 6, v * 5, 8) - 0.5)
    // Beside the falling water it only steps back.
    const clear = (d: number) => Math.min(d, 0.02 + 0.5 * (1 - near))
    if (upright <= 0) return clear(calm * turf * mounds)
    // Rounded masses, with broken faces and small rubble on them.
    const bend = 0.6 * (noise(u * 1.3, y * 1.2, 5) - 0.5)
    const masses = 0.26 * (noise(u * 0.85, y * 1.05, 2) - 0.5) + 0.12 * (noise(u * 2.3 + 0.4 * y, y * 2, 3) - 0.5)
    const broken = 0.15 * pieces(u * 2 + 1.6 * bend, y * 2.4 - 1.8 * bend, seed + 4) + 0.075 * pieces(u * 5.6 + 2 * bend + 0.6 * y, y * 6.3, seed + 6, 0.3)
    // Its foot is undercut as it is, so nothing there wears back much farther.
    const stone = Math.max(masses + broken, -0.02 - smooth(0.15, 0.7, y))
    return clear(calm * (upright * stone + turf * mounds))
  }

  // ---- The high wall behind the upper pool
  /** 1 where the upper water runs, 0 beside it. */
  const byUpperFall = (x: number, y: number) => 1 - smooth(0.2, 0.75, Math.abs(x + 0.74) - 0.3 * smooth(4.6, 2, y))
  /** The face of that wall without its rubble. */
  const wallAt = (x: number, y: number) => wallLine(x) + slabLine(y)
  const rim = (x: number) => rimLine(x) + 0.16 * (noise(x * 1.9, 0.5, 9) - 0.5) * smooth(0.25, 0.9, Math.abs(x + 0.72))
  /** How far the wall has worn back under the edges of its flows. */
  function worn(x: number, u: number, y: number) {
    let back = 0
    for (const [i, [edge, depth, down]] of recesses.entries()) {
      if (Math.abs(y - edge + 0.5 * down) > 0.5 * down + 0.4) continue
      const at = edge + 0.34 * (noise(u * 0.55, 2.3 * i, 10) - 0.5) + 0.16 * (noise(u * 1.9, i, 11) - 0.5) + 0.03 * pieces(u * 6, i, seed + 9)
      const open = i ? smooth(0.42, 0.66, noise(u * 0.6, 3 * i, 12)) : 0.55 + 0.9 * noise(u * 0.9, 1, 12)
      back = Math.max(back, depth * open * smooth(at + 0.025, at - 0.025, y) * smooth(at - down, at - 0.2 * down, y))
    }
    return back * smooth(7, 4, Math.abs(x))
  }
  /** What the rubble adds to the wall, along its normal. */
  function wallRelief(x: number, u: number, y: number) {
    const loose = smooth(3.85, 4.4, y + 0.5 * (noise(u * 0.9, 3.1, 27) - 0.5)), near = byUpperFall(x, y) * smooth(5.7, 4.5, y), calm = 1 - 0.7 * near
    // The water lies on the slabs, so nothing there stands out through it.
    const clear = (d: number) => Math.min(d, 0.015 + 0.5 * (1 - near))
    // Below lie big smooth plates that lean to one side and step past each other.
    const plate = loose < 1 ? 0.17 * (noise(u * 0.75 + 0.35 * y, y * 0.6, 19) - 0.5) + 0.11 * pieces(u * 0.62 + 0.5 * y, 1.15 * y - 0.72 * u, seed + 20, 0.3) : 0
    if (loose <= 0) return clear(calm * (plate - worn(x, u, y)))
    // Above it is all rubble: buttresses and gullies, faces where whole pieces
    // broke away, smaller ones on them, and holes. Nothing runs far in a line.
    const own = 0.3 * (noise(u * 0.62, y * 0.2, 13) - 0.5) + 0.2 * (noise(u * 1.4, y * 0.8, 26) - 0.5)
    const bx = u + 0.42 * (noise(u * 1.8, y * 1.7, 16) - 0.5), by = y + 0.38 * (noise(u * 1.9, y * 1.5, 28) - 0.5)
    const scar = 0.15 * smooth(0.56, 0.6, noise(bx * 1.05 + 0.4 * by, by * 1.3, 14)), hole = 0.13 * smooth(0.68, 0.76, noise(u * 3.6, y * 4.4, 29))
    const blocks = 0.21 * pieces(bx * 1.55, by * 2, seed + 15) + 0.14 * pieces(bx * 3.7 + 0.7 * by, by * 4.4, seed + 17, 0.15) + 0.07 * pieces(u * 8.6, y * 9.4, seed + 18, 0.35)
    return clear(calm * (loose * (own - scar - hole + blocks) + (1 - loose) * plate - worn(x, u, y)))
  }
  /** The ground behind the rim. */
  function hill(x: number, back: number) {
    const roll = 0.35 * Math.sin(0.31 * x + 0.17 * back) + 0.2 * Math.sin(0.83 * x - 0.4 * back + 2)
    const rise = 0.42 * Math.min(back, 9) + 0.12 * Math.max(0, back - 9) * Math.exp(-0.01 * back)
    const mounds = back > 0.12 && back < 14 ? 0.3 * (noise(x * 1.1, back * 0.9, 31) - 0.5) + 0.12 * (noise(x * 3, back * 2.7, 32) - 0.5) : 0
    // The creek winds down to the lip in a small bed, now wider and now narrower.
    const middle = -0.72 + 0.34 * Math.sin(1.9 * back) * smooth(0.1, 1.2, back) + 0.12 * Math.sin(4.7 * back) * smooth(0.1, 0.5, back)
    const bed = (1 - smooth(0.05, 0.24 + 0.1 * back + 0.07 * Math.sin(3.1 * back), Math.abs(x - middle))) * smooth(0, 0.4, back) * smooth(9, 3, back)
    // Only the edge itself has the notch of the water. Behind it the ground is one slope.
    const edge = mix(rim(x), (rimLine(x - 0.9) + rimLine(x) + rimLine(x + 0.9)) / 3, smooth(0.05, 1.3, back))
    return edge + (rise + roll * smooth(0.4, 5, back)) * (1 - 0.42 * bed) + mounds * smooth(0.12, 0.9, back) * (1 - bed) - 0.07 * bed
  }

  /** Gravel and grass on the near side of the lower pool. */
  function nearShore(x: number, z: number) {
    const far = -poolReach(x, z)
    if (far < 0) return Math.max(-s.depth - 0.05, far > -1.2 ? 0.2 * far : -0.24 + 0.75 * (far + 1.2))
    const stones = 0.05 * (noise(x * 1.7, z * 1.7, 21) - 0.5) * smooth(0, 0.8, far)
    // Beyond the viewer the valley floor climbs to low hills.
    const away = Math.max(0, Math.hypot(x * 0.6, z) - 14)
    return 0.095 * Math.min(far, 4) + stones + (0.13 * away + 0.5 * Math.sin(0.21 * x + 0.13 * z) * smooth(0, 9, away)) * Math.exp(-0.006 * away)
  }

  // Cut both shoulders back under the ends of the arch. The path alone used
  // to flatten the ground beyond the posts, leaving a hump across the deck.
  const seat = seatAt(s), spring = crossing.crown - archRise(s) * (seat / crossing.open) ** 2
  function trailHeight(x: number, y: number, z: number) {
    if (y < 1.88 || z < 1.1 || z > 2.88) return y
    const along = x - crossing.x, d = Math.abs(along), side = Math.abs(z - crossing.z)
    const past = Math.max(0, d - (along < 0 ? -crossing.ends[0] : crossing.ends[1]))
    const path = mix(y, crossing.y - 0.006 + 0.145 * past, approach(x, z) * smooth(1.95, 2.28, y))
    if (s.bridgeModel === 'None' || d > 1.25 || d < 0.21 || side > 0.68) return path
    // Beyond the opening, bring the slope up under the approach slab.
    // Ease out of the cut across the rock so it keeps its irregular edge.
    const run = d - seat, fall = Math.max(0, -run)
    const shelf = spring - 0.018 - 1.25 * fall
    const bank = mix(shelf, -0.011, smooth(0, 0.245, run) ** 0.55)
    const rough = (noise(x * 13, z * 12, 52) - 0.5) * 0.061 + (noise(28 * x, 31 * z, 53) - 0.5) * 0.032
    const verge = smooth(0.1, 0.31, side)
    const cut = crossing.y + bank + rough * (1 - smooth(0.53, 0.69, d) * (1 - verge)) - verge * 0.019
    const blend = smooth(0.21, 0.32, d) * smooth(0.68, 0.32, side) * smooth(1.25, 0.69, d)
    return mix(path, Math.min(path, cut), blend)
  }

  /** How high the ground is at a place of the scene. */
  function top(px: number, pz: number) {
    return trailHeight(px, groundAt(px - leaning(pz), pz) ?? nearShore(px, pz), pz)
  }
  /** The same on the drawn layout, undefined in front of the lower wall. */
  function groundAt(x: number, z: number) {
    const behind = wallLine(x) + slabLine(rimLine(x)) - z
    if (behind > 0) return hill(x, behind)
    const line = shoulderZ(x)
    if (z < line) return glen(x, z)
    let a = 0, b = 1
    if (z > slope(x, 0)[1]) return undefined
    for (let i = 0; i < 12; i++) {
      const e = (a + b) / 2
      if (slope(x, e)[1] > z) a = e
      else b = e
    }
    return slope(x, a)[0]
  }

  // ---- The water, in places of the scene
  const spot = (x: number, y: number, z: number): Spot => ({ x: x + leaning(z), y, z })
  /** The finished stone of an upright wall at a height: pushed out from its line by its rock. */
  const pushed = (x: number, y: number, z: number, line: (x: number) => number, relief: number): Spot => {
    const turn = (line(x + 0.05) - line(x - 0.05)) / 0.1, n = relief / Math.hypot(1, turn)
    return spot(x - turn * n, y, z + n)
  }
  const wallFace = (x: number, y: number) => pushed(x, y, wallAt(x, y), wallLine, wallRelief(x, wallRun(x), y))
  const frontFace = (x: number, y: number) => pushed(x, y, cliffZ(x, y), coveLine, frontRelief(x, coveRun(x), y, cliffZ(x, y), 1))
  const slabZ = gorgeSlab
  const water = {
    lip: spot(-0.72, LIP_Y, LIP_Z),
    /** Here the upper water meets the slabs and slides on. */
    slabs: spot(-0.66, 4.15, -3),
    foot: spot(-0.77, upperLevel, slabZ(upperLevel) + 0.05),
    lowerLip: spot(-0.64, lowerDrop, lowerLipZ),
    lowerFoot: spot(-0.76, 0, landingZ),
  }
  return {
    seed, water, top, trailHeight, rim, hill, nearShore, cliffZ, stepAt, slope, glen, wallAt, frontRelief, wallRelief,
    byLowerFall, byUpperFall, slabZ, wallLine, coveLine, shoulderZ, shoulderLine, spot, coveRun, wallRun, wallFace, frontFace,
  }
}
