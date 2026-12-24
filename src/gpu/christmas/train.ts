import { giftUnit, heightIn, type Field } from './heap'
import type { ChristmasTree, Point3 } from './shape'

/** Waves in the height of the track on its way around: so many that it follows
 * the ground, and so few that no train derails. */
const waves = 5
/** A round track: its radius, the width of a car, which all other measures of the
 * train go by, and its height as a mean and waves, for train.wgsl. */
export interface Track { radius: number; wide: number; bends: readonly number[] }
/** The train has run this many widths of a car when its clock starts again. All
 * tracks are so long that every train is back where it began by then. */
export const lap = 5040
const lengths = Array.from({ length: 100 }, (_, i) => 40 + i).filter((length) => lap % length === 0)
export function trackHeight({ bends }: Track, azimuth: number) {
  let y = bends[0]!
  for (let k = 1; k <= waves; k++) y += bends[2 * k - 1]! * Math.cos(k * azimuth) + bends[2 * k]! * Math.sin(k * azimuth)
  return y
}
/** The highest of the ground under the sleepers. */
export const underTrack = (floor: Field, { radius, wide }: Pick<Track, 'radius' | 'wide'>, azimuth: number) =>
  Math.max(...[-.55, 0, .55].map((side) => heightIn(floor, (radius + side * wide) * Math.cos(azimuth), (radius + side * wide) * Math.sin(azimuth))))

const around = 96, bed = .13
/** The gentlest way around the tree. It never dips into the ground, and stands
 * on trestles where that falls away. A narrow circle has a smaller train. */
export function layTrack(tree: ChristmasTree, floor: Field): Track {
  const best = 1.05 * tree.radius
  let track: Track | undefined, least = Infinity
  for (let share = .38; share < 1.25; share += .06) {
    const radius = share * best, round = 2 * Math.PI * radius, full = round / (.52 * giftUnit(tree.height))
    const wide = round / lengths.reduce((a, b) => Math.abs(b - full) < Math.abs(a - full) ? b : a)
    const steep = .14 * 2 * Math.PI * radius / around, under = Array.from({ length: around }, (_, k) => underTrack(floor, { radius, wide }, 2 * Math.PI * k / around) + bed * wide)
    // A slope that an engine can climb, over everything in the way.
    const way = under.slice()
    for (let turn = 0; turn < 2; turn++) {
      for (let k = 0; k < around; k++) way[k] = Math.max(way[k]!, way[(k + around - 1) % around]! - steep)
      for (let k = around - 1; k >= 0; k--) way[k] = Math.max(way[k]!, way[(k + 1) % around]! - steep)
    }
    const bends = [way.reduce((sum, y) => sum + y, 0) / around]
    for (let k = 1; k <= waves; k++) for (const wave of [Math.cos, Math.sin]) bends.push(2 / around * way.reduce((sum, y, j) => sum + y * wave(2 * Math.PI * k * j / around), 0))
    const over = under.map((y, k) => trackHeight({ radius, wide, bends }, 2 * Math.PI * k / around) - y), raise = -Math.min(...over)
    bends[0]! += raise
    const air = over.reduce((sum, y) => sum + y + raise, 0) / around, high = Math.max(...over) + raise
    const worth = air + .6 * high + .3 * Math.abs(radius - best)
    if (worth < least) { track = { radius, wide, bends }; least = worth }
  }
  return track!
}

/** What a piece of the train is made of: 0 to 5 are the paints of the presents. */
const paint = { cloth: 0, trim: 1, dark: 2, light: 3, kraft: 4, white: 5, iron: 6, brass: 7, lamp: 8, wheel: 9, wood: 10, glass: 11, coal: 12 } as const
type Stuff = keyof typeof paint
/** How a piece lies, and what it does as the train moves. */
const poses = ['box', 'boiler', 'post', 'axle', 'rod', 'fixed', 'level', 'brace'] as const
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
  add('boiler', 'cloth', [.3, .72, 0], [.72, .31, .31])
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
  add('box', 'dark', [-.78, 1.245, 0], [.36, .035, .4])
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
  ...(['dark', 'cloth', 'dark', 'cloth'] as const).flatMap((body, i) => wagon(4.75 + 2.02 * i, .8, body, 'presents', i)),
]
/** What every row ends with: see XmasWay in train.wgsl. */
const wayRow = ({ radius, bends }: Track) => [radius, ...bends]
/** Rows of the pieces: those that run, or the sleepers and trestles that carry the
 * rails. The last number of the third four is the mesh, which goes by the distance. */
function rowsOf(list: readonly Piece[], track: Track, id: number) {
  const way = wayRow(track)
  return list.map(({ pose, stuff, at, half, behind }) => [...at, poses.indexOf(pose), ...half, paint[stuff], behind, track.wide, id, 0, ...way])
}
export const trainRows = (track: Track, id: number) => rowsOf(pieces, track, id)
export function bedRows(track: Track, floor: Field, id: number) {
  const { radius, wide } = track, length = 2 * Math.PI * radius / wide, list: Piece[] = [], sleepers = Math.round(length / .42), trestles = Math.round(length / 2.4)
  // Whatever stands still is that far from azimuth 0.
  for (let i = 0; i < sleepers; i++) list.push({ pose: 'fixed', stuff: 'wood', at: [0, -.1, 0], half: [.09, .035, .5], behind: length * i / sleepers })
  for (let i = 0; i < trestles; i++) {
    const behind = length * i / trestles, azimuth = 2 * Math.PI * i / trestles, high = trackHeight(track, azimuth) / wide
    if (high - underTrack(floor, track, azimuth) / wide < .35) continue
    list.push({ pose: 'level', stuff: 'wood', at: [0, -.2, 0], half: [.1, .07, .58], behind })
    let low = 0
    // A post leans outward by its third number, and goes a little into the ground.
    for (const side of [-1, 1]) {
      let deep = 0
      for (let t = 0; t < 3; t++) {
        const out = radius - (.42 + .06 * deep) * side * wide
        deep = high - heightIn(floor, out * Math.cos(azimuth), out * Math.sin(azimuth)) / wide
      }
      low = Math.max(low, deep)
      list.push({ pose: 'brace', stuff: 'wood', at: [0, -.2, .42 * side], half: [.09, Math.max(.1, deep), .06 * side], behind })
    }
    for (let y = 1.1; y < low - .5; y += 1.7) list.push({ pose: 'level', stuff: 'wood', at: [0, -.2 - y, 0], half: [.06, .07, .56 + .06 * y], behind })
  }
  return rowsOf(list, track, id)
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
