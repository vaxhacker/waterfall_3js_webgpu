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
type Laid = readonly [x: number, y: number, wide: number, tall: number, tilt: number, shape: RockShape, material: RockMaterial]

let n = 41
const random = () => {
  n = (Math.imul(1664525, n) + 1013904223) >>> 0
  return n / 4294967296
}
const quarry: readonly RockMaterial[] = ['Slate', 'Lava rock', 'Slate', 'Mossy basalt', 'Slate', 'Sandstone', 'Lava rock', 'Slate']
/** Few and big: one long stone for each bar, one or two for each upright. */
const letters: Readonly<Record<string, readonly [width: number, ...Laid[]]>> = {
  B: [94, [17, 33, 17, 13, 4, 'Pebble', 'Lava rock'], [17, 69, 17, 13, -5, 'Cobble', 'Slate'], [76, 32, 17, 18, 8, 'Cobble', 'Slate'], [77, 69, 17.5, 20, -10, 'Cobble', 'Lava rock'],
    [39, 14, 39, 14.5, 1, 'Tile', 'Slate'], [44, 50, 35, 11.5, -2, 'Ledge', 'Mossy basalt'], [42, 86.5, 42, 14.5, 0, 'Tile', 'Slate']],
  O: [102, [51, 50, 51, 51, -14, 'Pebble', 'Slate']],
  U: [96, [18, 20, 18, 20.5, 3, 'Cobble', 'Slate'], [78, 19, 18, 19.5, -4, 'Pebble', 'Lava rock'], [18, 56, 18, 20, -4, 'Pebble', 'Mossy basalt'], [78, 55, 18, 20, 5, 'Cobble', 'Slate'], [48, 83, 45, 18, 0, 'Tile', 'Slate']],
  L: [80, [18, 19, 18, 19.5, -3, 'Pebble', 'Mossy basalt'], [18, 54, 18, 20, 4, 'Cobble', 'Sandstone'], [40, 85, 40, 16, 0, 'Ledge', 'Slate']],
  D: [96, [17, 38, 17, 14, 4, 'Pebble', 'Slate'], [17, 63, 17, 14, -3, 'Cobble', 'Lava rock'], [77, 34, 18.5, 22, 10, 'Cobble', 'Lava rock'], [77, 66, 18.5, 22, -12, 'Pebble', 'Slate'],
    [38, 14, 38, 14.5, 1, 'Tile', 'Slate'], [38, 86.5, 38, 14.5, -1, 'Ledge', 'Mossy basalt']],
  E: [80, [17, 33, 17, 13, -4, 'Cobble', 'Slate'], [17, 68, 17, 13, 5, 'Pebble', 'Slate'], [40, 14, 40, 14.5, -1, 'Ledge', 'Mossy basalt'], [36, 50, 35, 11.5, 1, 'Tile', 'Lava rock'], [40, 86.5, 40, 14.5, 0, 'Tile', 'Slate']],
  R: [96, [17, 33, 17, 13, 3, 'Pebble', 'Slate'], [18, 80, 18, 21, -3, 'Cobble', 'Lava rock'], [76, 32, 18, 19, 8, 'Cobble', 'Sandstone'], [74, 80, 25, 14.5, 48, 'Tile', 'Slate'],
    [40, 14, 40, 14.5, 1, 'Tile', 'Slate'], [40, 53, 38, 12, -1, 'Ledge', 'Mossy basalt']],
}
const gap = 19

/** Room around the letters, for spray above and drips below. */
export const titleRoom = { side: 8, above: 16, below: 30 }
/** Every stone of BOULDER, the middle of the pothole that the water has worn
 * into its O, and how wide the word comes out. */
export const titleStones = (() => {
  const stones: TitleStone[] = []
  let hollow = [0, 0]
  let left = titleRoom.side
  for (const letter of 'BOULDER') {
    const [width, ...laid] = letters[letter]!
    laid.forEach(([x, y, wide, tall, tilt, shape, material], i) => {
      stones.push({ x: left + x, y: titleRoom.above + y, wide, tall, tilt, ...(letter === 'O' ? { yaw: -.552, pitch: 1.2 } : { yaw: (random() - .5) * 1.4, pitch: .22 }), shape, material, front: i % 2 })
    })
    // Chips wedged into the joints of the uprights.
    if (letter !== 'O') for (const [x, y, wide, tall] of laid.slice(0, 2)) {
      const size = 3.6 + random() * 2.4
      stones.push({
        x: left + x + (random() < .5 ? -1 : 1) * wide * (.45 + .3 * random()), y: titleRoom.above + y + tall * .95,
        wide: size * 1.25, tall: size, tilt: random() * 60 - 30, yaw: random() * 6, pitch: .22, shape: random() < .5 ? 'Pebble' : 'Cobble', material: quarry[Math.floor(random() * quarry.length)]!, front: 2,
      })
    }
    if (letter === 'O') hollow = [left + 51, titleRoom.above + 51]
    left += width + gap
  }
  return { stones, hollow, width: left - gap + titleRoom.side, height: titleRoom.above + 100 + titleRoom.below }
})()
