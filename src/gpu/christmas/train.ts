import { giftUnit, heightIn, standReach, type Field } from '@waterfallsim/studio/graphics/christmas/heap'
import type { ChristmasTree, Point3 } from '@waterfallsim/studio/graphics/christmas/shape'

/** Waves in the height of the track on its way around: so many that it follows
 * the ground, and so few that no train derails. */
const waves = 4
/** A round track: its radius, its middle beside the trunk, the width of a car,
 * which all other measures of the train go by, and its height as a mean and
 * waves, for train.wgsl. */
export interface Track {
  radius: number
  x: number
  z: number
  wide: number
  bends: readonly number[]
}
/** The train has run this many widths of a car when its clock starts again. All
 * tracks are so long that every train is back where it began by then. */
export const lap = 5040
const lengths = Array.from({ length: 100 }, (_, i) => 36 + i).filter(length => lap % length === 0)
export function trackHeight({ bends }: Pick<Track, 'bends'>, azimuth: number) {
  let y = bends[0]!
  for (let k = 1; k <= waves; k++)
    y += bends[2 * k - 1]! * Math.cos(k * azimuth) + bends[2 * k]! * Math.sin(k * azimuth)
  return y
}
type Circle = Omit<Track, 'bends'>
type Bearing = readonly [cos: number, sin: number]
const bearing = (azimuth: number): Bearing => [Math.cos(azimuth), Math.sin(azimuth)]
const bearings = (count: number) =>
  Array.from({ length: count }, (_, k) => bearing((2 * Math.PI * k) / count))
const rough = bearings(24),
  fine = bearings(96)
const groundAt = (floor: Field, { radius, x, z, wide }: Circle, [cos, sin]: Bearing, side: number) =>
  heightIn(floor, x + (radius + side * wide) * cos, z + (radius + side * wide) * sin)
const highest = (floor: Field, circle: Circle, to: Bearing) =>
  Math.max(
    groundAt(floor, circle, to, -0.6),
    groundAt(floor, circle, to, 0),
    groundAt(floor, circle, to, 0.6),
  )
/** The highest of the ground under the sleepers. */
export const underTrack = (floor: Field, circle: Circle, azimuth: number) =>
  highest(floor, circle, bearing(azimuth))

const bed = 0.13
/** The least height over a round way that an engine can climb. */
function climb(under: readonly number[], radius: number) {
  const way = under.slice(),
    n = way.length,
    steep = (0.2 * 2 * Math.PI * radius) / n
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
  const { radius: size, skirt } = tree,
    tallest = 0.5 * size,
    found: { circle: Circle; worth: number }[] = []
  for (let share = 0.475; share < 1.2; share += 0.075) {
    const radius = share * size,
      round = 2 * Math.PI * radius,
      full = round / (0.62 * giftUnit(tree.height))
    const wide = round / lengths.reduce((a, b) => (Math.abs(b - full) < Math.abs(a - full) ? b : a))
    for (const off of [0, 0.15, 0.3, 0.45, 0.6])
      for (let i = 0; i < (off ? 12 : 1); i++) {
        const x = off * size * Math.cos((Math.PI * i) / 6),
          z = off * size * Math.sin((Math.PI * i) / 6),
          circle = { radius, x, z, wide }
        if (radius - off * size < 0.8 * standReach(tree) + 0.7 * wide) continue
        const under = rough.map(to => groundAt(floor, circle, to, 0)),
          way = climb(under, radius)
        const gaps = way.map((y, k) => y - Math.min(under[k]!, groundAt(floor, circle, rough[k]!, 0.6)))
        const most = Math.max(...gaps),
          mean = gaps.reduce((sum, y) => sum + y, 0) / rough.length
        if (most > tallest) continue
        found.push({
          circle,
          worth:
            2 * mean +
            1.5 * most +
            0.9 * Math.abs(radius - 1.05 * size) +
            0.25 * off * size +
            0.5 * Math.max(0, 0.85 * size - z - radius),
        })
      }
  }
  for (const { circle } of found.sort((a, b) => a.worth - b.worth).slice(0, 16)) {
    const { radius, x, z, wide } = circle,
      n = fine.length
    const under = fine.map(to => highest(floor, circle, to) + bed * wide),
      way = climb(under, radius),
      bends = [way.reduce((sum, y) => sum + y, 0) / n]
    for (let k = 1; k <= waves; k++)
      for (const part of [0, 1] as const)
        bends.push((2 / n) * way.reduce((sum, y, j) => sum + y * fine[(k * j) % n]![part], 0))
    const high = fine.map((_, k) => trackHeight({ bends }, (2 * Math.PI * k) / n)),
      raise = Math.max(...under.map((y, k) => y - high[k]!))
    bends[0]! += raise
    // Too tall a trestle, or a chimney in the boughs
    const bad = fine.some(
      (to, k) =>
        high[k]! + raise - groundAt(floor, circle, to, 0.6) > tallest ||
        (Math.hypot(x + radius * to[0], z + radius * to[1]) < 0.95 * size &&
          high[k]! + raise + 1.3 * wide > 1.5 * skirt),
    )
    if (!bad) yield { ...circle, bends }
  }
}

/** What a piece of the train is made of: 0 to 5 are the paints of the presents. */
const paint = {
  cloth: 0,
  trim: 1,
  dark: 2,
  light: 3,
  kraft: 4,
  white: 5,
  iron: 6,
  brass: 7,
  lamp: 8,
  wheel: 9,
  wood: 10,
  glass: 11,
  coal: 12,
  car: 13,
} as const
type Stuff = keyof typeof paint
/** How a piece lies, and what it does as the train moves. */
const poses = ['box', 'boiler', 'post', 'axle', 'rod', 'fixed', 'level', 'brace', 'strut'] as const
type Pose = (typeof poses)[number]
/** One piece, in widths of a car: the middle of it as forward, up and to the
 * right, its half sizes in the same order, and which car it belongs to, by the
 * distance of that behind the lamp of the engine. */
interface Piece {
  pose: Pose
  stuff: Stuff
  at: Point3
  half: Point3
  behind: number
}

/** Radius of the wheels of the engine and of the cars. */
const drive = 0.27,
  small = 0.16
function engine(): Piece[] {
  const list: Piece[] = [],
    add = (pose: Pose, stuff: Stuff, at: Point3, half: Point3) =>
      list.push({ pose, stuff, at, half, behind: 1.25 })
  add('box', 'iron', [0, 0.3, 0], [1.15, 0.07, 0.3])
  add('boiler', 'iron', [0.3, 0.72, 0], [0.72, 0.31, 0.31])
  add('boiler', 'iron', [1.06, 0.72, 0], [0.09, 0.33, 0.33])
  add('boiler', 'brass', [1.16, 0.72, 0], [0.025, 0.2, 0.2])
  for (const x of [-0.1, 0.32, 0.74]) add('boiler', 'brass', [x, 0.72, 0], [0.022, 0.323, 0.323])
  // Chimney, dome and whistle
  add('post', 'iron', [0.84, 1.16, 0], [0.085, 0.17, 0.085])
  add('post', 'brass', [0.84, 1.34, 0], [0.13, 0.035, 0.13])
  add('post', 'brass', [0.3, 1.06, 0], [0.12, 0.1, 0.12])
  add('post', 'brass', [-0.12, 1.09, 0], [0.03, 0.09, 0.03])
  add('box', 'cloth', [-0.76, 0.74, 0], [0.36, 0.4, 0.43])
  add('box', 'glass', [-0.72, 0.94, 0], [0.17, 0.13, 0.437])
  add('box', 'iron', [-0.78, 1.19, 0], [0.46, 0.035, 0.52])
  add('box', 'cloth', [-0.78, 1.245, 0], [0.36, 0.035, 0.4])
  add('box', 'brass', [-0.76, 0.4, 0], [0.37, 0.03, 0.44])
  // The lamp, and the plough before the wheels
  add('boiler', 'brass', [1.2, 1.08, 0], [0.07, 0.1, 0.1])
  add('boiler', 'lamp', [1.28, 1.08, 0], [0.012, 0.08, 0.08])
  add('box', 'cloth', [1.22, 0.27, 0], [0.05, 0.08, 0.42])
  add('box', 'iron', [1.32, 0.14, 0], [0.1, 0.06, 0.32])
  for (const z of [-0.37, 0.37]) {
    for (const x of [-0.72, -0.12, 0.48]) add('axle', 'wheel', [x, drive, z], [drive, drive, 0.045])
    add('axle', 'wheel', [0.98, small, z], [small, small, 0.04])
    add('rod', 'brass', [-0.12, drive, z * 1.18], [0.68, 0.032, 0.018])
    add('boiler', 'iron', [0.95, 0.38, z * 1.05], [0.17, 0.085, 0.085])
  }
  return list
}
function wagon(behind: number, long: number, body: Stuff, load: 'coal' | 'presents', turn: number): Piece[] {
  const list: Piece[] = [],
    add = (pose: Pose, stuff: Stuff, at: Point3, half: Point3) => list.push({ pose, stuff, at, half, behind })
  add('box', 'iron', [0, 0.28, 0], [long, 0.045, 0.3])
  add('box', 'iron', [long + 0.1, 0.28, 0], [0.12, 0.025, 0.04])
  add('box', body, [0, 0.37, 0], [long, 0.035, 0.45])
  for (const side of [-1, 1]) {
    add('box', body, [0, 0.52, 0.43 * side], [long, 0.16, 0.025])
    add('box', 'brass', [0, 0.69, 0.43 * side], [long + 0.01, 0.018, 0.034])
    add('box', body, [side * (long - 0.025), 0.52, 0], [0.025, 0.16, 0.43])
    for (const x of [-0.6 * long, 0.6 * long])
      add('axle', 'wheel', [x, small, 0.36 * side], [small, small, 0.04])
  }
  if (load === 'coal') add('box', 'coal', [0, 0.6, 0], [long - 0.06, 0.13, 0.39])
  else {
    const stuffs: readonly Stuff[] = ['white', 'cloth', 'light', 'trim', 'dark', 'kraft'],
      at = (i: number) => stuffs[(turn * 2 + i) % stuffs.length]!
    add('box', at(0), [-0.45 * long, 0.64, -0.06], [0.3, 0.24, 0.28])
    add('box', at(3), [-0.45 * long, 0.64, -0.06], [0.305, 0.245, 0.05])
    add('box', at(1), [0.35 * long, 0.57, 0.1], [0.34, 0.17, 0.24])
    add('box', at(4), [0.35 * long, 0.57, 0.1], [0.06, 0.175, 0.245])
    add('box', at(2), [0.42 * long, 0.84, 0.06], [0.17, 0.11, 0.15])
    add('box', at(5), [0.42 * long, 0.84, 0.06], [0.175, 0.115, 0.03])
  }
  return list
}
/** Engine, tender and four cars, from the lamp backward. */
const pieces: readonly Piece[] = [
  ...engine(),
  ...wagon(3.12, 0.52, 'cloth', 'coal', 0),
  ...(['car', 'cloth', 'car', 'cloth'] as const).flatMap((body, i) =>
    wagon(4.75 + 2.02 * i, 0.8, body, 'presents', i),
  ),
]
/** What every row ends with: see XmasWay in train.wgsl. */
const wayRow = ({ radius, x, z, bends }: Track) => [radius, ...bends, x, z]
/** Rows of the pieces: those that run, or the sleepers and trestles that carry the
 * rails. The last number of the third four is the mesh, which goes by the distance. */
function rowsOf(list: readonly Piece[], track: Track) {
  const way = wayRow(track)
  return list.map(({ pose, stuff, at, half, behind }) => [
    ...at,
    poses.indexOf(pose),
    ...half,
    paint[stuff],
    behind,
    track.wide,
    0,
    0,
    ...way,
  ])
}
export const trainRows = (track: Track) => rowsOf(pieces, track)
export function bedRows(track: Track, floor: Field) {
  const { radius, wide } = track,
    length = (2 * Math.PI * radius) / wide,
    list: Piece[] = [],
    sleepers = Math.round(length / 0.42),
    trestles = Math.round(length / 1.5)
  const add = (pose: Pose, at: Point3, half: Point3, behind: number) =>
    list.push({ pose, stuff: 'wood', at, half, behind })
  // Whatever stands still is that far from azimuth 0.
  for (let i = 0; i < sleepers; i++) add('fixed', [0, -0.1, 0], [0.095, 0.035, 0.6], (length * i) / sleepers)
  const step = length / trestles,
    posts = Array.from({ length: trestles }, (_, i) => {
      const azimuth = (2 * Math.PI * i) / trestles,
        high = trackHeight(track, azimuth) / wide
      if (high - bed - underTrack(floor, track, azimuth) / wide < 0.1) return undefined
      // How deep the post on the outside and the one on the inside go, each leaning away from the track
      return [-1, 1].map(side => {
        let low = 0
        for (let t = 0; t < 3; t++)
          low = high - groundAt(floor, track, bearing(azimuth), -side * (0.46 + 0.1 * low)) / wide
        return low - 0.3
      })
    })
  for (let i = 0; i < trestles; i++) {
    const deep = posts[i],
      next = posts[(i + 1) % trestles],
      behind = step * i,
      middle = behind + step / 2
    if (!deep) continue
    // Two beams under the sleepers, a bar across, and the posts
    for (const side of [-1, 1]) add('fixed', [0, -0.2, 0.4 * side], [0.8, 0.065, 0.06], behind)
    add('level', [0, -0.3, 0], [0.12, 0.06, 0.62], behind)
    for (const side of [-1, 1]) {
      const own = deep[(side + 1) / 2]!,
        other = next?.[(side + 1) / 2] ?? 0
      add('brace', [0, -0.3, 0.46 * side], [0.11, Math.max(0.05, own + 0.05), 0.1 * side], behind)
      // Planks crossed between this post and the next, with a rail below them
      const least = Math.min(own, other)
      if (least < 0.4) continue
      const out = side * (0.46 + 0.05 * least)
      for (const way of [-1, 1])
        add(
          'strut',
          [-0.5 * step * way, -0.3, out + 0.05 * way],
          [0.04, 0.85 * least, (step * way) / (0.85 * least)],
          middle,
        )
      if (least > 0.8)
        add(
          'level',
          [0, -0.3 - 0.85 * least, side * (0.46 + 0.085 * least)],
          [0.5 * step, 0.045, 0.04],
          middle,
        )
    }
  }
  return rowsOf(list, track)
}
/** Two rails, in pieces of the circle. */
export function railRows(track: Track, id: number) {
  const many = 24,
    way = wayRow(track)
  return Array.from({ length: 2 * many }, (_, i) => [
    (2 * Math.PI * Math.floor(i / 2)) / many,
    (2 * Math.PI) / many,
    i % 2 ? 0.36 : -0.36,
    track.wide,
    id,
    0,
    0,
    0,
    ...way,
  ])
}
/** Something that goes with the train without a body: which one, how far behind the lamp, and its own number. */
export const airRow = (track: Track, id: number, kind: number, behind: number, own: number) => [
  kind,
  behind,
  own,
  track.wide,
  id,
  0,
  0,
  0,
  ...wayRow(track),
]
/** Where the cars are, and half their lengths, for the shade under them. */
export const cars: readonly (readonly [behind: number, half: number])[] = [
  [1.25, 1.2],
  [3.12, 0.56],
  ...[0, 1, 2, 3].map(i => [4.75 + 2.02 * i, 0.84] as const),
]
