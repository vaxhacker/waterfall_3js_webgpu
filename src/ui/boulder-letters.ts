import type { RockMaterial } from '../sim/placed-rocks'
import type { RockShape } from '../sim/rock-shapes'

/** One stone of the title: its middle and half its width and height in
 * hundredths of a letter's height, from the top left. */
export interface TitleStone {
  x: number; y: number; wide: number; tall: number
  tilt: number
  /** How the stone is turned about its own upright, in radians. */
  yaw: number
  /** How far it leans toward you, in radians. */
  pitch: number
  shape: RockShape
  material: RockMaterial
  /** Stones with a higher number lie in front. */
  front: number
}
type Laid = readonly [x: number, y: number, wide: number, tall: number, tilt?: number, shape?: RockShape, material?: RockMaterial]

let n = 41
const random = () => {
  n = (Math.imul(1664525, n) + 1013904223) >>> 0
  return n / 4294967296
}
const quarry: readonly RockMaterial[] = ['Slate', 'Lava rock', 'Slate', 'Mossy basalt', 'Slate', 'Sandstone', 'Lava rock', 'Slate']
const blocks: readonly RockShape[] = ['Tile', 'Ledge', 'Tile', 'Pebble']

/** Four stones on top of each other, no two the same. */
function pillar(x: number, stones: readonly number[] = [27, 24, 26, 27]): Laid[] {
  let top = 100 - stones.reduce((sum, h) => sum + h, 0) + 4
  return stones.map((h, i) => {
    top += h
    return [x + (random() - .5) * 3, top - h / 2 - 2, 15.5 + random() * 2, h / 2 + 1.6, (random() - .5) * 9, blocks[(i + Math.floor(x)) % 4]!] as const
  })
}
const letters: Readonly<Record<string, readonly [width: number, ...Laid[]]>> = {
  B: [80, ...pillar(16), [45, 11, 22, 12.5, -3, 'Ledge'], [62, 29, 16.5, 18, 8, 'Cobble', 'Lava rock'], [45, 49, 20, 10.5, 4, 'Tile'], [63, 71, 17.5, 20, -10, 'Cobble', 'Slate'], [44, 89, 24, 12, 2, 'Ledge']],
  O: [100, [50, 50.5, 50, 50.5, -14, 'Pebble', 'Slate']],
  U: [88, ...pillar(16, [30, 26, 28]).map(([x, y, ...rest]) => [x, y - 17, ...rest] as const), ...pillar(72, [26, 29, 29]).map(([x, y, ...rest]) => [x, y - 17, ...rest] as const),
    [24, 82, 18, 17, 24, 'Cobble', 'Mossy basalt'], [64, 82, 18, 17, -24, 'Pebble', 'Slate'], [44, 88, 21, 13, 0, 'Tile', 'Sandstone']],
  L: [68, ...pillar(16, [25, 27, 25, 27]), [42, 87, 20, 13.5, -2, 'Tile', 'Slate'], [59, 88, 10, 12.5, 8, 'Cobble', 'Marble']],
  D: [86, ...pillar(16, [26, 26, 25, 27]), [44, 12, 23, 13, 5, 'Ledge', 'Mossy basalt'], [68, 32, 17, 22, 18, 'Cobble', 'Slate'], [68, 68, 17.5, 22, -16, 'Pebble', 'Sandstone'], [44, 89, 24, 12, -4, 'Tile']],
  E: [70, ...pillar(16, [27, 25, 25, 27]), [47, 11.5, 22, 12.5, 2, 'Tile', 'Sandstone'], [42, 50, 19, 11, -3, 'Ledge', 'Slate'], [48, 88, 23, 13, 1, 'Tile', 'Mossy basalt']],
  R: [84, ...pillar(16, [25, 26, 27, 26]), [45, 11, 22, 12.5, 3, 'Ledge'], [62, 30, 17, 19, 6, 'Cobble', 'Slate'], [44, 51, 21, 11, -2, 'Tile', 'Lava rock'], [53, 68, 15, 12.5, 40, 'Pebble', 'Sandstone'], [68, 87, 17, 14, 32, 'Tile', 'Slate']],
}
const gap = 8

/** Room around the letters, for spray above and drips below. */
export const titleRoom = { side: 12, above: 20, below: 38 }
/** Every stone of BOULDER, the middle of the pothole that the water has worn
 * into its O, and how wide the word comes out. */
export const titleStones = (() => {
  const stones: TitleStone[] = []
  let hollow = [0, 0]
  let left = titleRoom.side
  for (const letter of 'BOULDER') {
    const [width, ...laid] = letters[letter]!
    laid.forEach(([x, y, wide, tall, tilt = 0, shape = 'Tile', material = quarry[Math.floor(random() * quarry.length)]!], i) => {
      stones.push({ x: left + x, y: titleRoom.above + y, wide, tall, tilt, yaw: (random() - .5) * 1.4, pitch: letter === 'O' ? 1.2 : .22, shape, material, front: i % 2 })
    })
    // Chips wedged into the joints, and a few that rolled to the foot.
    for (let i = 0; i < (letter === 'O' ? 3 : 6); i++) {
      const [x, y, wide, tall] = laid[Math.floor(random() * laid.length)]!, size = 2.6 + random() * 3.6, foot = letter === 'O' || i > 3
      stones.push({
        x: left + (foot ? random() * width : x + (random() < .5 ? -1 : 1) * wide * (.55 + .3 * random())), y: titleRoom.above + (foot ? 101 - size * .5 : y + tall * .9),
        wide: size * 1.25, tall: size, tilt: random() * 60 - 30, yaw: random() * 6, pitch: .22, shape: random() < .5 ? 'Pebble' : 'Cobble', material: quarry[Math.floor(random() * quarry.length)]!, front: 2,
      })
    }
    if (letter === 'O') hollow = [left + 50, titleRoom.above + 51]
    left += width + gap
  }
  return { stones, hollow, width: left - gap + titleRoom.side, height: titleRoom.above + 100 + titleRoom.below }
})()
