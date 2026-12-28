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
const { sin, cos, abs, max } = Math

// Most of a bar is a wash of colour. Its dark centre tapers and splits
// into smaller marks as it runs away from the ribs.
function mackerel(c: Coat, x: number, y: number, z: number, mask: number) {
  const { base, ink, seed } = c
  if (x < -18) {
    const ring = cos(1.83 * (x + 18) + .29 * mask + .24 * z)
    const tip = clamp((-43.6 - x) * .54)
    return tint(tint(base, ink, .73 * clamp(.4 + .72 * ring)), 0xffebca, .64 * tip)
  }
  const h = y - 19.5, shoulder = clamp((x - 6) * .095)
  const bend = .81 * sin(.73 * x + .51 * h + seed) + .52 * sin(1.13 * h + .31 * z - .22 * x)
  const phase = 2.5 * x + .23 * z + h * (.81 * shoulder - .24) + bend + .21 * mask
  const split = clamp((abs(h) - .85) * .28)
  const breakUp = split * clamp(.48 + .31 * mask + .37 * sin(.82 * x - .95 * y + seed))
  const bar = clamp((sin(phase) + .06 * mask - .14 * split) * 1.31)
  const fork = clamp(sin(phase + 1.8 + bend) * 1.8 - .76) * breakUp
  const rib = max(bar * bar * (1 - .87 * breakUp), .59 * fork) * (.73 + .071 * cos(x + .23 * y + seed) + .029 * mask)
  const spine = clamp((y - 22.5) * .32) * clamp(1 - abs(z) * .36)
  const leg = clamp((16.6 - y + .51 * mask) * .28)
  const cuff = leg ? clamp(.12 + 1.24 * sin(2.17 * y - .58 * x + .54 * mask + seed)) : 0
  const brow = clamp((x - 16) * .36)
  const crown = brow ? clamp(1.24 * sin(4.2 * z + .3 * x + .48 * mask)) : 0
  const body = rib * (1 - leg) + .83 * cuff * leg * clamp((y - 2.8) * .24)
  const pigment = max(.35 * spine, body * (1 - brow) + .69 * crown * brow)
  const pale = clamp((18 - y) * .17)
  const ground = shade(base, 1 + .055 * mask + .023 * sin(4.1 * x + 1.4 * y - z + mask) - .09 * spine)
  return tint(tint(ground, ink, pigment), 0xffedce, pale * (.37 - .19 * leg))
}

// Rest-space pigment samples travel with the skin through each step.
export function pigment(c: Coat, { x, y, z }: Point) {
  const { base, ink, pattern, marking, seed } = c
  const mask = sin(.65 * x + .49 * z + seed) + cos(.6 * y - .68 * z) + .56 * sin(1.9 * x - y + z)
  const tail = x < -18, face = x > 18
  let color: number = base
  if (pattern === 'Mackerel') color = mackerel(c, x, y, z, mask)
  if (pattern === 'Marble') color = tint(base, ink, clamp(.55 + .93 * sin(x * .9 + 3 * cos(.46 * y + z * .16) + mask)))
  if (pattern === 'Tortie' || pattern === 'Spotted') {
    const bar = tail ? x * 2.6 : face ? z * 4.2 + .3 * x :
      y < 12 ? y * 2.46 - .35 * x : x * 2.4 + 1.6 * sin(.48 * y + seed) + .39 * z
    const wave = tail || face ? 0 : .91 * sin(.62 * x + .37 * y + seed) + .74 * cos(.68 * y + .42 * z)
    const stripe = clamp((sin(bar + mask * .48 + wave) - .11 + mask * .17) * 1.72)
    color = pattern === 'Spotted'
      ? tint(base, ink, tail ? stripe : clamp((mask - .57) * 2.8))
      : tint(tint(0xdf8741, 0x884221, stripe), ink, clamp(.5 + 2 * (mask + sin(x * .3 + y * .56 + seed))))
  }
  if (pattern === 'Point') color = tint(tint(base, 0xffedce, .78), ink,
    clamp(Math.max((x - 21) * .23, (7 - y) * .21, (-15 - x) * .18, (y - 28) * .48)))
  const white = 0xf3eadc
  if (marking === 'Piebald' && !tail && mask + .9 * sin(.3 * x - .5 * z) > .12) return white
  if (marking !== 'Plain' && y < 3.8 + .9 * mask + .4 * sin(seed + z)) return white
  if ((marking === 'Bib' || marking === 'Piebald') && !tail && ((y > 12 && y < 16 + mask) ||
    (x > 10 && y > 12 && y < 22 + .5 * mask && abs(z) < 3))) return white
  const belly = .08 + .33 * clamp((y - 10) * .29)
  return tint(color, white, clamp((18 - y) * .09) * belly)
}
