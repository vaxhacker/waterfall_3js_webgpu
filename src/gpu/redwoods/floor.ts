import shader from './floor.wgsl'
import bake from './floor-bake.wgsl'
import type { Settings } from '../../sim/settings'
import type { Grove, RedwoodImage, RedwoodPart, Sight } from './parts'
import { dice, trunkAt, type Land, type Redwood } from './sites'

export const floorLeaves: RedwoodImage = {
  label: 'Redwood floor', shader: bake, size: [[256, 512], [512, 1024]], layers: 5, draw: 'bakeFloor', halve: 'bakePlain',
}

/** Wood that lies or stands broken and is drawn like a trunk. The fallen giant
 * is rotten and has a shape of its own, see `fallenGiant`. */
export function fallenWood(_s: Settings, _standing: readonly Redwood[], _land: Land): Redwood[] {
  return []
}

/** The fallen giant: an axis from the end on the bank to the far end. */
export interface Giant {
  x: number; y: number; z: number
  along: readonly [number, number, number]
  radius: number
  /** Radius at the far end, as a share. */
  share: number
  long: number
  seed: number
}
/** One log from the right bank into the pool, or across the gorge above the falls. */
export function fallenGiant(s: Settings, land: Land): Giant | undefined {
  if (s.redwoodLog === 'None') return
  const pool = s.redwoodLog === 'In the pool', radius = pool ? .27 * s.redwoodGirth * .5 + .56 : .36 * s.redwoodGirth * .5 + .35
  // It fell between two giants. The thicker they are, the shorter is what came to lie between them.
  const root = 8.9 - .45 * Math.max(0, s.redwoodGirth - 4.6)
  const from = pool ? [root, 0, 6.88 - .105 * (root - 1.2)] : [6.4, land(6.4, -5.2) + radius * .8, -5.2]
  const to = pool ? [1.2, .30 * radius, 6.88] : [-8.6, land(-8.6, -4.4) + radius * .8, -4.4]
  // The broken end lies in the water, and the rest as high as the stones under it.
  if (pool) for (let i = 1; i <= 24; i++) {
    const t = i / 24, ground = land(to[0]! + (from[0]! - to[0]!) * t, to[2]! + (from[2]! - to[2]!) * t)
    if (t > .2) from[1] = Math.min(5.5, Math.max(from[1]!, to[1]! + (ground + .50 * radius - to[1]!) / t))
  }
  const span = [to[0]! - from[0]!, to[1]! - from[1]!, to[2]! - from[2]!] as const, long = Math.hypot(...span)
  return { x: from[0]!, y: from[1]!, z: from[2]!, along: [span[0] / long, span[1] / long, span[2] / long], radius, share: .80, long, seed: .37 }
}
/** Its surface without knots, bark and moss, as redLogRadius in floor.wgsl. Bearing 0 is the upper side. */
export function giantAt({ x, y, z, along: [ax, ay, az], radius, share, long, seed }: Giant, a: number, h: number, sunk = 0) {
  const flat = Math.hypot(ax, az) || 1, bx = -az / flat, bz = ax / flat
  const ux = -bz * ay, uy = bz * ax - bx * az, uz = bx * ay
  const r = radius * (1 + (share - 1) * h / long) * (1 - .06 * Math.cos(2 * a) + .030 * Math.sin(2 * a + seed * 19 + .8 * h)
    + .024 * Math.sin(3 * a - seed * 31 - 1.3 * h) + .016 * Math.sin(5 * a + seed * 11 + 2.1 * h)) - sunk
  const c = Math.cos(a), t = Math.sin(a), n = [ux * c + bx * t, uy * c, uz * c + bz * t] as const
  return { x: x + ax * h + n[0] * r, y: y + ay * h + n[1] * r, z: z + az * h + n[2] * r, n }
}

/** Metres of a cell of ground, and cells along one side of a plot. */
const cell = .16, side = 6
/** Fronds of a whole fern, as RED_FRONDS, and quads of a young stem, as RED_STEM. */
const fronds = 17, stem = 6
const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v))
const smooth = (low: number, high: number, v: number) => { const t = clamp((v - low) / (high - low)); return t * t * (3 - 2 * t) }
/** The ground around an example tree rolls a little, as redSoilRoll in floor.wgsl. */
const soilRoll = (x: number, z: number) =>
  .07 * Math.sin(.61 * x + .33 * z) + .05 * Math.sin(1.27 * z - .44 * x + 2) + .025 * Math.sin(2.3 * x + 1.9 * z + 1)

/** Slow noise from 0 to 1, the same in every grove. */
const patches = (() => {
  const size = 64, random = dice(77), table = Float32Array.from({ length: size * size }, random)
  return (x: number, z: number) => {
    const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
    const at = (p: number, q: number) => table[(p & 63) + size * (q & 63)]!
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
  }
})()

/** How far the heart of an old stump has sunk at a share of the way in from its rim, as in redStumpTop. */
const stumpBowl = (share: number, radius: number) => .30 * radius * smooth(.12, .72, share)

/** Something that is drawn as one instance: where it is, how large, and its numbers. */
interface Plant {
  x: number; y: number; z: number; size: number
  /** Its numbers for the shader. `aim` fills in those that depend on the eye. */
  row: number[]
  /** Branches of a young tree, or how much sorrel grows on a plot. */
  most: number
  away: number
}
const plant = (x: number, y: number, z: number, size: number, row: number[], most = 0): Plant => ({ x, y, z, size, row, most, away: 0 })
interface Floor { plots: Plant[]; ferns: Plant[]; young: Plant[] }

/** One number for a corner of a plot, see redUnpack in floor.wgsl. */
const pack = (y: number, cover: number, open: number, lush: number) =>
  Math.round(clamp((y + 1) * 500, 0, 4095)) * 2048 + Math.round(15 * clamp(cover)) * 128 + Math.round(7 * clamp(open)) * 16 + Math.round(15 * clamp(lush))

/** Read the ground around the trees and settle what lies and grows on it. A
 * setting only adds or takes away; nothing that stays moves. */
function layFloor({ s, wood, sequoia, land, soil }: Grove, giant: Giant | undefined): Floor {
  const much = s.redwoodFerns, first = wood[0]
  const across = soil ? 20 : 30, n = across * side + 1
  const west = soil && first ? first.x - .5 * across * side * cell : -14.4, north = soil && first ? first.z - .5 * across * side * cell : -12
  const place = (i: number) => west + i * cell, row = (j: number) => north + j * cell
  const raw = new Float32Array(n * n), level = new Float32Array(n * n), broad = new Float32Array(n * n)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++)
    raw[i + n * j] = soil && first ? first.y + soilRoll(place(i) - first.x, row(j) - first.z) : land(place(i), row(j))
  /** Means over squares, one direction after the other. */
  const blur = (from: Float32Array, to: Float32Array, reach: number) => {
    const half = new Float32Array(n * n)
    for (const [source, target, step, next] of [[from, half, 1, n], [half, to, n, 1]] as const) for (let k = 0; k < n; k++) {
      let sum = 0
      const at = (i: number) => source[k * next + clamp(i, 0, n - 1) * step]!
      for (let i = -reach; i <= reach; i++) sum += at(i)
      for (let i = 0; i < n; i++) {
        target[k * next + i * step] = sum / (2 * reach + 1)
        sum += at(i + reach + 1) - at(i - reach)
      }
    }
  }
  blur(raw, level, 1)
  blur(raw, broad, 4)
  // How near the trees are, the sky they leave open, and where one stands.
  const shelter = new Float32Array(n * n), open = new Float32Array(n * n).fill(1), taken = new Uint8Array(n * n)
  const around = (x: number, z: number, reach: number, visit: (k: number, far: number) => void) => {
    const i0 = Math.max(0, Math.ceil((x - reach - west) / cell)), i1 = Math.min(n - 1, Math.floor((x + reach - west) / cell))
    const j0 = Math.max(0, Math.ceil((z - reach - north) / cell)), j1 = Math.min(n - 1, Math.floor((z + reach - north) / cell))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) visit(i + n * j, Math.hypot(place(i) - x, row(j) - z))
  }
  for (const { x, z, radius, wood: kind } of wood) {
    if (kind !== 'tree' && kind !== 'stump') continue
    const foot = radius * (1.12 + .33 * s.redwoodFlare), reach = 2.8 + 3.2 * Math.min(1.6, radius)
    around(x, z, foot + 2.2 * reach, (k, far) => {
      const gap = far - foot
      shelter[k] = Math.max(shelter[k]!, Math.exp(-((Math.max(0, gap) / reach) ** 2)))
      open[k] = open[k]! * (1 - .55 * Math.exp(-Math.max(0, gap) / .55))
      if (gap < -.25 * radius) taken[k] = 1
      if (soil) level[k] = level[k]! + .26 * Math.exp(-Math.max(0, gap) / .5)
    })
  }
  if (giant) {
    const [ax, , az] = giant.along, flat = ax * ax + az * az
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const dx = place(i) - giant.x, dz = row(j) - giant.z, h = (dx * ax + dz * az) / flat
      if (h < -.4 || h > giant.long + .4) continue
      const off = Math.hypot(dx - ax * h, dz - az * h) / giant.radius, k = i + n * j
      // Under a log that lies high there is still ground, only darker.
      const above = giant.y + giant.along[1] * h - giant.radius - level[k]!
      if (off < 1 && above < .5) taken[k] = 1
      open[k] = open[k]! * (1 - .6 * (1 - smooth(.8, 1.5, off)) * (1 - smooth(0, 1.5, above)))
    }
  }
  const slope = (k: number) => {
    const i = k % n, j = (k - i) / n, x0 = Math.max(0, i - 1), x1 = Math.min(n - 1, i + 1), z0 = Math.max(0, j - 1), z1 = Math.min(n - 1, j + 1)
    return Math.hypot((level[x1 + n * j]! - level[x0 + n * j]!) / ((x1 - x0) * cell), (level[i + n * z1]! - level[i + n * z0]!) / ((z1 - z0) * cell))
  }
  const cover = new Float32Array(n * n), lush = new Float32Array(n * n), steep = new Float32Array(n * n)
  for (let k = 0; k < n * n; k++) {
    const i = k % n, x = place(i), z = row((k - i) / n), y = level[k]!
    const fall = steep[k] = slope(k), dry = smooth(.06, .22, y), near = shelter[k]!
    if (!dry || near < .02) continue
    // Litter gathers in hollows and slides off whatever is steep or stands out.
    const hollow = clamp((broad[k]! - y) * 3, -.5, .5)
    cover[k] = dry * smooth(.12, .55, near) * (1 - smooth(.55, 1.25, fall)) * clamp(.86 + hollow + .75 * (patches(x * .8, z * .8) - .5) + (sequoia ? .15 : 0))
    if (sequoia || taken[k]) continue
    const wish = .62 * patches(x * .55 + 9, z * .55) + .38 * patches(x * 1.7, z * 1.7 + 5) + .16 * near
    lush[k] = dry * (1 - smooth(.7, 1.3, fall)) * Math.min(1, 4 * much) * smooth(0, .22, wish - 1.02 + .62 * much)
  }

  // Sword ferns: thick around the trunks, in groups between them. Every place
  // is rolled, also those that stay empty.
  const ferns: Plant[] = [], young: Plant[] = [], random = dice(4711), each = .66
  const at = (x: number, z: number) => clamp(Math.round((x - west) / cell), 0, n - 1) + n * clamp(Math.round((z - north) / cell), 0, n - 1)
  const upright = (x: number, z: number) => {
    const e = 2 * cell, dx = level[at(x + e, z)]! - level[at(x - e, z)]!, dz = level[at(x, z + e)]! - level[at(x, z - e)]!, norm = Math.hypot(dx, 2 * e, dz)
    return [-dx / norm, 2 * e / norm, -dz / norm] as const
  }
  const span = across * side * cell
  for (let v = 0; v < span; v += each) for (let u = 0; u < span; u += each) {
    const x = west + u + each * random(), z = north + v + each * random(), big = random(), seed = random(), chance = random(), sort = random()
    const k = at(x, z), y = level[k]!, near = shelter[k]!
    if (taken[k] || y < .28 || steep[k]! > 1.7) continue
    const group = smooth(.34, .66, .7 * patches(x * .42 + 21, z * .42) + .3 * patches(x * 1.1, z * 1.1 + 33))
    // What a place can hold is settled first, so that more ferns never take a young tree away.
    const tree = sort < .035
    if (!tree && chance < much * Math.sqrt(near) * (.16 + 1.5 * group) * (sequoia ? .14 : 1)) {
      const size = (.50 + .72 * big ** 1.3) * (sequoia ? .7 : 1), seat = Math.min(y, raw[k]!) - .05
      ferns.push(plant(x, seat, z, size, [x, seat, z, seed, size, 0, 0, 0, ...upright(x, z), .55 + .45 * open[k]!]))
    } else if (tree && chance < 1.2 * much * near * (sequoia ? .5 : 1)) {
      const tall = .45 + 2.1 * big ** 2
      young.push(plant(x, y, z, tall, [x, y - .03, z, seed, tall, 0, 0, .6 + .4 * open[k]!], Math.round(16 + 12 * tall)))
    }
  }
  // The dark under each plant.
  for (const { x, z, size } of ferns) around(x, z, .55 * size, (k, far) => { open[k] = open[k]! * (1 - .55 * (1 - smooth(.1, .55, far / size))) })

  // What has seeded itself on the giant.
  if (giant) {
    const roll = dice(2203)
    for (let h = .7; h < giant.long - 1.1; h += .30 + .34 * roll()) {
      const a = (roll() - .5) * 1.9, chance = roll(), big = roll(), seed = roll(), sort = roll()
      if (chance > much * (sequoia ? .45 : 1.05)) continue
      const { x, y, z, n: up } = giantAt(giant, a, h, .02)
      if (y < .35) continue
      if (sort < .36) {
        const tall = (.30 + 1.45 * big ** 2) * (1 - .45 * Math.abs(a))
        young.push(plant(x, y, z, tall, [x, y - .02, z, seed, tall, 0, 0, 1], Math.round(14 + 12 * tall)))
      } else {
        const size = .34 + .46 * big
        ferns.push(plant(x, y, z, size, [x, y, z, seed, size, 0, 0, 0, ...up, 1]))
      }
    }
  }

  // And what grows in and around old stumps, also out where no plots are laid.
  if (!soil) for (const tree of wood) {
    if (tree.wood !== 'stump') continue
    const roll = dice(Math.round(tree.seed * 1e6) + 17), top = trunkAt(tree, tree.length)
    for (let i = 0; i < 14; i++) {
      const turn = 2 * Math.PI * roll(), chance = roll(), big = roll(), seed = roll(), inside = i < 5, share = roll()
      if (chance > much * (sequoia ? .5 : 1.1)) continue
      const away = tree.radius * (inside ? .15 + .55 * share : 1.45 + 1.1 * share)
      const x = (inside ? top.x : tree.x) + Math.cos(turn) * away, z = (inside ? top.z : tree.z) + Math.sin(turn) * away
      const y = inside ? top.y - stumpBowl(1 - away / tree.radius, tree.radius) : land(x, z) - .04
      if (y < .14) continue
      const tall = .5 + 1.5 * big ** 2
      const size = (inside ? .4 : .55) + .5 * big
      if (inside && i < 2) young.push(plant(x, y, z, tall, [x, y - .03, z, seed, tall, 0, 0, .9], Math.round(16 + 12 * tall)))
      else ferns.push(plant(x, y, z, size, [x, y, z, seed, size, 0, 0, 0, 0, 1, 0, .9]))
    }
  }

  const plots: Plant[] = [], salt = dice(911)
  for (let v = 0; v < across; v++) for (let u = 0; u < across; u++) {
    const seed = salt(), corners: number[] = []
    let most = 0, green = 0, low = Infinity, high = -Infinity
    for (let j = 0; j <= side; j++) for (let i = 0; i <= side; i++) {
      const k = u * side + i + n * (v * side + j), y = level[k]!
      most = Math.max(most, cover[k]!, lush[k]!)
      green = Math.max(green, lush[k]!)
      low = Math.min(low, y)
      high = Math.max(high, y)
      corners.push(pack(y, cover[k]!, open[k]!, lush[k]!))
    }
    if (most < .15) continue
    const x = place(u * side), z = row(v * side), half = .5 * side * cell
    plots.push(plant(x + half, (low + high) / 2, z + half, Math.hypot(half, half, (high - low) / 2) + .15, [x, z, cell, seed, ...corners, 0, 0, 0], +(green > .1)))
  }
  return { plots, ferns, young }
}

/** Pieces of the giant around it, and metres along one. */
const wedges = 8, piece = 1.15
/** Pixels between two corners of the giant for previews, Low, High and Ultra. */
const apart = [14, 11, 6, 5] as const
const meshes = [5, 9, 16, 26, 38] as const

export const floor: RedwoodPart = {
  shader,
  passes: {
    log: { vertex: 'redLogVS', fragment: 'redLogFS', sun: 'redLogSun', rows: 5 },
    break: { vertex: 'redLogVS', fragment: 'redBreakFS', sun: 'redLogSun', rows: 5 },
    shard: { vertex: 'redShardVS', fragment: 'redShardFS', rows: 5 },
    duff: { vertex: 'redDuffVS', fragment: 'redDuffFS', rows: 14 },
    bit: { vertex: 'redBitVS', fragment: 'redBitFS', rows: 14 },
    sorrel: { vertex: 'redSorrelVS', fragment: 'redSorrelFS', rows: 14 },
    fern: { vertex: 'redFernVS', fragment: 'redFernFS', sun: 'redFernSun', sunCut: 'redFernCut', rows: 3 },
    young: { vertex: 'redYoungVS', fragment: 'redYoungFS', sun: 'redYoungSun', sunCut: 'redYoungGap', rows: 2 },
    cut: { vertex: 'redCutVS', fragment: 'redCutFS', sun: 'redCutSun', rows: 1 },
    soil: { vertex: 'redSoilVS', fragment: 'redSoilFS', rows: 1, alone: true },
  },
  create() {
    let wood: Grove['wood'] = [], soil = 0
    let giant: Giant | undefined
    let ground: Floor = { plots: [], ferns: [], young: [] }
    const seen: Plant[] = []
    return {
      grow(grove) {
        ({ wood, soil } = grove)
        giant = soil || !wood.length ? undefined : fallenGiant(grove.s, grove.land)
        ground = layFloor(grove, giant)
      },
      aim({ view, eye, pixels, level, sees }: Sight, draw) {
        for (const [i, tree] of wood.entries()) {
          if (!tree.broken && tree.wood !== 'stump') continue
          const at = trunkAt(tree, tree.length)
          const mesh = tree.wood === 'stump' && view === 'camera' && level > 1 ? [132, 26] as const : [48, 12] as const
          if (sees(at.x, at.y, at.z, 3 * tree.radius)) draw('cut', { grid: mesh }, [i, tree.length, ...mesh])
        }
        const sun = view === 'sun', still = sun || view === 'around'
        const far = (x: number, y: number, z: number) => Math.hypot(x - eye.x, y - eye.y, z - eye.z)
        if (giant) {
          const { x, y, z, along, radius, share, long, seed } = giant, tiles = Math.max(1, Math.round(2 * Math.PI * radius / .8))
          const head = [x, y, z, radius, ...along, long, seed, share, tiles, 1 / pixels]
          const pieces: { away: number; mesh: number; row: number[] }[] = []
          const rows = Math.ceil(long / piece)
          for (let j = 0; j < rows; j++) for (let i = 0; i < wedges; i++) {
            const a0 = (2 * i / wedges - 1) * Math.PI, a1 = a0 + 2 * Math.PI / wedges, h0 = long * j / rows, h1 = long * (j + 1) / rows
            const middle = giantAt(giant, (a0 + a1) / 2, (h0 + h1) / 2), { n } = middle
            if (!sees(middle.x, middle.y, middle.z, .85 * radius + .4)) continue
            const dx = eye.x - middle.x, dy = eye.y - middle.y, dz = eye.z - middle.z, away = Math.max(.4, Math.hypot(dx, dy, dz) - .7 * radius)
            // Its far side, but for what stands out past the edge.
            if (!still && n[0] * dx + n[1] * dy + n[2] * dz < -.62 * Math.hypot(dx, dy, dz) - .1 * radius) continue
            const wish = still ? sun ? 10 : 6 : Math.max(2 * Math.PI / wedges * radius, h1 - h0) * pixels / away / apart[level]!
            pieces.push({ away, mesh: meshes.find((size) => size >= wish) ?? meshes.at(-1)!, row: [...head, a0, a1, h0, h1] })
          }
          pieces.sort((a, b) => a.away - b.away)
          for (const { mesh, row } of pieces) draw('log', { grid: [mesh + 2, mesh + 2] }, [...row, mesh, mesh, 0, 0])
          for (const end of [1, 2]) {
            const at = giantAt(giant, 0, end === 1 ? long : 0, radius)
            if (!sees(at.x, at.y, at.z, 1.6 * radius)) continue
            const near = !still && level > 1 && pixels * radius / far(at.x, at.y, at.z) > 70
            const mesh = still ? [32, 8] as const : near ? [168, 30] as const : [72, 14] as const
            draw('break', { grid: mesh }, [...head, 0, 0, 0, 0, ...mesh, end, 0])
            if (!still) draw('shard', { quads: 2 * (near ? 90 : 40) }, [...head, 0, 0, 0, 0, 0, 0, end, 0])
          }
        }
        if (view === 'around') return
        /** Visits what is in view and larger than some pixels, the nearest first. */
        const near = (plants: readonly Plant[], least: number, show: (row: number[], away: number, size: number, plant: Plant) => void) => {
          seen.length = 0
          for (const plant of plants) {
            const { x, y, z, size } = plant
            plant.away = Math.max(.4, far(x, y, z) - .5 * size)
            if (pixels * size > least * plant.away && sees(x, y, z, 1.35 * size)) seen.push(plant)
          }
          seen.sort((a, b) => a.away - b.away)
          for (const plant of seen) show(plant.row, plant.away, plant.size, plant)
        }
        const { ferns, young, plots } = ground
        near(ferns, sun ? 0 : 7, (row, away, size) => {
          // Pieces along a frond, and how many fronds: fewer where they are small.
          const shown = sun ? 0 : pixels * size / away
          const [many, pieces] = sun ? [13, 3] as const : shown > 240 && level > 1 ? [fronds, 9] as const : shown > 75 ? [fronds, 5] as const : shown > 26 ? [13, 3] as const : [9, 2] as const
          row[5] = many
          row[6] = pieces
          row[7] = 1 / pixels
          draw('fern', { quads: 2 * many * pieces }, row)
        })
        near(young, sun ? 0 : 9, (row, away, size, { most }) => {
          const branches = pixels * size > 120 * away || sun ? most : Math.ceil(most * .6)
          row[5] = branches
          row[6] = 1 / pixels
          draw('young', { quads: stem + 2 * branches }, row)
        })
        if (sun) return
        if (soil) draw('soil', { grid: [96, 48] }, [96, 48, soil, 0])
        near(plots, view === 'mirror' ? 30 : 8, (row, away, _size, { most }) => {
          const metre = pixels / away
          row[54] = 1 / pixels
          row[55] = 0
          if (!soil) draw('duff', { grid: [side, side] }, row)
          if (view !== 'camera' || !level) return
          const things = metre > 260 && level > 1 ? 46 : metre > 90 ? 30 : metre > 40 ? 12 : 0
          if (things) draw('bit', { quads: things }, row)
          if (!most) return
          const folded = metre > 150 && level > 1, leaves = metre > 60 ? 130 : metre > 28 ? 60 : 0
          row[55] = +folded
          if (leaves) draw('sorrel', { quads: leaves * (folded ? 3 : 1) }, row)
        })
      },
    }
  },
}
