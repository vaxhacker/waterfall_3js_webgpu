import { giftUnit, heightIn, standReach, type Field } from './heap'
import type { ChristmasTree, Point3 } from './shape'

/** Waves in the height of the track on its way around: so many that it follows
 * the ground, and so few that no train derails. */
const waves = 4
/** A round track: its radius, its middle beside the trunk, the width of a car,
 * which all other measures of the train go by, and its height as a mean and
 * waves, for train.wgsl. */
export interface Track { radius: number; x: number; z: number; wide: number; bends: readonly number[] }
/** The train has run this many widths of a car when its clock starts again. All
 * tracks are so long that every train is back where it began by then. */
export const lap = 5040
const lengths = Array.from({ length: 100 }, (_, i) => 36 + i).filter((length) => lap % length === 0)
export function trackHeight({ bends }: Pick<Track, 'bends'>, azimuth: number) {
  let y = bends[0]!
  for (let k = 1; k <= waves; k++) y += bends[2 * k - 1]! * Math.cos(k * azimuth) + bends[2 * k]! * Math.sin(k * azimuth)
  return y
}
type Circle = Omit<Track, 'bends'>
type Bearing = readonly [cos: number, sin: number]
const bearing = (azimuth: number): Bearing => [Math.cos(azimuth), Math.sin(azimuth)]
const bearings = (count: number) => Array.from({ length: count }, (_, k) => bearing(2 * Math.PI * k / count))
const rough = bearings(24), fine = bearings(96)
const groundAt = (floor: Field, { radius, x, z, wide }: Circle, [cos, sin]: Bearing, side: number) => heightIn(floor, x + (radius + side * wide) * cos, z + (radius + side * wide) * sin)
const highest = (floor: Field, circle: Circle, to: Bearing) => Math.max(groundAt(floor, circle, to, -.6), groundAt(floor, circle, to, 0), groundAt(floor, circle, to, .6))
/** The highest of the ground under the sleepers. */
export const underTrack = (floor: Field, circle: Circle, azimuth: number) => highest(floor, circle, bearing(azimuth))

const bed = .13
/** The least height over a round way that an engine can climb. */
function climb(under: readonly number[], radius: number) {
  const way = under.slice(), n = way.length, steep = .2 * 2 * Math.PI * radius / n
  for (let turn = 0; turn < 2; turn++) {
    for (let k = 0; k < n; k++) way[k] = Math.max(way[k]!, way[(k + n - 1) % n]! - steep)
    for (let k = n - 1; k >= 0; k--) way[k] = Math.max(way[k]!, way[(k + 1) % n]! - steep)
  }
  return way
}
/** Ways for a train around the tree that look right, the best first: wide, out
 * in front of the boughs or below them, and on short trestles at most. The
 * middle can be beside the trunk, where a slope leaves more room. Many spots on
 * a rock have none. */
export function* tracksOf(tree: ChristmasTree, floor: Field): Generator<Track> {
  const { radius: size, skirt } = tree, tallest = .5 * size, found: { circle: Circle; worth: number }[] = []
  for (let share = .475; share < 1.2; share += .075) {
    const radius = share * size, round = 2 * Math.PI * radius, full = round / (.62 * giftUnit(tree.height))
    const wide = round / lengths.reduce((a, b) => Math.abs(b - full) < Math.abs(a - full) ? b : a)
    for (const off of [0, .15, .3, .45, .6]) for (let i = 0; i < (off ? 12 : 1); i++) {
      const x = off * size * Math.cos(Math.PI * i / 6), z = off * size * Math.sin(Math.PI * i / 6), circle = { radius, x, z, wide }
      if (radius - off * size < .8 * standReach(tree) + .7 * wide) continue
      const under = rough.map((to) => groundAt(floor, circle, to, 0)), way = climb(under, radius)
      const gaps = way.map((y, k) => y - Math.min(under[k]!, groundAt(floor, circle, rough[k]!, .6)))
      const most = Math.max(...gaps), mean = gaps.reduce((sum, y) => sum + y, 0) / rough.length
      if (most > tallest) continue
      found.push({ circle, worth: 2 * mean + 1.5 * most + .9 * Math.abs(radius - 1.05 * size) + .25 * off * size + .5 * Math.max(0, .85 * size - z - radius) })
    }
  }
  for (const { circle } of found.sort((a, b) => a.worth - b.worth).slice(0, 16)) {
    const { radius, x, z, wide } = circle, n = fine.length
    const under = fine.map((to) => highest(floor, circle, to) + bed * wide), way = climb(under, radius), bends = [way.reduce((sum, y) => sum + y, 0) / n]
    for (let k = 1; k <= waves; k++) for (const part of [0, 1] as const) bends.push(2 / n * way.reduce((sum, y, j) => sum + y * fine[k * j % n]![part], 0))
    const high = fine.map((_, k) => trackHeight({ bends }, 2 * Math.PI * k / n)), raise = Math.max(...under.map((y, k) => y - high[k]!))
    bends[0]! += raise
    // Too tall a trestle, or a chimney in the boughs
    const bad = fine.some((to, k) => high[k]! + raise - groundAt(floor, circle, to, .6) > tallest
      || Math.hypot(x + radius * to[0], z + radius * to[1]) < .95 * size && high[k]! + raise + 1.3 * wide > 1.5 * skirt)
    if (!bad) yield { ...circle, bends }
  }
}

/** What a piece of the train is made of: 0 to 5 are the paints of the presents. */
const paint = { cloth: 0, trim: 1, dark: 2, light: 3, kraft: 4, white: 5, iron: 6, brass: 7, lamp: 8, wheel: 9, wood: 10, glass: 11, coal: 12, car: 13 } as const
type Stuff = keyof typeof paint
/** How a piece lies, and what it does as the train moves. */
const poses = ['box', 'boiler', 'post', 'axle', 'rod', 'fixed', 'level', 'brace', 'strut'] as const
type Pose = (typeof poses)[number]
/** One piece, in widths of a car: the middle of it as forward, up and to the
 * right, its half sizes in the same order, and which car it belongs to, by the
 * distance of that behind the lamp of the engine. */
interface Piece { pose: Pose; stuff: Stuff; at: Point3; half: Point3; behind: number }

/** Radius of the wheels of the engine and of the cars. */
const drive = .27, small = .16
function engine(): Piece[] {
  const list: Piece[] = [], add = (pose: Pose, stuff: Stuff, at: Point3, half: Point3) => list.push({ pose, stuff, at, half, behind: 1.25 })
  add('box', 'iron', [0, .3, 0], [1.15, .07, .3])
  add('boiler', 'iron', [.3, .72, 0], [.72, .31, .31])
  add('boiler', 'iron', [1.06, .72, 0], [.09, .33, .33])
  add('boiler', 'brass', [1.16, .72, 0], [.025, .2, .2])
  for (const x of [-.1, .32, .74]) add('boiler', 'brass', [x, .72, 0], [.022, .323, .323])
  // Chimney, dome and whistle
  add('post', 'iron', [.84, 1.16, 0], [.085, .17, .085])
  add('post', 'brass', [.84, 1.34, 0], [.13, .035, .13])
  add('post', 'brass', [.3, 1.06, 0], [.12, .1, .12])
  add('post', 'brass', [-.12, 1.09, 0], [.03, .09, .03])
  add('box', 'cloth', [-.76, .74, 0], [.36, .4, .43])
  add('box', 'glass', [-.72, .94, 0], [.17, .13, .437])
  add('box', 'iron', [-.78, 1.19, 0], [.46, .035, .52])
  add('box', 'cloth', [-.78, 1.245, 0], [.36, .035, .4])
  add('box', 'brass', [-.76, .4, 0], [.37, .03, .44])
  // The lamp, and the plough before the wheels
  add('boiler', 'brass', [1.2, 1.08, 0], [.07, .1, .1])
  add('boiler', 'lamp', [1.28, 1.08, 0], [.012, .08, .08])
  add('box', 'cloth', [1.22, .27, 0], [.05, .08, .42])
  add('box', 'iron', [1.32, .14, 0], [.1, .06, .32])
  for (const z of [-.37, .37]) {
    for (const x of [-.72, -.12, .48]) add('axle', 'wheel', [x, drive, z], [drive, drive, .045])
    add('axle', 'wheel', [.98, small, z], [small, small, .04])
    add('rod', 'brass', [-.12, drive, z * 1.18], [.68, .032, .018])
    add('boiler', 'iron', [.95, .38, z * 1.05], [.17, .085, .085])
  }
  return list
}
function wagon(behind: number, long: number, body: Stuff, load: 'coal' | 'presents', turn: number): Piece[] {
  const list: Piece[] = [], add = (pose: Pose, stuff: Stuff, at: Point3, half: Point3) => list.push({ pose, stuff, at, half, behind })
  add('box', 'iron', [0, .28, 0], [long, .045, .3])
  add('box', 'iron', [long + .1, .28, 0], [.12, .025, .04])
  add('box', body, [0, .37, 0], [long, .035, .45])
  for (const side of [-1, 1]) {
    add('box', body, [0, .52, .43 * side], [long, .16, .025])
    add('box', 'brass', [0, .69, .43 * side], [long + .01, .018, .034])
    add('box', body, [side * (long - .025), .52, 0], [.025, .16, .43])
    for (const x of [-.6 * long, .6 * long]) add('axle', 'wheel', [x, small, .36 * side], [small, small, .04])
  }
  if (load === 'coal') add('box', 'coal', [0, .6, 0], [long - .06, .13, .39])
  else {
    const stuffs: readonly Stuff[] = ['white', 'cloth', 'light', 'trim', 'dark', 'kraft'], at = (i: number) => stuffs[(turn * 2 + i) % stuffs.length]!
    add('box', at(0), [-.45 * long, .64, -.06], [.3, .24, .28])
    add('box', at(3), [-.45 * long, .64, -.06], [.305, .245, .05])
    add('box', at(1), [.35 * long, .57, .1], [.34, .17, .24])
    add('box', at(4), [.35 * long, .57, .1], [.06, .175, .245])
    add('box', at(2), [.42 * long, .84, .06], [.17, .11, .15])
    add('box', at(5), [.42 * long, .84, .06], [.175, .115, .03])
  }
  return list
}
/** Engine, tender and four cars, from the lamp backward. */
const pieces: readonly Piece[] = [
  ...engine(), ...wagon(3.12, .52, 'cloth', 'coal', 0),
  ...(['car', 'cloth', 'car', 'cloth'] as const).flatMap((body, i) => wagon(4.75 + 2.02 * i, .8, body, 'presents', i)),
]
/** What every row ends with: see XmasWay in train.wgsl. */
const wayRow = ({ radius, x, z, bends }: Track) => [radius, ...bends, x, z]
/** Rows of the pieces: those that run, or the sleepers and trestles that carry the
 * rails. The last number of the third four is the mesh, which goes by the distance. */
function rowsOf(list: readonly Piece[], track: Track) {
  const way = wayRow(track)
  return list.map(({ pose, stuff, at, half, behind }) => [...at, poses.indexOf(pose), ...half, paint[stuff], behind, track.wide, 0, 0, ...way])
}
export const trainRows = (track: Track) => rowsOf(pieces, track)
export function bedRows(track: Track, floor: Field) {
  const { radius, wide } = track, length = 2 * Math.PI * radius / wide, list: Piece[] = [], sleepers = Math.round(length / .42), trestles = Math.round(length / 1.5)
  const add = (pose: Pose, at: Point3, half: Point3, behind: number) => list.push({ pose, stuff: 'wood', at, half, behind })
  // Whatever stands still is that far from azimuth 0.
  for (let i = 0; i < sleepers; i++) add('fixed', [0, -.1, 0], [.095, .035, .6], length * i / sleepers)
  const step = length / trestles, posts = Array.from({ length: trestles }, (_, i) => {
    const azimuth = 2 * Math.PI * i / trestles, high = trackHeight(track, azimuth) / wide
    if (high - bed - underTrack(floor, track, azimuth) / wide < .1) return undefined
    // How deep the post on the outside and the one on the inside go, each leaning away from the track
    return [-1, 1].map((side) => {
      let low = 0
      for (let t = 0; t < 3; t++) low = high - groundAt(floor, track, bearing(azimuth), -side * (.46 + .1 * low)) / wide
      return low - .3
    })
  })
  for (let i = 0; i < trestles; i++) {
    const deep = posts[i], next = posts[(i + 1) % trestles], behind = step * i, middle = behind + step / 2
    if (!deep) continue
    // Two beams under the sleepers, a bar across, and the posts
    for (const side of [-1, 1]) add('fixed', [0, -.2, .4 * side], [.8, .065, .06], behind)
    add('level', [0, -.3, 0], [.12, .06, .62], behind)
    for (const side of [-1, 1]) {
      const own = deep[(side + 1) / 2]!, other = next?.[(side + 1) / 2] ?? 0
      add('brace', [0, -.3, .46 * side], [.11, Math.max(.05, own + .05), .1 * side], behind)
      // Planks crossed between this post and the next, with a rail below them
      const least = Math.min(own, other)
      if (least < .4) continue
      const out = side * (.46 + .05 * least)
      for (const way of [-1, 1]) add('strut', [-.5 * step * way, -.3, out + .05 * way], [.04, .85 * least, step * way / (.85 * least)], middle)
      if (least > .8) add('level', [0, -.3 - .85 * least, side * (.46 + .085 * least)], [.5 * step, .045, .04], middle)
    }
  }
  return rowsOf(list, track)
}
/** Two rails, in pieces of the circle. */
export function railRows(track: Track, id: number) {
  const many = 24, way = wayRow(track)
  return Array.from({ length: 2 * many }, (_, i) => [2 * Math.PI * Math.floor(i / 2) / many, 2 * Math.PI / many, i % 2 ? .36 : -.36, track.wide, id, 0, 0, 0, ...way])
}
/** Something that goes with the train without a body: which one, how far behind the lamp, and its own number. */
export const airRow = (track: Track, id: number, kind: number, behind: number, own: number) => [kind, behind, own, track.wide, id, 0, 0, 0, ...wayRow(track)]
/** Where the cars are, and half their lengths, for the shade under them. */
export const cars: readonly (readonly [behind: number, half: number])[] = [[1.25, 1.2], [3.12, .56], ...[0, 1, 2, 3].map((i) => [4.75 + 2.02 * i, .84] as const)]
