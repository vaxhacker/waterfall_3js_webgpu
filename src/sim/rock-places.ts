import type { BoulderShape } from '@waterfallsim/studio/scene/boulder-shapes'
import type { Boulder, Boulders, RockPose } from '@waterfallsim/studio/scene/placed-rocks'
import { reachOf, wedge, type Stone } from '@waterfallsim/studio/scene/rock-pile'
import { rockMesh, type RockShape } from '@waterfallsim/studio/scene/rock-shapes'

/** A place for one boulder at the foot of the falls: its part in the pile, and
 * where it stands alone. Every boulder stands in the pool, so one looks as
 * settled as all eight. In meters, for falls 5.4 m wide. */
interface Place {
  /** From the middle of the falls to the middle of the boulder. */
  x: number
  /** Half its width at the waterline, and its top above the pool. */
  wide: number; top: number
  /** How far it stands out from the falling water. */
  out: number
  /** The way a boulder faces here before it is turned, in degrees. */
  yaw: number
}

/** From the front row to the back. No two are the same size, no two tops are
 * level, the tallest stands off the middle, and each one behind shows between
 * two in front of it, as in a dry stone wall. */
export const places: readonly Place[] = [
  { x: -.62, wide: 1.07, top: 1.35, out: .20, yaw: 20 },
  { x: 1.08, wide: .82, top: .85, out: .35, yaw: 100 },
  { x: -1.88, wide: .62, top: .60, out: .36, yaw: 200 },
  { x: 1.90, wide: .54, top: .52, out: .42, yaw: 300 },
  { x: .40, wide: .78, top: 1.95, out: -.15, yaw: 60 },
  { x: -1.46, wide: .72, top: 1.65, out: -.05, yaw: 160 },
  { x: -.46, wide: .95, top: 3.10, out: -.45, yaw: 340 },
  { x: 1.60, wide: .66, top: 1.28, out: .12, yaw: 250 },
]
/** How each shape fills its place: across, up and out. */
const fill: Record<BoulderShape, readonly [number, number, number]> = {
  Round: [1, 1, .95], Dome: [1.10, .84, 1], Block: [.98, .94, .92], Wedge: [1.03, 1, .92], Tooth: [.98, 1.10, .92],
}

/** A boulder cut to its place, in falls 5.4 m wide: how it stands with its
 * middle at the falls, and what the pile knows of it. */
interface Cut extends Pick<Stone, 'half' | 'deep' | 'top' | 'reach' | 'sides'> { shape: RockShape; yaw: number; size: number; form: RockPose['form']; x: number; y: number; z: number }
const known = new Map<string, Cut>()
function cutFor(index: number, { shape, turn }: Boulder) {
  const key = `${index} ${shape} ${turn}`, had = known.get(key)
  if (had) return had
  const place = places[index]!, [across, up, deep] = fill[shape]
  const cut = place.top / place.wide > 1.7 ? 'tall' : 'low', mesh = `${cut} ${shape}` as const, yaw = (place.yaw + 90 * turn) % 360
  const { vertices } = rockMesh(mesh), c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180)
  const points: number[][] = [[], [], []]
  for (let i = 0; i < vertices.length; i += 8) {
    const x = vertices[i]!, z = vertices[i + 2]!
    points[0]!.push(c * x + s * z)
    points[1]!.push(vertices[i + 1]!)
    points[2]!.push(c * z - s * x)
  }
  const [X, Y, Z] = points.map(list => [Math.min(...list), Math.max(...list)]) as [[number, number], [number, number], [number, number]]
  // The mesh stands with this share of its height under the pool.
  const down = cut === 'tall' ? .6 / 3.35 : .6 / 1.9
  const half = place.wide * across, top = place.top * up, size = 2 * half / (X[1] - X[0]), tall = top / (1 - down) / (size * (Y[1] - Y[0]))
  // A small one is nearly as long into the falls as a big one, as in a dry
  // stone wall, so that every strand that comes down on it finds it.
  const long = Math.max(.6, place.wide * .82 * deep), thick = 2 * long / (size * (Z[1] - Z[0]))
  const x = -size * (X[0] + X[1]) / 2, y = top - size * tall * Y[1], z = -size * thick * (Z[0] + Z[1]) / 2
  const plan = points[1]!.flatMap((v, i) => y + size * tall * v < 0 ? [] : [x + size * points[0]![i]!, z + size * thick * points[2]![i]!])
  const sides = Array.from({ length: 24 }, (): [number, number] => [Infinity, -Infinity])
  points[1]!.forEach((v, i) => {
    const at = x + size * points[0]![i]!, step = Math.min(23, Math.floor((y + size * tall * v) / top * 24))
    for (let n = 0; n <= step; n++) sides[n] = [Math.min(sides[n]![0], at), Math.max(sides[n]![1], at)]
  })
  const made: Cut = { shape: mesh, yaw, size, form: [1, round(tall), round(thick)], x, y, z, half, deep: long, top, sides, reach: reachOf(plan) }
  known.set(key, made)
  return made
}
// Without the + 0, some would be -0.
const round = (v: number) => Number(v.toFixed(3)) + 0

export type Falls = (y: number) => { x: number; z: number }[]
/** How far falls lean back for every meter up. */
const upright = .16
const mean = (list: readonly number[]) => list.reduce((sum, v) => sum + v, 0) / list.length
const within = (v: number, most: number) => Math.min(most, Math.max(-most, v))
/** How far out the water comes down at a height, on the whole. */
const depth = (falls: Falls, y: number) => mean(falls(y).map(p => p.z))
/** The falls the places are fitted to, at chest height: their middle and
 * width, and how much farther out they come down to the right (`turn`) and
 * higher up (`lean`), for every meter. All of it changes smoothly with them. */
export function footing(falls: Falls) {
  const strands = falls(1.2), across = strands.map(p => p.x), left = Math.min(...across), right = Math.max(...across), width = right - left
  const center = mean(across), out = mean(strands.map(p => p.z)), offs = strands.map(p => [p.x - center, p.z - out] as const)
  // Falls seen edge-on swing past the eye fast, so a steep turn counts for less.
  const turn = mean(offs.map(([x, z]) => x * z)) / (.01 + mean(offs.map(([x, z]) => x * x + .5 * z * z)))
  // The banks don't stand farther apart in the widest falls.
  const size = Math.min(1.08, Math.max(.62, width / 5.4))
  return { middle: (left + right) / 2, width, center, turn: within(turn, .3), lean: within((depth(falls, 2.4) - out) / 1.2, .4), size }
}

/** `high` is where the water comes down on the pile, on the whole. */
interface Arranged { stones: readonly (Stone & { cut: Cut } | null)[]; high: number }
const laid = new Map<string, Arranged>()
/** Every pile is laid once, in falls 5.4 m wide, and stands the same way in
 * all others. So none of its boulders jumps when the falls change. */
function lay(pile: Boulders): Arranged {
  const key = pile.map(b => b ? b.shape + b.turn : '').join(), had = laid.get(key)
  if (had) return had
  const cuts = pile.map((rock, i) => rock && cutFor(i, rock)), high = .6 * mean(cuts.flatMap(cut => cut ? cut.top : []))
  const stones = cuts.map((cut, i) => {
    if (!cut) return null
    const { wide, top, x, out } = places[i]!
    // The water leans back a little, so a tall one stands farther back.
    return { ...cut, cut, x, z: 0, weight: wide * top, out: out + upright * (high - .6 * cut.top), low: i < 4 }
  })
  wedge(stones.filter(s => s !== null))
  const made = { stones, high }
  if (laid.size > 255) laid.clear()
  laid.set(key, made)
  return made
}
/** Where every boulder of a pile stands, one entry for each place. */
export function layPile(falls: Falls, pile: Boulders): (RockPose | null)[] {
  const { stones, high } = lay(pile), { middle, width, center, turn, lean, size: k } = footing(falls), out = depth(falls, Math.max(.2, k * high))
  const reach = (side: number, squeeze: number) => stones.reduce((far, s) => s ? Math.max(far, side * squeeze * s.x + s.half) : far, -Infinity)
  // Narrow falls squeeze a wide pile, and it stands as far under them as it can.
  const close = Math.max(.72, Math.min(1, (width / k - .6) / (reach(1, 1) + reach(-1, 1)))), right = k * reach(1, close), left = -k * reach(-1, close)
  const off = (left + right) / 2, foot = middle - off + within(off, Math.max(0, (width - right + left) / 2))
  // Tall ones follow falls that come farther out higher up. The other way, they would part from the low ones.
  const more = Math.max(0, lean + upright)
  return stones.map((s, i) => {
    if (!s) return null
    const { cut } = s, x = foot + k * close * s.x, z = out + turn * (x - center) + k * (s.z + more * (.6 * s.top - high))
    return {
      shape: cut.shape, material: pile[i]!.material, yaw: cut.yaw, size: round(k * cut.size), form: cut.form,
      x: round(x + k * cut.x), y: round(k * cut.y), z: round(z + k * cut.z),
    }
  })
}
