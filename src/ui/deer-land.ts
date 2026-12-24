import { outlet } from '../sim/rock-contact'
import type { Terrain } from '../sim/terrain'

/** A piece of the ground seen from straight above: its left and far edge and
 * its width, in meters. */
export interface LandArea { x: number, z: number, across: number }
/** The falls, the pool and both banks. */
export const poolArea: LandArea = { x: -8, z: -4.4, across: 15.4 }

type Color = readonly [number, number, number]
const { exp, floor, hypot, max, min, sin } = Math
const sat = (x: number) => min(1, max(0, x))
const smooth = (lo: number, hi: number, x: number) => {
  const t = sat((x - lo) / (hi - lo))
  return t * t * (3 - 2 * t)
}
const mix = (a: Color, b: Color, t: number): Color => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const hash = (x: number, y: number) => {
  const n = sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - floor(n)
}
/** Even blotches between 0 and 1. */
function blotch(x: number, y: number) {
  const i = floor(x), j = floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j)
  return (1 - v) * ((1 - u) * hash(i, j) + u * hash(i + 1, j)) + v * ((1 - u) * hash(i, j + 1) + u * hash(i + 1, j + 1))
}

const shoal: Color = [139, 163, 152], deep: Color = [38, 68, 67], foam: Color = [247, 243, 233]
const wet: Color = [120, 98, 76], sand: Color = [190, 163, 129], earth: Color = [158, 134, 100], moss: Color = [137, 132, 88], stone: Color = [150, 132, 109]
const sun = [-.52, .7, -.49] as const

/** The scene's own land from above as pixels, a drawing in the colors of the
 * window. `opening` is the width of the falls, 1 as built. */
export function drawLand(terrain: Terrain, { x: left, z: far, across }: LandArea, width: number, height: number, opening = 1) {
  const pixels = new Uint8ClampedArray(4 * width * height), step = across / width, d = terrain.spacing
  /** Heights between the samples. */
  const high = (x: number, z: number) => {
    const { x: px, z: pz } = terrain.samplePosition(x - d / 2, z - d / 2), u = sat((x - px) / d), v = sat((z - pz) / d)
    return (1 - v) * ((1 - u) * terrain.at(px, pz) + u * terrain.at(px + d, pz)) + v * ((1 - u) * terrain.at(px, pz + d) + u * terrain.at(px + d, pz + d))
  }
  const heights = new Float32Array((width + 2) * (height + 2))
  for (let j = 0; j < height + 2; j++) for (let i = 0; i < width + 2; i++) heights[j * (width + 2) + i] = high(left + (i - .5) * step, far + (j - .5) * step)

  const half = 1.9 * opening
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const at = (j + 1) * (width + 2) + i + 1, h = heights[at]!, x = left + (i + .5) * step, z = far + (j + .5) * step
    const fine = blotch(9 * x, 9 * z), broad = blotch(1.7 * x + 40, 1.7 * z)
    let color: Color
    if (h < 0) {
      color = mix(mix(shoal, deep, smooth(.05, 1.5, -h + .35 * (broad - .5))), foam, .5 * (1 - smooth(0, .07, -h)))
    } else {
      // Steep land is bare stone, flat land carries moss, and it is wet beside the water.
      const dx = (heights[at + 1]! - heights[at - 1]!) / (2 * step), dz = (heights[at + width + 2]! - heights[at - width - 2]!) / (2 * step), n = 1 / hypot(dx, 1, dz)
      color = mix(mix(sand, earth, smooth(.2, 1.6, h)), moss, .75 * smooth(.45, .75, broad) * smooth(.4, .9, n))
      color = mix(color, stone, 1 - smooth(.25, .75, n))
      color = mix(wet, color, smooth(0, .22, h))
      const light = (.62 + .62 * max(0, n * (sun[1] - sun[0] * dx - sun[2] * dz))) * (.93 + .14 * fine)
      color = [color[0] * light, color[1] * light, color[2] * light]
    }
    // The river comes to the lip, falls, and turns the pool white where it lands.
    const aside = Math.abs(x - outlet.x), edge = 1 - smooth(half - .12, half + .1 + .06 * sin(9 * z), aside)
    if (edge > 0 && z < outlet.z) color = mix(color, mix(shoal, deep, .25 + .2 * broad), edge)
    if (edge > 0 && z >= outlet.z) color = mix(color, foam, edge * (1 - smooth(outlet.z + .75, outlet.z + 1.3 + .4 * fine, z)) * (.72 + .28 * hash(floor(x * 14), 3)))
    if (h < 0) color = mix(color, foam, .75 * exp(-((max(0, aside - half) / .5) ** 2) - (max(0, z - outlet.z - .8) / (1.1 + .5 * broad)) ** 2) * (.6 + .4 * fine))
    pixels.set([color[0], color[1], color[2], 255], 4 * (j * width + i))
  }
  return pixels
}
