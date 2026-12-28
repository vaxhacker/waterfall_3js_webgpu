import type { Point } from './pose'

export const palettes = [
  ['Russet', 0xe69452, 0x642e10], ['Wheat', 0xe4b478, 0x814728], ['Sable', 0x754932, 0x241615],
  ['Slate', 0x88929d, 0x242833], ['Smoke', 0x55535a, 0x171722], ['Silver', 0xc5c6c1, 0x464448],
  ['Chestnut', 0xa2664a, 0x3e241e], ['Sand', 0xd5b395, 0x654833], ['Ivory', 0xe8ddd1, 0x998676],
  ['Cinnamon', 0xbb5a27, 0x762a14], ['Fawn', 0xb39986, 0x533f39], ['Seal', 0x50403a, 0x21191b],
] as const
export const patterns = ['Solid', 'Mackerel', 'Marble', 'Spotted', 'Tortie', 'Point'] as const
export const markings = ['Plain', 'Socks', 'Bib', 'Piebald'] as const
export const coats = palettes.flatMap(([tone, base, ink], p) => patterns.flatMap((pattern, q) =>
  markings.map((marking) => ({
    id: [tone, pattern, marking].join('-'), tone, base, ink, pattern, marking,
    seed: p * 71 + q * 43,
  }))))
export type Coat = (typeof coats)[number]
export function tint(a: number, b: number, t: number) {
  const s = 1 - t
  return ((a >> 16) * s + (b >> 16) * t) << 16 |
    (((a >> 8) & 255) * s + ((b >> 8) & 255) * t) << 8 | ((a & 255) * s + (b & 255) * t) | 0
}
export function shade(rgb: number, s: number) {
  return (Math.min(255, (rgb >> 16) * s) << 16) | (Math.min(255, ((rgb >> 8) & 255) * s) << 8) |
    Math.min(255, (rgb & 255) * s) | 0
}
export const clamp = (a: number) => Math.min(1, Math.max(0, a))
const { sin, cos, abs } = Math

// Rest-space pigment samples travel with the skin through each step.
export function pigment(c: Coat, { x, y, z }: Point) {
  const { base, ink, pattern, marking, seed } = c
  const mask = sin(.65 * x + .49 * z + seed) + cos(.6 * y - .68 * z) + .56 * sin(1.9 * x - y + z)
  const tail = x < -18, face = x > 18
  const bar = tail ? x * 2.6 : face ? z * 4.2 + .3 * x : y < 12 ? y * 2.46 - .35 * x : x * 2.4 + 1.6 * sin(.48 * y + seed) + .39 * z
  const wave = tail || face ? 0 : .91 * sin(.62 * x + .37 * y + seed) + .74 * cos(.68 * y + .42 * z)
  const stripe = clamp((sin(bar + mask * .48 + wave) - .11 + mask * .17) * 1.72)
  let color: number = base
  if (pattern === 'Mackerel') {
    const fade = clamp((18 - y) * .14)
    const tabby = (y < 12 ? .76 : 1) * (tail ? .9 : .84 + .098 * sin(x + .32 * y + seed))
    color = tint(base, ink, stripe * tabby)
    if (!tail) color = tint(color, 0xffedce, .28 * fade)
  }
  if (pattern === 'Marble') color = tint(base, ink, clamp(.55 + .93 * sin(x * .9 + 3 * cos(.46 * y + z * .16) + mask)))
  if (pattern === 'Spotted') color = tint(base, ink, tail ? stripe : clamp((mask - .57) * 2.8))
  if (pattern === 'Tortie') color = tint(tint(0xdf8741, 0x884221, stripe), ink,
    clamp(.5 + 2 * (mask + sin(x * .3 + y * .56 + seed))))
  if (pattern === 'Point') color = tint(tint(base, 0xffedce, .78), ink,
    clamp(Math.max((x - 21) * .23, (7 - y) * .21, (-15 - x) * .18, (y - 28) * .48)))
  const white = 0xf3eadc
  if (marking === 'Piebald' && !tail && mask + .9 * sin(.3 * x - .5 * z) > .12) return white
  if (marking !== 'Plain' && y < 3.8 + .9 * mask + .4 * sin(seed + z)) return white
  if ((marking === 'Bib' || marking === 'Piebald') && !tail && ((y > 12 && y < 16 + mask) ||
    (x > 10 && y > 12 && y < 22 + .5 * mask && abs(z) < 3))) return white
  return tint(color, white, clamp((18 - y) * .09) * (y < 12 ? .08 : .41))
}
