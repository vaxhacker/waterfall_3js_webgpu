import { cross, giftUnit, heightIn, type Field, type Gift } from './heap'
import type { ChristmasTree, Point3 } from './shape'

/** Waves in the height of the track on its way around: so many that it follows
 * the ground, and so few that no train derails. */
const waves = 5
/** A round track: its radius, and its height as a mean and waves, for train.wgsl. */
export interface Track { radius: number; bends: readonly number[]; ground: (azimuth: number) => number }
/** Width of a car in meters. All other measures of the train go by it. */
export const carWidth = (height: number) => giftUnit(height) * .34
export function trackHeight({ bends }: Track, azimuth: number) {
  let y = bends[0]!
  for (let k = 1; k <= waves; k++) y += bends[2 * k - 1]! * Math.cos(k * azimuth) + bends[2 * k]! * Math.sin(k * azimuth)
  return y
}

const around = 96
/** The gentlest way around the presents. It never dips into the ground, and
 * stands on trestles where that falls away. */
export function layTrack(tree: ChristmasTree, ground: Field, gifts: readonly Gift[]): Track {
  const wide = carWidth(tree.height)
  let inside = .75 * tree.radius
  for (const { at, side, up, wide: w, deep } of gifts) {
    const front = cross(side, up)
    for (const a of [-.5, .5]) for (const b of [-.5, .5]) inside = Math.max(inside, Math.hypot(at[0] + side[0] * w * a + front[0] * deep * b, at[2] + side[2] * w * a + front[2] * deep * b))
  }
  inside += .85 * wide
  const farthest = Math.max(inside + .01, ground.reach - wide)
  let best: Track | undefined, least = Infinity
  for (let i = 0; i <= 10; i++) {
    const radius = inside + (farthest - inside) * i / 10, steep = .16 * 2 * Math.PI * radius / around, under: number[] = []
    const at = (azimuth: number) => Math.max(...[-.6, 0, .6].map((side) => heightIn(ground, (radius + side * wide) * Math.cos(azimuth), (radius + side * wide) * Math.sin(azimuth))))
    for (let k = 0; k < around; k++) under.push(at(2 * Math.PI * k / around))
    // A slope that an engine can climb, over everything in the way.
    const way = under.slice()
    for (let turn = 0; turn < 2; turn++) {
      for (let k = 0; k < around; k++) way[k] = Math.max(way[k]!, way[(k + around - 1) % around]! - steep)
      for (let k = around - 1; k >= 0; k--) way[k] = Math.max(way[k]!, way[(k + 1) % around]! - steep)
    }
    const bends = [way.reduce((sum, y) => sum + y, 0) / around]
    for (let k = 1; k <= waves; k++) for (const wave of [Math.cos, Math.sin]) bends.push(2 / around * way.reduce((sum, y, j) => sum + y * wave(2 * Math.PI * k * j / around), 0))
    const track: Track = { radius, bends, ground: at }
    let raise = -Infinity, gap = 0, high = 0
    for (let k = 0; k < around; k++) raise = Math.max(raise, under[k]! - trackHeight(track, 2 * Math.PI * k / around))
    bends[0]! += raise + .004
    for (let k = 0; k < around; k++) {
      const air = trackHeight(track, 2 * Math.PI * k / around) - under[k]!
      gap += Math.min(air, 1.2) / around
      high = Math.max(high, air)
    }
    const worth = gap + .15 * Math.min(high, 3) + .25 * (radius - inside)
    if (worth < least) { best = track; least = worth }
  }
  return best!
}

/** What a piece of the train is made of: 0 to 5 are the paints of the presents. */
const paint = { cloth: 0, trim: 1, dark: 2, light: 3, kraft: 4, white: 5, iron: 6, brass: 7, lamp: 8, wheel: 9, wood: 10, glass: 11 } as const
export type Stuff = keyof typeof paint
/** How a piece lies, and what it does as the train moves. */
const poses = ['box', 'boiler', 'post', 'axle', 'rod', 'fixed', 'brace'] as const
export type Pose = (typeof poses)[number]
/** One piece, in widths of a car: the middle of it as forward, up and to the
 * right, its half sizes in the same order, and which car it belongs to, by the
 * distance of that behind the lamp of the engine. */
export interface Piece { pose: Pose; stuff: Stuff; at: Point3; half: Point3; behind: number }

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
  add('box', 'trim', [-.78, 1.19, 0], [.46, .045, .52])
  add('box', 'trim', [-.76, .4, 0], [.37, .03, .44])
  // The lamp, and the plough before the wheels
  add('boiler', 'brass', [1.2, 1.08, 0], [.07, .1, .1])
  add('boiler', 'lamp', [1.28, 1.08, 0], [.012, .08, .08])
  add('box', 'trim', [1.22, .27, 0], [.05, .08, .42])
  add('box', 'cloth', [1.32, .14, 0], [.1, .06, .32])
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
    add('box', 'trim', [0, .69, .43 * side], [long + .01, .022, .036])
    add('box', body, [side * (long - .025), .52, 0], [.025, .16, .43])
    for (const x of [-.6 * long, .6 * long]) add('axle', 'wheel', [x, small, .36 * side], [small, small, .04])
  }
  if (load === 'coal') add('box', 'iron', [0, .6, 0], [long - .06, .13, .39])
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
export const pieces: readonly Piece[] = [
  ...engine(), ...wagon(3.12, .52, 'cloth', 'coal', 0),
  ...(['trim', 'light', 'cloth', 'trim'] as const).flatMap((body, i) => wagon(4.75 + 2.02 * i, .8, body, 'presents', i)),
]
export const trainLength = 4.75 + 3 * 2.02 + .9

const numbers = ({ pose, stuff, at, half, behind }: Piece) => [...at, poses.indexOf(pose), ...half, paint[stuff], behind]
/** Rows of the pieces that run, then of sleepers and trestles: see XmasToyIn in train.wgsl. */
export function toyRows(tree: ChristmasTree, track: Track, id: number) {
  const wide = carWidth(tree.height), way = [track.radius, ...track.bends], length = 2 * Math.PI * track.radius / wide, rows: number[][] = []
  const add = (piece: Piece) => rows.push([...numbers(piece), wide, id, 0, ...way])
  for (const piece of pieces) add(piece)
  // `behind` counts from azimuth 0 for whatever stands still.
  const sleepers = Math.round(length / .42)
  for (let i = 0; i < sleepers; i++) add({ pose: 'fixed', stuff: 'wood', at: [0, -.1, 0], half: [.09, .035, .5], behind: length * i / sleepers })
  const trestles = Math.round(length / 2.6)
  for (let i = 0; i < trestles; i++) {
    const behind = length * i / trestles, azimuth = behind * wide / track.radius, air = (trackHeight(track, azimuth) - track.ground(azimuth)) / wide
    if (air < .35) continue
    const deep = Math.min(air + .3, 40)
    add({ pose: 'fixed', stuff: 'wood', at: [0, -.21, 0], half: [.1, .08, .58], behind })
    // A post leans outward by the sign and size of its third number.
    for (const side of [-1, 1]) add({ pose: 'brace', stuff: 'wood', at: [0, -.2, .4 * side], half: [.075, deep, .1 * side], behind })
    for (let y = 1; y + .5 < deep; y += 1.6) add({ pose: 'fixed', stuff: 'wood', at: [0, -.2 - y, 0], half: [.05, .05, .5 + .1 * y], behind })
  }
  return rows
}
/** Two rails in pieces of the circle. */
export const railPieces = 24
export function railRows(tree: ChristmasTree, track: Track, id: number) {
  const wide = carWidth(tree.height)
  return Array.from({ length: 2 * railPieces }, (_, i) => [2 * Math.PI * Math.floor(i / 2) / railPieces, 2 * Math.PI / railPieces, i % 2 ? .36 : -.36, wide, id, 0, 0, 0, track.radius, ...track.bends])
}
