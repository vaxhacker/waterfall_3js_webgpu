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
  { count: 34, radius: [.085, .1], thin: 0, late: 0, pad: 0, flat: 1.25 },
  { count: 26, radius: [.05, .02], thin: 1, late: .1, pad: -.06, flat: 0 },
  { count: 84, radius: [.032, .045], thin: .1, late: .05, pad: .05, flat: 1.1 },
  { count: 130, radius: [.012, .022], thin: .25, late: .1, pad: .1, flat: 1 },
] as const

/** Everything that hangs around the falls at this age. Colder only ever makes
 * an icicle longer and thicker. */
export function columnIcicles(s: Settings, path: WaterPath, age = iceAge(s), detail = 1): Icicle[] {
  if (!(s.iceColumn > 0) || !(age > 0)) return []
  const icicles: Icicle[] = [], drop = path(0, 0).y - path(0, 1).y
  let index = 0
  kinds.forEach((kind, k) => {
    const count = Math.round(kind.count * (k < 2 ? 1 : detail))
    for (let i = 0; i < count; i++, index++) {
      const luck = (salt: number) => chance(1000 * k + i, salt)
      // Whole numbers of turns apart from a little shift, so no two gaps are alike.
      const turn = (i + (k === 1 ? .5 : .15 + .7 * luck(1))) / count
      const { x, front, facing } = outline(turn)
      const open = front > 0 ? Math.exp(-(((x - gap.x) / gap.wide) ** 2)) : .35
      const birth = clamp(.06 + .16 * luck(2) + kind.late + .5 * open)
      const q = clamp((age * s.iceColumn - birth) / (.97 - birth))
      if (!(q > 0)) continue
      // Neighbors share the cold, so their lengths come in groups.
      const group = rockNoise(7.3 * turn, .5, 31), side = 1 - smooth(.1, .5, .5 - Math.abs(x))
      const starts = k < 2 || luck(3) < .34 ? 0 : .74 * luck(4) ** 1.2 * (.4 + .6 * age)
      const full = k === 0 ? .5 + .75 * group + .25 * side
        : k === 1 ? .42 + .75 * group
        : k === 2 ? .12 + .5 * luck(5) * (.4 + group) : .05 + .24 * luck(5) ** 2
      const from = path(x, starts), reach = full * (.18 + .82 * q ** .8)
      const to = path(x, Math.min(1, starts + reach))
      // It stands off the water, less at the lip, where it hugs the stone.
      const off = (h: number) => (.03 + .2 * smooth(0, .16, h) + kind.pad * smooth(0, .1, h)) * (.55 + .9 * front)
      const nx = Math.cos(facing), nz = Math.sin(facing)
      const a = off(starts), b = off(starts + reach)
      const size = (kind.radius[0] + kind.radius[1] * luck(6)) * (.35 + .65 * Math.sqrt(q)) * s.iceRidge
      const wide = Math.abs(path(.5, .3).x - path(-.5, .3).x)
      icicles.push({
        x: from.x + a * nx * .7, y: from.y + (starts ? .02 : .05 * luck(7)), z: from.z + a * nz,
        length: Math.max(.03, reach * drop * mix(.72, 1.28, clamp(s.icicles / 5))),
        radius: size,
        drift: [to.x - from.x + (b - a) * nx * .7, (to.z - from.z) * (k < 2 ? 1 : .8) + (b - a) * nz],
        bend: starts ? .8 : .5,
        flat: kind.flat || Math.max(1.5, .75 * wide / 11 / Math.max(.02, size)),
        turn: facing + Math.PI / 2,
        seed: 1 + 97 * luck(8), thin: kind.thin, growth: q,
      })
    }
  })
  return icicles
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
  const x = mix(foot.x, middle.x, .7), z = mix(foot.z, middle.z, .7)
  return {
    x, z, along: [dx / long, dz / long], half: .42 * long, height, radius,
    cover: s.iceGlaze * smooth(.12, .9, age), lead,
    hole: { x: x + .22 * radius, z: z + 1.05 * radius, radius: height > .3 ? .16 + .5 * lead : 0 },
    crater: 1 - .75 * smooth(.6, 1, age),
  }
}
