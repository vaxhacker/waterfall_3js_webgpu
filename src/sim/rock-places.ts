import type { BoulderShape } from './boulder-shapes'
import type { Boulder, Boulders, RockPose } from './placed-rocks'
import { reachOf, wedge, type Stone } from './rock-pile'
import { rockMesh, type RockShape } from './rock-shapes'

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
interface Cut extends Pick<Stone, 'half' | 'deep' | 'top'> { reach: number[]; shape: RockShape; yaw: number; size: number; form: RockPose['form']; x: number; y: number; z: number }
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
  const made: Cut = { shape: mesh, yaw, size, form: [1, round(tall), round(thick)], x, y, z, half, deep: long, top, reach: reachOf(plan) }
  known.set(key, made)
  return made
}
const round = (v: number) => Number(v.toFixed(3))

export type Falls = (y: number) => { x: number; z: number }[]
/** The falls the places are fitted to: middle and width at chest height. */
export function footing(falls: Falls) {
  const across = falls(1.2).map(p => p.x), left = Math.min(...across), right = Math.max(...across), width = right - left
  // The banks don't stand farther apart in the widest falls.
  const size = Math.min(1.08, Math.max(.62, width / 5.4))
  // Narrow falls bring the places closer together than they shrink them.
  return { middle: (left + right) / 2, width, size, spread: Math.min(1.12, Math.max(.5, width / 5.4)) }
}

/** How far out the falls come down at x. Strands lie in two layers: this is
 * between the two nearest. */
function waterAt(strands: ReturnType<Falls>, x: number) {
  let [near, next] = [strands[0]!, strands[1]!]
  if (Math.abs(next.x - x) < Math.abs(near.x - x)) [near, next] = [next, near]
  for (let i = 2; i < strands.length; i++) {
    const p = strands[i]!, far = Math.abs(p.x - x)
    if (far < Math.abs(near.x - x)) [near, next] = [p, near]
    else if (far < Math.abs(next.x - x)) next = p
  }
  return (near.z + next.z) / 2
}

/** Where every boulder of a pile stands, one entry for each place. Its place
 * says how big a boulder is and which part it has in the pile. The others
 * decide where it comes to rest. */
export function layPile(falls: Falls, pile: Boulders): (RockPose | null)[] {
  const { middle, width, size: k, spread } = footing(falls), stones = pile.map((rock, i): Stone & { cut: Cut } | null => {
    if (!rock) return null
    const { wide, top, x, out } = places[i]!, cut = cutFor(i, rock), strands = falls(Math.max(.2, .6 * k * cut.top))
    return {
      cut, x: spread * x, z: 0, half: k * cut.half, deep: k * cut.deep, top: k * cut.top, weight: wide * top, out: k * out,
      reach: cut.reach.map(r => k * r), water: at => waterAt(strands, middle + at),
    }
  })
  wedge(stones.filter(s => s !== null), width / 2)
  return stones.map((s, i) => s && {
    shape: s.cut.shape, material: pile[i]!.material, yaw: s.cut.yaw, size: round(k * s.cut.size), form: s.cut.form,
    x: round(middle + s.x + k * s.cut.x), y: round(k * s.cut.y), z: round(s.z + k * s.cut.z),
  })
}

/** Where a boulder stands when it is the only one. */
export function stand(falls: Falls, index: number, rock: Boulder): RockPose {
  return layPile(falls, places.map((_, i) => i === index ? rock : null))[index]!
}
