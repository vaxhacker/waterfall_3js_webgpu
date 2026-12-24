// The shape of a frozen fall: icicles that join into a column around the
// water, and the cone of spray and the snow below it. Plain numbers that
// follow from the settings and the ice clock alone.
import { designSurface } from './designer-flow'
import { riverFlow } from './discharge'
import { iceAge } from './ice-cone'
import { rockNoise } from './rock-profile'
import type { Settings } from './settings'

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, f: number) => a + (b - a) * f

/** One icicle. It hangs from its root, and its tip lies `drift` away from
 * straight below. A small bend follows the arc of the water. */
export interface Icicle {
  x: number; y: number; z: number
  length: number; radius: number
  drift: readonly [number, number]
  bend: number
  /** Wider than deep, along `turn`. Sheets between two icicles are very flat. */
  flat: number
  turn: number
  seed: number
  /** 0 is white and full of air, 1 so thin that the water shows through. */
  thin: number
  /** How far it has come, 0 to 1. */
  growth: number
  /** 1 for a drop that swells on a tip and falls `length` metres. */
  drop?: number
  /** 1 grows out of the ice behind it, 2 hangs from the frozen ground. */
  start?: number
}

type Spot = { x: number; y: number; z: number }
/** The mean path of the main falls: a place across (-.5 to .5) and a share of
 * the drop give a point in the scene. */
export type WaterPath = (x: number, h: number) => Spot

const outlet = { x: -.72, brink: 6.48, z: -3.26 } as const
const across = 17, down = 25

/** A small table of the falls, so that a time lapse reads it for nothing. */
export function waterPath(s: Settings, level = 0): WaterPath {
  const still = Object.assign(Object.create(s) as Settings, { pulse: 0, fallFlutter: 0, laminarRipple: 0 })
  const surface = designSurface(still, 0)
  const rows = Array.from({ length: down }, (_, j) => surface.station(j / (down - 1)))
  const table = Array.from({ length: across }, (_, i) => {
    const at = surface.filament(i / (across - 1) - .5)
    return rows.map((row) => at(row))
  })
  return (x, h) => {
    const u = clamp(x + .5) * (across - 1), t = Math.sqrt(clamp(h)) * (down - 1)
    const i = Math.min(across - 2, Math.floor(u)), j = Math.min(down - 2, Math.floor(t)), a = u - i, b = t - j
    const read = (key: 'x' | 'z') => mix(mix(table[i]![j]![key], table[i + 1]![j]![key], a),
      mix(table[i]![j + 1]![key], table[i + 1]![j + 1]![key], a), b)
    return { x: outlet.x + read('x'), y: mix(outlet.brink, level, clamp(h)), z: outlet.z + read('z') }
  }
}

/** Nothing is random here: the same scene grows the same ice every time. */
const chance = (i: number, salt: number) => {
  let h = Math.imul(i + 1, 374761393) ^ Math.imul(salt + 1, 668265263)
  h = Math.imul(h ^ h >>> 13, 1274126177)
  return ((h ^ h >>> 16) >>> 0) / 4294967296
}

/** Where on the outline of the falls a turn of 0 to 1 lies. The front takes
 * most of it: 0 is the left edge, .3 the middle of the front, .6 the right. */
function outline(turn: number) {
  const a = Math.PI * (turn < .62 ? turn / .62 : 1 + (turn - .62) / .38)
  return { x: -.5 * Math.cos(a), front: Math.sin(a), facing: Math.atan2(Math.sin(a), -Math.cos(a)) }
}

/** The part of the front that closes last, where the water stays in sight. */
const gap = { x: .13, wide: .2 } as const

/** Icicles in the order they are drawn: the big ones that carry the column,
 * the sheets between them, then the small ones on top. */
const kinds = [
  { count: 46, radius: [.032, .07], thin: 0, late: 0, pad: -.03, loose: .16, flat: 1.35 },
  { count: 24, radius: [.045, .02], thin: 1, late: .1, pad: -.09, loose: .02, flat: 0 },
  { count: 150, radius: [.014, .034], thin: .1, late: .04, pad: .04, loose: .16, flat: 1.1 },
  { count: 150, radius: [.009, .02], thin: .25, late: .08, pad: .06, loose: .2, flat: 1 },
] as const

/** Everything that hangs around the falls at this age. Colder only ever makes
 * an icicle longer and thicker. */
export function columnIcicles(s: Settings, path: WaterPath, age = iceAge(s), detail = 1): Icicle[] {
  if (!(s.iceColumn > 0) || !(age > 0)) return []
  const icicles: Icicle[] = [], drop = path(0, 0).y - path(0, 1).y
  const wide = Math.abs(path(.5, .3).x - path(-.5, .3).x)
  kinds.forEach((kind, k) => {
    const { count } = kind
    for (let i = 0; i < count; i++) {
      const luck = (salt: number) => chance(1000 * k + i, salt)
      // Low quality leaves small ones out. The others stay where they are.
      if (k > 1 && luck(10) > detail) continue
      const turn = (i + (k === 1 ? .5 : .1 + .8 * luck(1))) / count
      const { x, front, facing } = outline(turn)
      const open = front > 0 ? Math.exp(-(((x - gap.x) / gap.wide) ** 2)) : .35
      const birth = clamp(.05 + .16 * luck(2) + kind.late + .52 * open)
      const q = clamp((age * s.iceColumn - birth) / (.97 - birth))
      if (!(q > 0)) continue
      // Neighbors share the cold, so their lengths come in groups.
      const group = rockNoise(9.3 * turn, .5, 31), side = 1 - smooth(.1, .5, .5 - Math.abs(x))
      const starts = k < 2 || luck(3) < .3 ? 0 : .8 * luck(4) ** 1.1
      const full = k === 0 ? .22 + .95 * group * (.5 + .8 * luck(5)) + .22 * side
        : k === 1 ? .16 + .85 * group
        : k === 2 ? .08 + .5 * luck(5) * (.35 + group) : .03 + .2 * luck(5) ** 2
      const reach = full * (.16 + .84 * q ** .8)
      const from = path(x, starts), to = path(x, Math.min(1, starts + reach))
      // It stands off the water, less at the lip, where it hugs the stone. In
      // front the falls are three sheets deep.
      const stand = kind.pad + kind.loose * luck(9)
      const off = (h: number) => (.03 + .16 * smooth(0, .16, h) + stand * smooth(0, .1, h)) * (.6 + .4 * front)
      const ahead = (h: number) => .5 * Math.max(0, front) * smooth(.01, .22, h)
      const nx = Math.cos(facing), nz = Math.sin(facing), a = off(starts), b = off(starts + reach)
      const size = (kind.radius[0] + kind.radius[1] * luck(6) ** 1.5) * (.35 + .65 * Math.sqrt(q)) * s.iceRidge
      icicles.push({
        x: from.x + a * nx * .7, y: from.y + (starts ? .02 : .07 * luck(7)),
        z: from.z + a * nz + (starts ? ahead(starts) : -.14),
        length: Math.max(.03, reach * drop * mix(.72, 1.28, clamp(s.icicles / 5))),
        radius: size,
        drift: [to.x - from.x + (b - a) * nx * .7, (to.z - from.z) * (k < 2 ? 1 : .8) + (b - a) * nz +
          ahead(starts + reach) - (starts ? ahead(starts) : -.14)],
        bend: starts ? .8 : .42,
        flat: kind.flat || Math.max(1.5, .8 * wide / 10 / Math.max(.02, size)),
        turn: facing + Math.PI / 2,
        seed: 1 + 97 * luck(8), thin: kind.thin, growth: q, start: starts ? 1 : 0,
      })
    }
  })
  return icicles
}

/** The front of the rock as Terrain keeps it: the highest stone at x and a
 * depth of z - y. */
export type RockFace = (x: number, d: number) => number

/** Rows of thick icicles beside the falls, where a ledge stands out and water
 * seeps from under it. Only the stone decides where, so no setting moves one. */
export function seepIcicles(s: Settings, face: RockFace, path: WaterPath, level = 0, age = iceAge(s), detail = 1): Icicle[] {
  if (!(s.iceSeeps > 0) || !(age > 0)) return []
  const icicles: Icicle[] = [], step = .05
  const middle = path(0, .5).x, clear = Math.abs(path(.5, .7).x - path(-.5, .7).x) * .5 + .55
  for (let i = 0, x = -4.8; x < 2.8; i++, x += .085) {
    const luck = (salt: number) => chance(9000 + i, salt)
    if (Math.abs(x - middle) < clear) continue
    // The wettest beds: long stretches with a few dry ones between.
    const wet = rockNoise(.95 * x, 3.5, 71)
    if (wet < .62 - .34 * s.iceSeeps || luck(1) > .82) continue
    let best = 0, root: Spot | undefined
    for (let d = -6.6; d < -.6; d += step) {
      const y = face(x, d), under = face(x, d + 2 * step)
      if (y < level + .55 || y > 3.95 || y < 0) continue
      // Down a plumb wall the height falls as fast as d grows. More means the
      // stone steps back below: an edge that water drips from.
      const free = y - Math.max(level, under) - 2 * step
      if (free > .16 && free * (.7 + .6 * rockNoise(.6 * x, y, 13)) > best) {
        best = free
        root = { x, y, z: d + y }
      }
    }
    if (!root) continue
    const birth = .1 + .35 * luck(2) + .25 * (1 - wet), q = clamp((age - birth) / (.98 - birth))
    if (!(q > 0)) continue
    const thick = luck(3) < .28, below = root.y - level
    if (!thick && luck(15) > detail) continue
    const length = Math.min(below, (thick ? .75 + .9 * wet : .2 + .8 * luck(4) * wet) * Math.min(1.9, best + .75)) * (.15 + .85 * q)
    icicles.push({
      x: root.x + .04 * (luck(5) - .5), y: root.y + .02, z: root.z - .1 + .05 * luck(6), length,
      radius: (thick ? .032 + .04 * luck(7) : .01 + .022 * luck(7)) * (.4 + .6 * Math.sqrt(q)) * s.iceRidge,
      drift: [.03 * (luck(8) - .5), -.02], bend: 1, flat: thick ? 1.35 : 1.05, turn: Math.PI, seed: 1 + 97 * luck(9),
      thin: thick ? 0 : .2, growth: q,
    })
  }
  return icicles
}

/** The hole at the foot of the cone wears a fringe where the stream wets its edge. */
export function holeIcicles(s: Settings, { hole, height }: FrozenGround, age = iceAge(s)): Icicle[] {
  if (!hole.radius) return []
  return Array.from({ length: 22 }, (_, i): Icicle => {
    const luck = (salt: number) => chance(12000 + i, salt), a = Math.PI * (1.04 + .92 * (i + luck(1)) / 22)
    const q = clamp((age - .35 - .2 * luck(2)) / .5), r = hole.radius * (.86 + .16 * luck(3))
    return {
      x: hole.x + r * Math.cos(a), y: -1, z: hole.z + r * Math.sin(a) / .85, length: (.1 + .4 * luck(4) * Math.min(1, height)) * q,
      radius: (.008 + .02 * luck(5)) * s.iceRidge * Math.sqrt(q), drift: [0, .03], bend: 1, flat: 1.1, turn: Math.PI, seed: 201 + 97 * luck(6),
      thin: .3, growth: q, start: 2,
    }
  }).filter((i) => i.growth > 0)
}

/** Water runs down the icicles and drips from the thin tips. The picture's own
 * clock moves the drops, so nothing here changes while they fall. */
export function drips(icicles: readonly Icicle[], level = 0, most = 48): Icicle[] {
  const thin = icicles.filter((i) => i.radius < .05 && i.y - i.length > level + .3), step = Math.max(1, thin.length / most)
  return Array.from({ length: Math.min(most, thin.length) }, (_, k) => thin[Math.floor(k * step)]!).map((i): Icicle => ({
    x: i.x + i.drift[0], y: i.y - i.length, z: i.z + i.drift[1], length: i.y - i.length - level,
    radius: .007 + .005 * (i.seed % 1), drift: [0, 0], bend: 1, flat: 1, turn: 0, seed: i.seed, thin: 1, growth: i.growth, drop: 1,
  }))
}

/** The cone of frozen spray, the snow over the pool and the way the water
 * takes through it. Lengths in metres. */
export interface FrozenGround {
  x: number; z: number
  /** The crest of the falls runs this way over the cone, half this long. */
  along: readonly [number, number]
  half: number
  height: number
  radius: number
  /** Share of the pool that is frozen over. */
  cover: number
  /** Half the width of the water that stays open. */
  lead: number
  /** The one dark hole on the front of the cone. */
  hole: { x: number; z: number; radius: number }
  /** Still open on top while water falls into it. */
  crater: number
}

export function frozenGround(s: Settings, path: WaterPath, age = iceAge(s)): FrozenGround {
  // Early in the winter the falls wash away what freezes below them.
  const q = smooth(.16, 1, age), height = s.iceCone * .74 * outlet.brink * q ** .8
  const h = 1 - Math.min(.9, height / outlet.brink)
  const left = path(-.5, h), right = path(.5, h), middle = path(0, h), foot = path(0, 1)
  const dx = right.x - left.x, dz = right.z - left.z, long = Math.hypot(dx, dz) || 1
  const radius = s.iceConeWidth * (.55 + .62 * height)
  const flow = Math.sqrt(Math.max(0, riverFlow(s)) / 10.5)
  const lead = .17 + .34 * flow
  const x = mix(foot.x, middle.x, .7), z = mix(foot.z, middle.z, .7) + .3
  return {
    x, z, along: [dx / long, dz / long], half: .42 * long, height, radius,
    // Rock icicles alone leave the pool as it is.
    cover: s.iceGlaze * smooth(.12, .9, age) * clamp(4 * Math.max(s.iceColumn, s.iceCone)), lead,
    hole: { x: x + .22 * radius, z: z + 1.05 * radius, radius: height > .3 ? .13 + .38 * lead : 0 },
    crater: 1 - .75 * smooth(.6, 1, age),
  }
}
