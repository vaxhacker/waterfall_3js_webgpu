/**
 * The edge of an ice sheet that melts: a wall of ice from horizon to horizon
 * behind the falls, with a row of far falls pouring off it into a sea. This
 * file holds its settings and its shape. ice-front.wgsl draws it.
 *
 * It is an object with buffers of its own and not a layer of the distant
 * terrain, because only real depth lets one cape hide the next and lets a fall
 * stand in front of its wall.
 */
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { rockNoise } from '@waterfallsim/studio/scene/rock-profile'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const iceFront = defineDials({
  frontHeight: [0, 'Ice front', 0, 800, 1, 'm',
    'Raise a wall of ice behind the falls that runs from horizon to horizon, with a sea at its foot. Zero is off.'],
  frontDistance: [900, 'Front distance', 80, 4000, 10, 'm',
    'Set how far away the wall of ice stands. Needs Ice front.'],
  frontFalls: [48, 'Falls off the ice', 0, 160, 1, '',
    'Set how many falls pour off the wall, from one horizon to the other. They fall with Gravity.'],
  frontFlow: [1, 'Meltwater', 0, 3, 0.01, '×',
    'Give the far falls more or less water. Little water leaves thin threads, much water makes wide curtains.'],
  frontJagged: [0.6, 'Broken ice', 0, 1, 0.01, '×',
    'Break the wall into pillars, cracks and teeth, or leave it smooth and worn.'],
  frontMist: [0.5, 'Mist at the foot', 0, 1, 0.01, '×',
    'Let the spray of the far falls gather in banks along the foot of the wall.'],
})
export const frontSettings = settingGroup({
  lock: 'Landscape',
  dials: iceFront,
  words: 'glacier ice sheet shelf wall melt horizon planet',
})

export const hasIceFront = (s: Pick<Settings, 'frontHeight'>) => s.frontHeight > 0
/** Only on or off changes the land: it then ends at a shore and not in hills. */
export const frontLand = (s: Settings) => hasIceFront(s) && s.space === 'Gorge'

/** The most columns, falls and floating blocks that the shader has room for. */
export const frontRoom = { columns: 960, falls: 160, bergs: 48 } as const
/** Numbers for each of them. */
export const frontStride = { columns: 8, falls: 8, bergs: 4 } as const
/** Where the sea lies. The pool is at 0. */
export const seaLevel = -0.4
/** How far to each side the wall is built, as an angle seen from the falls. It
 * is sixty distances away by then, and the air has taken it. */
export const frontReach = 1.17
/** The line of the wall from above, in distances: how far back it lies at `x` to
 * the side. A straight wall would look equally high all along. This one leans
 * back more and more, so it sinks into the horizon and still never ends.
 * ice-front.wgsl has the same line. */
export const frontBend = (x: number, lead: number) => 1 + 0.75 * (((x - lead) ** 2 + 0.16) ** 0.4 - (lead * lead + 0.16) ** 0.4)
/** Its nearest cape stands to one side, so that the other runs on for longer. */
export const frontLead = (s: Settings) => {
  const n = 2 * rockNoise(3, 71.5, frontSeed(s)) - 1
  return (n < 0 ? -1 : 1) * (0.3 + 0.5 * Math.abs(n))
}
const frontSeed = (s: Settings) => Math.round(s.terrainSeed) % 997 + 23

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const ridge = (n: number) => (1 - Math.abs(2 * n - 1)) ** 2

/** A pattern of this length needs a few columns, or it turns into noise. */
const resolved = (length: number, spacing: number) => 1 - smooth(0.2, 0.45, spacing / length)

export interface IceFrontShape {
  columns: Float32Array<ArrayBuffer>
  falls: Float32Array<ArrayBuffer>
  bergs: Float32Array<ArrayBuffer>
  /** What is in use of each. */
  count: number
  fallCount: number
  bergCount: number
}

/** How far capes stand out from the line, `x` in distances along it. They hide
 * what lies behind them, and are larger where they are farther away. */
function capes(seed: number) {
  return (x: number, spacing: number) => {
    const wide = rockNoise(0.62 * x + 40, 3.5, seed), near = rockNoise(1.55 * x + 90, 9.5, seed)
    return 0.36 * (0.35 * wide + 0.65 * ridge(wide)) * resolved(1.6, spacing) - 0.12 +
      0.19 * (0.5 * near + 0.5 * ridge(near)) * resolved(0.65, spacing) - 0.07 +
      0.05 * rockNoise(5.3 * x + 20, 5.5, seed) * resolved(0.19, spacing) +
      // Farther off, headland after headland comes forward again.
      0.62 * (ridge(rockNoise(0.52 * x + 25, 17.5, seed)) - 0.35) * smooth(0.35, 1.6, Math.abs(x)) * resolved(1.9, spacing) +
      0.8 * (rockNoise(0.21 * x + 70, 13.5, seed) - 0.5) * smooth(0.8, 4, Math.abs(x)) * resolved(4.8, spacing)
  }
}

interface FrontPlan {
  seed: number
  count: number
  /** Where each column stands and how far it is along the wall. */
  x: Float64Array
  z: Float64Array
  along: Float64Array
  /** Half the way from the column before to the one behind. */
  step: Float64Array
  /** How many of the falls stand up to this column, from 0 to 1. */
  share: Float64Array
}

/** What a seed fixes, in distances of the wall. It is most of the work, so it is
 * kept: height, distance and sun can then move on every frame. */
function frontPlan(s: Settings, count: number): FrontPlan {
  const seed = frontSeed(s), lead = frontLead(s), out = capes(seed)
  const x = new Float64Array(count), z = new Float64Array(count), along = new Float64Array(count)
  const step = new Float64Array(count), share = new Float64Array(count)
  // Columns lie evenly in the picture: the same angle from one to the next.
  const pace = 2 * frontReach / (count - 1), angle = (i: number) => -frontReach + pace * i
  const around = (list: Float64Array, i: number) => (list[Math.min(count - 1, i + 1)]! - list[Math.max(0, i - 1)]!) / 2
  for (let i = 0; i < count; i++) {
    const t = Math.tan(angle(i)), side = Math.sign(t)
    // Where the line crosses this ray.
    let low = 0, high = 400
    for (let k = 0; k < 40; k++) {
      const at = (low + high) / 2
      if (at < side * t * frontBend(side * at, lead)) low = at
      else high = at
    }
    x[i] = side * low
  }
  for (let i = 0; i < count; i++) {
    z[i] = out(x[i]!, around(x, i)) - frontBend(x[i]!, lead)
    if (i) along[i] = along[i - 1]! + Math.hypot(x[i]! - x[i - 1]!, z[i]! - z[i - 1]!)
  }
  const middle = along[count >> 1]!
  for (let i = 0; i < count; i++) along[i]! -= middle
  // Falls stand in groups with long gaps between them.
  let sum = 0
  for (let i = 0; i < count; i++) {
    step[i] = around(along, i)
    const group = rockNoise(3.7 * angle(i) + 60, 61.5, seed)
    sum += (0.05 + smooth(0.38, 0.8, group)) * mix(1, Math.min(8, step[i]! / pace), 0.5)
    share[i] = sum
  }
  for (let i = 0; i < count; i++) share[i]! /= sum
  return { seed, count, x, z, along, step, share }
}
/** An A/B mix draws two scenes in turn, each on up to two levels of detail. */
const plans: FrontPlan[] = []
function planFor(s: Settings, count: number) {
  const seed = frontSeed(s), found = plans.find((plan) => plan.seed === seed && plan.count === count)
  if (found) return found
  const made = frontPlan(s, count)
  plans.unshift(made)
  plans.length = Math.min(plans.length, 4)
  return made
}

/** The first place in a rising list that holds at least this much. */
function firstFrom(list: Float64Array, at: number) {
  let low = 0, high = list.length
  while (low < high) {
    const half = (low + high) >> 1
    if (list[half]! < at) low = half + 1
    else high = half
  }
  return low
}

/** Everything the shader needs to stand the wall up. It only changes with the
 * settings and with the sun, whose shadows run along the wall for miles. */
export function iceFrontShape(s: Settings, sun: readonly [number, number, number], count: number): IceFrontShape {
  const plan = planFor(s, count), { seed, share } = plan, H = s.frontHeight, D = s.frontDistance, jag = s.frontJagged
  const turn = s.horizonTurn * Math.PI / 180, cos = Math.cos(turn), sin = Math.sin(turn)
  const X = plan.x.map((v) => v * D), Z = plan.z.map((v) => v * D), along = plan.along.map((v) => v * D), rim = new Float64Array(count)
  const step = (i: number) => plan.step[i]! * D
  for (let i = 0; i < count; i++) {
    const q = along[i]! / H, cell = step(i) / H
    const wide = rockNoise(0.55 * plan.x[i]! + 13, 21.5, seed)
    // Towers and gaps along the edge, no two alike.
    const teeth = 0.15 * (rockNoise(0.9 * q + 7, 31.5, seed) - 0.5) * resolved(1.1, cell) +
      0.11 * (ridge(rockNoise(3.1 * q + 3, 41.5, seed)) - 0.4) * resolved(0.32, cell) +
      0.09 * (rockNoise(9.7 * q, 51.5, seed) - 0.5) * resolved(0.1, cell) +
      0.05 * (rockNoise(27 * q, 55.5, seed) - 0.5) * resolved(0.037, cell)
    rim[i] = H * (0.84 + 0.34 * (wide - 0.5) + jag * teeth)
  }

  // Each fall keeps its place when their number changes.
  const place = (at: number) => {
    const i = Math.min(count - 1, firstFrom(share, at)), before = i ? share[i - 1]! : 0
    return clamp(i - 1 + (at - before) / Math.max(1e-9, share[i]! - before), 1, count - 2)
  }
  const chance = (k: number, what: number) => rockNoise(k, 100 * what, seed + 7)
  const number = Math.min(frontRoom.falls, s.frontFalls), fallCount = s.frontFlow > 0 ? Math.ceil(number) : 0
  const falls = new Float32Array(frontRoom.falls * frontStride.falls)
  const gully = new Float64Array(count), spray = new Float64Array(count), dip = new Float64Array(count)
  const notches: { at: number; half: number; deep: number }[] = []
  for (let k = 0; k < fallCount; k++) {
    const born = clamp(number - k), at = place((chance(0, 9) + (k + 1) * 0.6180339887) % 1), i = Math.floor(at), f = at - i
    const size = chance(k, 1) ** 3.2, water = Math.sqrt(s.frontFlow)
    // Half the width in metres. A few are great rivers, most are threads.
    const half = H * (0.0062 + 0.052 * size) * mix(0.55, 1, Math.min(1, water)) * water * born
    const edge = mix(rim[i]!, rim[i + 1]!, f), here = mix(along[i]!, along[i + 1]!, f)
    // Some spring out of a tunnel in the ice, well below the edge.
    const tunnel = size < 0.35 && chance(k, 2) < 0.2 ? 0.42 + 0.38 * chance(k, 3) : 1
    const deep = tunnel < 1 ? 0 : H * (0.025 + 0.09 * Math.sqrt(size) + 0.05 * chance(k, 4)) * born
    if (deep) notches.push({ at: here, half, deep })
    falls.set([
      at, edge * tunnel - deep * 0.94, half, 17.3 * chance(k, 5) + k,
      // Its share of the water, how fast it leaves the edge, a ledge it strikes, its age in a flood.
      mix(0.55, 1, chance(k, 6)) * Math.min(1, 0.45 + 0.55 * s.frontFlow), 1.2 + 3.4 * chance(k, 7),
      chance(k, 8) < 0.38 ? 0.25 + 0.45 * chance(k, 10) : 0, 40 * chance(k, 11),
    ], k * frontStride.falls)
    const wide = Math.max(2.4 * half, 0.034 * H), puff = Math.max(2 * half, 0.2 * H)
    for (let j = firstFrom(along, here - 3 * puff); j < count && along[j]! < here + 3 * puff; j++) {
      const away = Math.abs(along[j]! - here)
      gully[j] = Math.max(gully[j]!, born * Math.exp(-((away / wide) ** 2)))
      spray[j]! += born * (0.25 + 0.9 * Math.sqrt(size)) * s.frontFlow ** 0.5 * Math.exp(-((away / puff) ** 2))
    }
  }
  for (const { at, half, deep } of notches) {
    const wide = 3 * half + 0.05 * H + 2 * step(Math.min(count - 1, firstFrom(along, at)))
    for (let i = firstFrom(along, at - wide); i < count && along[i]! < at + wide; i++) {
      const away = Math.abs(along[i]! - at)
      // The bed is as wide as the water, and never narrower than one column.
      const bed = Math.max(1.15 * half, 0.9 * step(i))
      dip[i] = Math.max(dip[i]!, deep * (1 - smooth(bed, bed + 0.035 * H + 0.4 * half, away)))
    }
  }
  for (let i = 0; i < count; i++) rim[i]! -= dip[i]!

  const columns = new Float32Array(frontRoom.columns * frontStride.columns)
  const flat = Math.hypot(sun[0], sun[2]) || 1, rise = sun[1] / flat
  // The way to the sun, in the frame of the wall.
  const sx = (sun[0] * cos + sun[2] * sin) / flat, sz = (sun[2] * cos - sun[0] * sin) / flat
  for (let i = 0; i < count; i++) {
    const a = Math.max(0, i - 1), b = Math.min(count - 1, i + 1), dx = X[b]! - X[a]!, dz = Z[b]! - Z[a]!, n = Math.hypot(dx, dz)
    const nx = -dz / n, nz = dx / n
    // How high the capes toward the sun throw their shadow on this place.
    let shade = sun[1] <= 0 ? 1e4 : -0.2 * H
    // No edge is higher than 1.4 heights, so farther off nothing can reach here.
    for (let k = 0, d = 0.16 * H, j = i; k < 44 && sun[1] > 0 && d * rise < 1.4 * H - shade; k++, d *= 1.16) {
      const x = X[i]! + nx * 0.14 * H + sx * d, z = Z[i]! + nz * 0.14 * H + sz * d
      while (j < count - 2 && X[j + 1]! < x) j++
      while (j > 0 && X[j]! > x) j--
      const f = clamp((x - X[j]!) / (X[j + 1]! - X[j]!))
      const top = mix(rim[j]!, rim[j + 1]!, f), over = top - d * rise
      if (over <= shade || Math.abs(x) > X[count - 1]!) continue
      const into = mix(Z[j]!, Z[j + 1]!, f) - z
      if (into > 0) shade = Math.max(shade, over * smooth(0, 0.05 * H, into))
    }
    columns.set([
      X[i]! * cos - Z[i]! * sin, X[i]! * sin + Z[i]! * cos, nx * cos - nz * sin, nx * sin + nz * cos,
      along[i]!, rim[i]!, shade, Math.min(0.999, gully[i]!) + Math.floor(100 * Math.min(4, spray[i]!)),
    ], i * frontStride.columns)
  }

  // Blocks that broke off and drift on the sea, small near us and few.
  const bergs = new Float32Array(frontRoom.bergs * frontStride.bergs), bergCount = Math.round(frontRoom.bergs * (0.35 + 0.65 * jag))
  for (let k = 0; k < bergCount; k++) {
    const far = mix(0.075, 0.86, ((k + 0.5) / bergCount) ** 0.8), side = (chance(k, 21) - 0.5) * 2.7
    const x = D * far * Math.tan(clamp(side, -1.2, 1.2)), z = -D * far
    const size = H * mix(0.008, 0.055, far) * (0.35 + 1.5 * chance(k, 22) ** 3)
    bergs.set([x * cos - z * sin, x * sin + z * cos, size, chance(k, 23) * 90 + k], k * frontStride.bergs)
  }
  return { columns, falls, bergs, count, fallCount, bergCount }
}
