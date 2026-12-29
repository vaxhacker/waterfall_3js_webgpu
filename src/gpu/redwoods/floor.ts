import type { Settings } from '@waterfallsim/studio/scene/settings'
import { lakeLand } from '@waterfallsim/studio/graphics/lake-cliff'
import type { Draw, Grove, RedwoodPart, Sight } from '@waterfallsim/studio/graphics/redwoods/parts'
import {
  dice,
  floorBelow,
  trunkAt,
  type Land,
  type Redwood,
} from '@waterfallsim/studio/graphics/redwoods/sites'
import { drawings } from '@waterfallsim/studio/graphics/redwoods/passes'

/** The fallen giant: an axis from the end on the bank to the far end. */
export interface Giant {
  x: number
  y: number
  z: number
  along: readonly [number, number, number]
  radius: number
  /** Radius at the far end, as a share. */
  share: number
  long: number
  seed: number
}
/** One log from the right bank or a lake cliff into the water, or across the gorge above the falls. */
export function fallenGiant(s: Settings, land: Land): Giant | undefined {
  if (s.redwoodLog === 'None' || floorBelow(s)) return
  const pool = s.redwoodLog === 'In the pool',
    radius = pool ? 0.24 * s.redwoodGirth * 0.5 + 0.42 : 0.36 * s.redwoodGirth * 0.5 + 0.35
  // It fell between two giants and points at the foot of the falls. The thicker they are, the shorter is
  // what came to lie between them, and the more it turns to pass the first.
  const thick = Math.max(0, s.redwoodGirth - 4.6),
    root = 7.6 + 0.1 * thick,
    turn = 0.37 + 0.08 * thick
  type Place = [x: number, y: number, z: number]
  // A lake cliff has no banks, so there it leans on the edge of the cliff.
  const lake = lakeLand(s),
    edge = (x: number, z: number) => {
      while (lake && z > -30 && land(x, z) < 5) z -= 0.5
      return z
    }
  const top = (x: number, z: number): Place => [
    x,
    land(x, edge(x, z) - +lake) + radius * 0.8,
    edge(x, z) - +lake,
  ]
  const from: Place = !pool
    ? top(6.4, -5.2)
    : lake
      ? [12.6, 0, edge(12.6, 4) - 1]
      : [root, 0, 4.3 + (root - 1.6) * turn]
  const to: Place = !pool
    ? top(-8.6, -4.4)
    : lake
      ? [4.6, -0.1 * radius, edge(4.6, 4) + 5]
      : [1.6, -0.1 * radius, 4.3]
  // The broken end lies in the water, and the rest as high as the stones under it.
  if (pool)
    for (let t = 0.25; t <= 1; t += 0.05) {
      const ground = land(to[0] + (from[0] - to[0]) * t, to[2] + (from[2] - to[2]) * t)
      from[1] = Math.min(lake ? 12 : 5.5, Math.max(from[1], to[1] + (ground + 0.5 * radius - to[1]) / t))
    }
  const span: Place = [to[0] - from[0], to[1] - from[1], to[2] - from[2]],
    long = Math.hypot(...span)
  return {
    x: from[0],
    y: from[1],
    z: from[2],
    along: [span[0] / long, span[1] / long, span[2] / long],
    radius,
    share: 0.8,
    long,
    seed: 0.37,
  }
}
/** Its surface without knots, bark and moss, as redLogRadius in floor.wgsl. Bearing 0 is the upper side. */
export function giantAt(
  { x, y, z, along: [ax, ay, az], radius, share, long, seed }: Giant,
  a: number,
  h: number,
  sunk = 0,
) {
  const flat = Math.hypot(ax, az) || 1,
    bx = -az / flat,
    bz = ax / flat
  const ux = -bz * ay,
    uy = bz * ax - bx * az,
    uz = bx * ay
  const r =
    radius *
      (1 + ((share - 1) * h) / long) *
      (1 -
        0.06 * Math.cos(2 * a) +
        0.03 * Math.sin(2 * a + seed * 19 + 0.8 * h) +
        0.024 * Math.sin(3 * a - seed * 31 - 1.3 * h) +
        0.016 * Math.sin(5 * a + seed * 11 + 2.1 * h)) -
    sunk
  const c = Math.cos(a),
    t = Math.sin(a),
    n = [ux * c + bx * t, uy * c, uz * c + bz * t] as const
  return { x: x + ax * h + n[0] * r, y: y + ay * h + n[1] * r, z: z + az * h + n[2] * r, n }
}

/** Metres of a cell of ground, and cells along one side of a plot. */
const cell = 0.16,
  side = 6
/** Fronds of a whole fern, as RED_FRONDS, and quads of a young stem, as RED_STEM. */
const fronds = 17,
  stem = 6
const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v))
const smooth = (low: number, high: number, v: number) => {
  const t = clamp((v - low) / (high - low))
  return t * t * (3 - 2 * t)
}
/** The ground around an example tree rolls a little, as redSoilRoll in floor.wgsl. */
const soilRoll = (x: number, z: number) =>
  0.07 * Math.sin(0.61 * x + 0.33 * z) +
  0.05 * Math.sin(1.27 * z - 0.44 * x + 2) +
  0.025 * Math.sin(2.3 * x + 1.9 * z + 1)

/** Slow noise from 0 to 1, the same in every grove. */
const patches = (() => {
  const size = 64,
    random = dice(77),
    table = Float32Array.from({ length: size * size }, random)
  return (x: number, z: number) => {
    const i = Math.floor(x),
      j = Math.floor(z),
      u = x - i,
      v = z - j,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v)
    const at = (p: number, q: number) => table[(p & 63) + size * (q & 63)]!
    return (
      (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    )
  }
})()

/** How far the heart of an old stump has sunk at a share of the way in from its rim, as in redStumpTop. */
const stumpBowl = (share: number, radius: number) => 0.3 * radius * smooth(0.12, 0.72, share)

/** Something that is drawn as one instance: where it is, how large, and its numbers. */
interface Plant {
  x: number
  y: number
  z: number
  size: number
  /** Its numbers for the shader. `aim` fills in those that depend on the eye. */
  row: number[]
  /** Branches of a young tree, or how much sorrel grows on a plot. */
  most: number
  away: number
}
const plant = (x: number, y: number, z: number, size: number, row: number[], most = 0): Plant => ({
  x,
  y,
  z,
  size,
  row,
  most,
  away: 0,
})
interface Floor {
  ferns: Plant[]
  young: Plant[]
}

/** One number for a corner of a plot, see redUnpack in floor.wgsl. */
const pack = (y: number, cover: number, open: number, lush: number) =>
  Math.round(clamp((y + 1) * 500, 0, 4095)) * 2048 +
  Math.round(15 * clamp(cover)) * 128 +
  Math.round(7 * clamp(open)) * 16 +
  Math.round(15 * clamp(lush))

/** A corner of a plot: height, litter, open sky and sorrel. */
type Corner = Parameters<typeof pack>
/** The numbers of a plot. They hold 7 metres of height, so on higher ground they count from a whole metre
 * below it, which stands before the seed: 9.3 is seed .3 above 9 metres. */
function plotRow(x: number, z: number, seed: number, corners: readonly Corner[]) {
  const ys = corners.map(([y]) => y),
    from = Math.max(...ys) > 7.1 ? Math.floor(Math.min(...ys)) : 0
  return [x, z, cell, from + seed, ...corners.map(([y, ...rest]) => pack(y - from, ...rest)), 0, 0, 0]
}

/** The ground under the grove in cells, and slow noise over it. None of it depends on the trees. */
interface Ground {
  /** Plots along one side, and corners of cells. */
  across: number
  n: number
  west: number
  north: number
  raw: Float32Array
  /** Without small steps, and without anything but its broad shape. */
  level: Float32Array
  broad: Float32Array
  /** Metres of fall for each metre. */
  steep: Float32Array
  strewn: Float32Array
  wish: Float32Array
}
function readGround(across: number, west: number, north: number, height: Land): Ground {
  const n = across * side + 1,
    field = () => new Float32Array(n * n)
  const raw = field(),
    level = field(),
    broad = field(),
    steep = field(),
    strewn = field(),
    wish = field()
  for (let k = 0; k < n * n; k++) {
    const x = west + (k % n) * cell,
      z = north + Math.floor(k / n) * cell
    raw[k] = height(x, z)
    strewn[k] = 0.75 * (patches(x * 0.8, z * 0.8) - 0.5)
    wish[k] = 0.62 * patches(x * 0.55 + 9, z * 0.55) + 0.38 * patches(x * 1.7, z * 1.7 + 5)
  }
  /** Means over squares, one direction after the other. */
  const blur = (to: Float32Array, reach: number) => {
    const half = field()
    for (const [from, target, step, next] of [
      [raw, half, 1, n],
      [half, to, n, 1],
    ] as const)
      for (let k = 0; k < n; k++) {
        let sum = 0
        const at = (i: number) => from[k * next + clamp(i, 0, n - 1) * step]!
        for (let i = -reach; i <= reach; i++) sum += at(i)
        for (let i = 0; i < n; i++) {
          target[k * next + i * step] = sum / (2 * reach + 1)
          sum += at(i + reach + 1) - at(i - reach)
        }
      }
  }
  blur(level, 1)
  blur(broad, 4)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x0 = Math.max(0, i - 1),
        x1 = Math.min(n - 1, i + 1),
        z0 = Math.max(0, j - 1),
        z1 = Math.min(n - 1, j + 1)
      const fall =
        Math.hypot(
          (level[x1 + n * j]! - level[x0 + n * j]!) / (x1 - x0),
          (level[i + n * z1]! - level[i + n * z0]!) / (z1 - z0),
        ) / cell
      steep[i + n * j] = fall
    }
  return { across, n, west, north, raw, level, broad, steep, strewn, wish }
}
/** Visits the corners within reach of a place. */
function around(
  { n, west, north }: Ground,
  x: number,
  z: number,
  reach: number,
  visit: (k: number, far: number) => void,
) {
  const u = (x - west) / cell,
    v = (z - north) / cell,
    r = reach / cell
  for (let j = Math.max(0, Math.ceil(v - r)); j <= Math.min(n - 1, v + r); j++) {
    const wide = Math.sqrt(Math.max(0, r * r - (j - v) ** 2))
    for (let i = Math.max(0, Math.ceil(u - wide)); i <= Math.min(n - 1, u + wide); i++)
      visit(i + n * j, cell * Math.sqrt((i - u) ** 2 + (j - v) ** 2))
  }
}
const nearest = ({ n, west, north }: Ground, x: number, z: number) =>
  clamp(Math.round((x - west) / cell), 0, n - 1) + n * clamp(Math.round((z - north) / cell), 0, n - 1)

/** What the trees make of the ground. */
interface Shade {
  /** 1 beside a trunk, falling to 0 out in the open. */
  shelter: Float32Array
  /** Sky that is left. */
  open: Float32Array
  /** 1 where wood stands or lies. */
  taken: Uint8Array
}
function shadeOf(ground: Ground, { s, wood, giant }: Grove): Shade {
  const { n, west, north, level } = ground
  const shelter = new Float32Array(n * n),
    open = new Float32Array(n * n).fill(1),
    taken = new Uint8Array(n * n)
  const feet = wood
    .filter(one => one.wood === 'tree' || one.wood === 'stump')
    .map(({ x, z, radius }) => ({
      x,
      z,
      foot: radius * (1.12 + 0.33 * s.redwoodFlare),
      reach: 2.8 + 3.2 * Math.min(1.6, radius),
      radius,
    }))
  // It changes slowly, so every fourth corner is enough, and lines between them.
  const step = 4,
    m = Math.ceil((n - 1) / step) + 1,
    coarse = new Float32Array(m * m)
  for (let k = 0; k < m * m; k++) {
    const x = west + (k % m) * step * cell,
      z = north + Math.floor(k / m) * step * cell
    let most = 0
    for (const one of feet) {
      const away = (x - one.x) ** 2 + (z - one.z) ** 2,
        gap = Math.max(0, Math.sqrt(away) - one.foot) / one.reach
      if (gap < 2.2) most = Math.max(most, Math.exp(-gap * gap))
    }
    coarse[k] = most
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = i / step,
        v = j / step,
        p = Math.min(m - 2, Math.floor(u)),
        q = Math.min(m - 2, Math.floor(v)),
        a = u - p,
        b = v - q,
        k = p + m * q
      shelter[i + n * j] =
        (coarse[k]! * (1 - a) + coarse[k + 1]! * a) * (1 - b) +
        (coarse[k + m]! * (1 - a) + coarse[k + m + 1]! * a) * b
    }
  for (const { x, z, foot, radius } of feet)
    around(ground, x, z, foot + 1.7, (k, far) => {
      const gap = far - foot
      open[k] = open[k]! * (1 - 0.55 * Math.exp(-Math.max(0, gap) / 0.55))
      if (gap < -0.25 * radius) taken[k] = 1
    })
  if (giant) {
    const [ax, , az] = giant.along,
      flat = ax * ax + az * az,
      wide = 1.5 * giant.radius
    const low = (at: number, run: number) => Math.min(at, at + run * giant.long) - wide,
      high = (at: number, run: number) => Math.max(at, at + run * giant.long) + wide
    const i1 = Math.min(n - 1, (high(giant.x, ax) - west) / cell),
      j1 = Math.min(n - 1, (high(giant.z, az) - north) / cell)
    for (let j = Math.max(0, Math.ceil((low(giant.z, az) - north) / cell)); j <= j1; j++)
      for (let i = Math.max(0, Math.ceil((low(giant.x, ax) - west) / cell)); i <= i1; i++) {
        const dx = west + i * cell - giant.x,
          dz = north + j * cell - giant.z,
          h = (dx * ax + dz * az) / flat
        if (h < -0.4 || h > giant.long + 0.4) continue
        const off = Math.hypot(dx - ax * h, dz - az * h) / giant.radius,
          k = i + n * j
        // Under a log that lies high there is still ground, only darker.
        const above = giant.y + giant.along[1] * h - giant.radius - level[k]!
        if (off < 1 && above < 0.5) taken[k] = 1
        open[k] = open[k]! * (1 - 0.6 * (1 - smooth(0.8, 1.5, off)) * (1 - smooth(0, 1.5, above)))
      }
  }
  return { shelter, open, taken }
}

const fern = (
  x: number,
  y: number,
  z: number,
  size: number,
  seed: number,
  [nx, ny, nz]: readonly [number, number, number],
  open: number,
) => plant(x, y, z, size, [x, y, z, seed, size, 0, 0, 0, nx, ny, nz, open])
const sapling = (x: number, y: number, z: number, tall: number, seed: number, open: number) =>
  plant(x, y, z, tall, [x, y - 0.03, z, seed, tall, 0, 0, open], Math.round(16 + 12 * tall))

/** Sword ferns, thick around the trunks and in groups between them, and a few
 * young hemlocks. Every place is rolled, also those that stay empty, so more
 * ferns never move or take away one that stands. */
function plantGround(
  ground: Ground,
  { shelter, open, taken }: Shade,
  much: number,
  sequoia: boolean,
  { ferns, young }: Floor,
) {
  const { n, west, north, raw, level, steep } = ground,
    span = (n - 1) * cell,
    each = 0.66,
    random = dice(4711)
  const upright = (x: number, z: number) => {
    const e = 2 * cell,
      at = (p: number, q: number) => level[nearest(ground, p, q)]!
    const dx = at(x + e, z) - at(x - e, z),
      dz = at(x, z + e) - at(x, z - e),
      norm = Math.hypot(dx, 2 * e, dz)
    return [-dx / norm, (2 * e) / norm, -dz / norm] as const
  }
  for (let v = 0; v < span; v += each)
    for (let u = 0; u < span; u += each) {
      const x = west + u + each * random(),
        z = north + v + each * random(),
        big = random(),
        seed = random(),
        chance = random(),
        sort = random()
      const k = nearest(ground, x, z),
        y = level[k]!,
        near = shelter[k]!
      if (taken[k] || y < 0.28 || steep[k]! > 1.7) continue
      if (sort < 0.035) {
        if (chance < 1.2 * much * near * (sequoia ? 0.5 : 1))
          young.push(sapling(x, y, z, 0.45 + 2.1 * big ** 2, seed, 0.6 + 0.4 * open[k]!))
        continue
      }
      const group = smooth(
        0.34,
        0.66,
        0.7 * patches(x * 0.42 + 21, z * 0.42) + 0.3 * patches(x * 1.1, z * 1.1 + 33),
      )
      if (chance > much * Math.sqrt(near) * (0.16 + 1.5 * group) * (sequoia ? 0.14 : 1)) continue
      // The crown sits in the ground, also where that has a step.
      // On a steep place they stay small.
      const size = (0.5 + 0.72 * big ** 1.3) * (sequoia ? 0.7 : 1) * (1 - 0.45 * smooth(0.7, 1.6, steep[k]!))
      ferns.push(fern(x, Math.min(y, raw[k]!) - 0.05, z, size, seed, upright(x, z), 0.55 + 0.45 * open[k]!))
    }
  // It is dark under each of them.
  for (const { x, z, size } of ferns)
    around(ground, x, z, 0.55 * size, (k, far) => {
      open[k] = open[k]! * (1 - 0.55 * (1 - smooth(0.1, 0.55, far / size)))
    })
}
/** What has seeded itself on the giant. */
/** Sorrel, twigs and cones on the giant's back: plots like those of the ground, but each follows the wood. */
function layCarpet(giant: Giant, much: number, sequoia: boolean): Plant[] {
  const {
      x,
      z,
      along: [ax, , az],
      radius,
      long,
    } = giant,
    flat = Math.hypot(ax, az),
    ux = ax / flat,
    uz = az / flat
  const wide = side * cell,
    plots: Plant[] = [],
    salt = dice(1409)
  const ends = [x, x + ax * long, z, z + az * long] as const
  const west = Math.min(ends[0], ends[1]) - radius,
    north = Math.min(ends[2], ends[3]) - radius
  const across = Math.ceil((Math.abs(ax) * long + 2 * radius) / wide),
    down = Math.ceil((Math.abs(az) * long + 2 * radius) / wide)
  /** The wood right below or above a place, and what lies there. */
  const top = (px: number, pz: number) => {
    const t = (px - x) * ux + (pz - z) * uz,
      off = (pz - z) * ux - (px - x) * uz
    let a = 0,
      h = t / flat,
      at = giantAt(giant, a, clamp(h, 0, long))
    for (let i = 0; i < 4; i++) {
      a = Math.asin(clamp(off / radius, -0.92, 0.92))
      h += (t - (at.x - x) * ux - (at.z - z) * uz) / flat
      at = giantAt(giant, a, clamp(h, 0, long))
    }
    const lies =
      smooth(0.5, 1.1, h) *
      (1 - smooth(long - 1.9, long - 1.2, h)) *
      (1 - smooth(0.62, 0.92, Math.abs(off) / radius))
    const patch = 0.5 + 0.28 * Math.sin(1.7 * h + 2.6 * a) + 0.22 * Math.sin(4.3 * h - 3.1 * a + 1.4)
    return { y: at.y + 0.05, lies, patch }
  }
  for (let v = 0; v < down; v++)
    for (let u = 0; u < across; u++) {
      const px = west + u * wide,
        pz = north + v * wide,
        seed = salt(),
        corners: Corner[] = []
      let most = 0,
        green = 0,
        low = Infinity,
        high = -Infinity
      for (let j = 0; j <= side; j++)
        for (let i = 0; i <= side; i++) {
          const { y, lies, patch } = top(px + i * cell, pz + j * cell)
          const lush = sequoia ? 0 : lies * Math.min(1, 4 * much) * smooth(0, 0.4, patch - 0.62 + 0.55 * much)
          most = Math.max(most, lies)
          green = Math.max(green, lush)
          low = Math.min(low, y)
          high = Math.max(high, y)
          corners.push([y, 0.66 * lies, 1, lush])
        }
      if (most < 0.2) continue
      plots.push(
        plant(
          px + wide / 2,
          (low + high) / 2,
          pz + wide / 2,
          Math.hypot(wide / 2, wide / 2, (high - low) / 2) + 0.15,
          plotRow(px, pz, seed, corners),
          +(green > 0.1),
        ),
      )
    }
  return plots
}
function plantGiant(giant: Giant, much: number, { ferns, young }: Floor) {
  const roll = dice(2203)
  for (let h = 0.7; h < giant.long - 1.1; h += 0.3 + 0.34 * roll()) {
    const a = (roll() - 0.5) * 1.9,
      chance = roll(),
      big = roll(),
      seed = roll(),
      sort = roll()
    const { x, y, z, n } = giantAt(giant, a, h, 0.02)
    if (chance > much || y < 0.35) continue
    if (sort < 0.36) young.push(sapling(x, y, z, (0.3 + 1.45 * big ** 2) * (1 - 0.45 * Math.abs(a)), seed, 1))
    else ferns.push(fern(x, y, z, 0.34 + 0.46 * big, seed, n, 1))
  }
}
/** What grows in and around an old stump. */
function plantStump(tree: Redwood, land: Land, much: number, { ferns, young }: Floor) {
  const roll = dice(Math.round(tree.seed * 1e6) + 17),
    top = trunkAt(tree, tree.length)
  for (let i = 0; i < 14; i++) {
    const turn = 2 * Math.PI * roll(),
      chance = roll(),
      big = roll(),
      seed = roll(),
      share = roll(),
      inside = i < 5
    const away = tree.radius * (inside ? 0.15 + 0.55 * share : 1.45 + 1.1 * share),
      middle = inside ? top : tree
    const x = middle.x + Math.cos(turn) * away,
      z = middle.z + Math.sin(turn) * away
    const y = inside ? top.y - stumpBowl(1 - away / tree.radius, tree.radius) : land(x, z) - 0.04
    if (chance > much || y < 0.14) continue
    if (i < 2) young.push(sapling(x, y, z, 0.5 + 1.5 * big ** 2, seed, 0.9))
    else ferns.push(fern(x, y, z, (inside ? 0.4 : 0.55) + 0.5 * big, seed, [0, 1, 0], 0.9))
  }
}
/** Litter and sorrel: a plot for each square metre that has any. */
function layPlots(ground: Ground, { shelter, open, taken }: Shade, much: number, sequoia: boolean): Plant[] {
  const { across, n, west, north, level, broad, steep, strewn, wish } = ground,
    plots: Plant[] = [],
    salt = dice(911)
  const cover = new Float32Array(n * n),
    lush = new Float32Array(n * n)
  for (let k = 0; k < n * n; k++) {
    const y = level[k]!,
      fall = steep[k]!,
      near = shelter[k]!
    if (y < 0.06 || near < 0.02 || fall > 1.3) continue
    // Litter gathers in hollows and slides off whatever is steep or stands out.
    const dry = smooth(0.06, 0.22, y),
      hollow = clamp((broad[k]! - y) * 5, -1.1, 0.4)
    cover[k] =
      dry *
      smooth(0.12, 0.55, near) *
      (1 - smooth(0.55, 1.25, fall)) *
      clamp(0.86 + hollow + strewn[k]! + (sequoia ? 0.15 : 0))
    if (!sequoia && !taken[k])
      lush[k] =
        dry *
        (1 - smooth(0.7, 1.3, fall)) *
        Math.min(1, 4 * much) *
        smooth(0, 0.22, wish[k]! + 0.16 * near - 1.02 + 0.62 * much)
  }
  for (let v = 0; v < across; v++)
    for (let u = 0; u < across; u++) {
      const x = west + u * side * cell,
        z = north + v * side * cell,
        first = side * (u + n * v),
        seed = salt(),
        corners: Corner[] = []
      let litter = 0,
        green = 0,
        low = Infinity,
        high = -Infinity
      for (let j = 0; j <= side; j++)
        for (let i = 0; i <= side; i++) {
          const k = first + i + n * j,
            y = level[k]!
          litter = Math.max(litter, cover[k]!)
          green = Math.max(green, lush[k]!)
          low = Math.min(low, y)
          high = Math.max(high, y)
          corners.push([y, cover[k]!, open[k]!, lush[k]!])
        }
      if (Math.max(litter, green) < 0.15) continue
      const half = 0.5 * side * cell
      plots.push(
        plant(
          x + half,
          (low + high) / 2,
          z + half,
          Math.hypot(half, half, (high - low) / 2) + 0.15,
          plotRow(x, z, seed, corners),
          +(green > 0.1),
        ),
      )
    }
  return plots
}

/** Pieces of the giant around it, and metres along one. */
const wedges = 8,
  piece = 1.15
/** Pixels between two corners of the giant for previews, Low, High and Ultra. */
const apart = [14, 11, 6, 5] as const
const meshes = [5, 9, 16, 26, 38] as const

function drawGiant(giant: Giant, { view, eye, pixels, level, sees }: Sight, draw: Draw) {
  const { x, y, z, along, radius, share, long, seed } = giant,
    still = view === 'sun' || view === 'around'
  const head = [
    x,
    y,
    z,
    radius,
    ...along,
    long,
    seed,
    share,
    Math.max(1, Math.round((2 * Math.PI * radius) / 0.8)),
    1 / pixels,
  ]
  const pieces: { away: number; mesh: number; row: number[] }[] = [],
    rows = Math.ceil(long / piece)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < wedges; i++) {
      const a0 = ((2 * i) / wedges - 1) * Math.PI,
        a1 = a0 + (2 * Math.PI) / wedges,
        h0 = (long * j) / rows,
        h1 = (long * (j + 1)) / rows
      const middle = giantAt(giant, (a0 + a1) / 2, (h0 + h1) / 2),
        { n } = middle
      if (!sees(middle.x, middle.y, middle.z, 0.85 * radius + 0.4)) continue
      const dx = eye.x - middle.x,
        dy = eye.y - middle.y,
        dz = eye.z - middle.z,
        far = Math.hypot(dx, dy, dz),
        away = Math.max(0.4, far - 0.7 * radius)
      // Its far side, but for what stands out past the edge.
      if (!still && n[0] * dx + n[1] * dy + n[2] * dz < -0.62 * far - 0.1 * radius) continue
      const wish =
        view === 'sun'
          ? 10
          : view === 'around'
            ? 6
            : (Math.max(((2 * Math.PI) / wedges) * radius, h1 - h0) * pixels) / away / apart[level]!
      const mesh = meshes.find(size => size >= wish) ?? meshes.at(-1)!
      pieces.push({ away, mesh, row: [...head, a0, a1, h0, h1, mesh, mesh, 0, 0] })
    }
  pieces.sort((a, b) => a.away - b.away)
  for (const { mesh, row } of pieces) draw('log', { grid: [mesh + 2, mesh + 2] }, row)
  for (const end of [1, 2]) {
    const at = giantAt(giant, 0, end === 1 ? long : 0, radius)
    if (!sees(at.x, at.y, at.z, 1.6 * radius)) continue
    const near =
      !still && level > 1 && pixels * radius > 70 * Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z)
    const mesh = still ? ([32, 8] as const) : near ? ([168, 30] as const) : ([72, 14] as const)
    draw('break', { grid: mesh }, [...head, 0, 0, 0, 0, ...mesh, end, 0])
    if (!still) draw('shard', { quads: 2 * (near ? 240 : 60) }, [...head, 0, 0, 0, 0, 0, 0, end, 0])
  }
}

export const floor: RedwoodPart = {
  ...drawings.floor,
  create() {
    let wood: Grove['wood'] = [],
      soil = 0
    let giant: Grove['giant']
    let ground: Ground | undefined, read: Land | undefined
    let green: Floor = { ferns: [], young: [] },
      plots: Plant[] = [],
      carpet: Plant[] = []
    /** All that the floor follows from. The crowns and the height of a tree are no part of it. */
    let laid = '',
      on: Land | undefined
    const seen: Plant[] = []
    return {
      grow(grove) {
        ;({ wood, giant, soil } = grove)
        if (grove.bare) return
        const { s, land, sequoia } = grove,
          much = s.redwoodFerns,
          first = wood[0]
        const key = JSON.stringify([
          sequoia,
          soil,
          much,
          s.redwoodFlare,
          giant,
          wood.flatMap((tree): unknown[] =>
            tree.wood === 'stump'
              ? [tree]
              : tree.wood === 'tree'
                ? [[tree.x, tree.y, tree.z, tree.radius]]
                : [],
          ),
        ])
        if (key === laid && on === land) return
        laid = key
        on = land
        if (soil && first) {
          const foot = first.radius * (1.12 + 0.33 * s.redwoodFlare),
            reach = 10 * side * cell
          ground = readGround(20, first.x - reach, first.z - reach, (x, z) => {
            const u = x - first.x,
              v = z - first.z
            return first.y + soilRoll(u, v) + 0.26 * Math.exp(-Math.max(0, Math.hypot(u, v) - foot) / 0.5)
          })
          read = undefined
        } else if (!ground || read !== land) {
          // Nothing grows on the face of a lake cliff, or on the rock of a slide before it.
          ground = readGround(
            30,
            -14.4,
            -12,
            !lakeLand(s)
              ? land
              : (x, z) => {
                  const y = land(x, z)
                  return y < 5 ? -1 : y
                },
          )
          read = land
        }
        const shade = shadeOf(ground, grove)
        green = { ferns: [], young: [] }
        plantGround(ground, shade, much, sequoia, green)
        if (giant) plantGiant(giant, much * (sequoia ? 0.45 : 1.05), green)
        if (!soil)
          for (const tree of wood)
            if (tree.wood === 'stump') plantStump(tree, land, much * (sequoia ? 0.5 : 1.1), green)
        plots = layPlots(ground, shade, much, sequoia)
        carpet = giant ? layCarpet(giant, much, sequoia) : []
      },
      aim(sight, draw) {
        const { view, eye, pixels, level, sees } = sight
        for (const [i, tree] of wood.entries()) {
          if (!tree.broken && tree.wood !== 'stump') continue
          const at = trunkAt(tree, tree.length)
          const mesh =
            tree.wood === 'stump' && view === 'camera' && level > 1
              ? ([132, 26] as const)
              : ([48, 12] as const)
          if (sees(at.x, at.y, at.z, 3 * tree.radius)) draw('cut', { grid: mesh }, [i, tree.length, ...mesh])
        }
        const sun = view === 'sun',
          mirror = view === 'mirror'
        if (giant) drawGiant(giant, sight, draw)
        if (view === 'around') return
        /** Visits what is in view and larger than some pixels, the nearest first. */
        const near = (
          plants: readonly Plant[],
          least: number,
          show: (row: number[], away: number, size: number, plant: Plant) => void,
        ) => {
          seen.length = 0
          for (const plant of plants) {
            const { x, y, z, size } = plant
            plant.away = Math.max(
              0.4,
              Math.sqrt((x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2) - 0.5 * size,
            )
            if (pixels * size > least * plant.away && sees(x, y, z, 1.35 * size)) seen.push(plant)
          }
          seen.sort((a, b) => a.away - b.away)
          for (const plant of seen) show(plant.row, plant.away, plant.size, plant)
        }
        // The water shows little of what grows.
        near(green.ferns, sun ? 0 : mirror ? 30 : 7, (row, away, size) => {
          // Pieces along a frond, and how many fronds: fewer where they are small.
          const shown = sun ? 0 : (pixels * size) / away
          const [many, pieces] = sun
            ? ([13, 3] as const)
            : shown > 240 && level > 1 && !mirror
              ? ([fronds, 9] as const)
              : shown > 75
                ? ([fronds, 5] as const)
                : shown > 26
                  ? ([13, 3] as const)
                  : ([9, 2] as const)
          row[5] = many
          row[6] = pieces
          row[7] = 1 / pixels
          draw('fern', { quads: 2 * many * pieces }, row)
        })
        near(green.young, sun ? 0 : mirror ? 40 : 9, (row, away, size, { most }) => {
          const branches = pixels * size > 120 * away || sun ? most : Math.ceil(most * 0.6)
          row[5] = branches
          row[6] = 1 / pixels
          draw('young', { quads: stem + 2 * branches }, row)
        })
        if (sun) return
        if (soil) draw('soil', { grid: [96, 48] }, [96, 48, soil, 0])
        /** What lies and grows on a plot. */
        const strew = (row: number[], away: number, most: number) => {
          const metre = pixels / away
          const things = metre > 260 && level > 1 ? 46 : metre > 100 ? 30 : metre > 60 ? 12 : 0
          if (things) draw('bit', { quads: things }, row)
          if (!most) return
          const folded = metre > 150 && level > 1,
            leaves = metre > 70 ? 130 : metre > 40 ? 60 : 0
          row[55] = +folded
          if (leaves) draw('sorrel', { quads: leaves * (folded ? 3 : 1) }, row)
        }
        const strewn = view === 'camera' && level > 0
        near(plots, mirror ? 70 : 8, (row, away, _size, { most }) => {
          row[54] = 1 / pixels
          row[55] = 0
          if (!soil) draw('duff', { grid: [side, side] }, row)
          if (strewn) strew(row, away, most)
        })
        if (strewn)
          near(carpet, 20, (row, away, _size, { most }) => {
            row[54] = 1 / pixels
            row[55] = 0
            strew(row, away, most)
          })
      },
    }
  },
}
