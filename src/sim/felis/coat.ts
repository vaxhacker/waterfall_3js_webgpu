import type { Point } from '@waterfallsim/studio/scene/felis/pose'

export const palettes = [
  ['Russet', 0xe69452, 0x642e10], ['Wheat', 0xe4b478, 0x814728], ['Sable', 0x754932, 0x241615],
  ['Slate', 0x88929d, 0x242833], ['Smoke', 0x38353a, 0x0e0e15], ['Silver', 0xc5c6c1, 0x464448],
  ['Chestnut', 0xa2664a, 0x3e241e], ['Sand', 0xd5b395, 0x654833], ['Ivory', 0xe8ddd1, 0x998676],
  ['Cinnamon', 0xbb5a27, 0x762a14], ['Fawn', 0x99836e, 0x201c19], ['Seal', 0x50403a, 0x21191b],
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
const { sin, cos, abs, max, floor, imul } = Math

// Sample colour variation in the same coordinates as the markings. Smooth
// interpolation keeps patches continuous across the body and through a step.
function tuft(i: number, j: number) {
  const a = imul(i, 374761393) + imul(j, 668265263)
  const b = imul(a ^ (a >>> 13), 1274126177)
  return (b ^ (b >>> 16)) / 2147483648
}
function mottle(x: number, y: number) {
  const i = floor(x), j = floor(y), a = x - i, b = y - j
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b)
  return (1 - v) * ((1 - u) * tuft(i, j) + u * tuft(i + 1, j)) +
    v * ((1 - u) * tuft(i, j + 1) + u * tuft(i + 1, j + 1))
}

// Most of a bar is a wash of colour. Its dark centre tapers and splits
// into smaller marks as it runs away from the ribs.
function mackerel(c: Coat, x: number, y: number, z: number, mask: number, fleck: number) {
  const { ink, seed } = c
  const base = shade(c.base, 1 + .15 * fleck)
  if (x < -18) {
    const ring = cos(1.57 * (x + 18) + .42 * mask + .24 * z)
    const tip = clamp((-42.4 - x) * .45)
    return tint(tint(base, ink, .61 * clamp(.28 + .74 * ring)), 0xffebca, .78 * tip)
  }
  const h = y - 19.5, shoulder = clamp((x - 6) * .12), hip = clamp((-6 - x) * .11)
  const drift = mottle(.48 * x - .31 * z, .55 * y + seed)
  const bend = .81 * sin(.73 * x + .51 * h + seed) + .52 * sin(1.13 * h + .31 * z - .22 * x)
  const phase = 2.5 * x + .23 * z + h * (1.03 * shoulder + .88 * hip - .24) +
    bend + .21 * mask + 1.13 * drift + .34 * fleck
  const split = clamp((abs(h - .79 * drift) - .71) * .39)
  const breakUp = split * clamp(.7 + .24 * mask + .5 * drift + .33 * fleck)
  const bar = clamp((sin(phase) + .11 * drift + .08 * fleck - .26 * split) * 1.33)
  const fork = clamp(sin(phase + 1.8 + bend) * 1.8 - .76) * breakUp
  const rib = max(bar * bar * (1 - .87 * breakUp), .55 * fork) * ((c.tone === 'Russet' ? .79 : .98) + .05 * drift + .04 * fleck)
  const spine = clamp((y - 22.5) * .32) * clamp(1 - abs(z) * .36)
  // Broader, oblique bars wrap the haunch and the upper foreleg.
  const leg = clamp((15.3 + 2.5 * max(hip, shoulder) - y + .59 * mask) * .27) *
    clamp((abs(x) - 5.5) * .23)
  const cuff = leg ? clamp(.13 + 1.24 * sin(1.98 * y - .72 * x + .53 * mask + .71 * drift + seed)) : 0
  const brow = clamp((x - 16) * .36)
  const crown = brow ? clamp(1.24 * sin(4.2 * z + .3 * x + .48 * mask)) : 0
  const body = rib * (1 - leg) * clamp((y - 10.5) * .22) + .79 * cuff * leg * clamp((y - 2.31) * .21)
  const pigment = max(.35 * spine, body * (1 - brow) + .69 * crown * brow)
  const pale = clamp((18.7 - y + .7 * drift) * .16) * clamp((y + 2) * .15)
  const ground = shade(base, 1 + .041 * mask - .09 * spine)
  return tint(tint(ground, ink, pigment), 0xffedce, pale * (.43 - .18 * leg))
}

// Rest-space pigment samples travel with the skin through each step.
export function pigment(c: Coat, { x, y, z }: Point) {
  const { base, ink, pattern, marking, seed } = c
  const fleck = mottle(1.57 * x + .59 * z + seed, 1.86 * y - .91 * z)
  const mask = sin(.65 * x + .49 * z + seed) + cos(.6 * y - .68 * z) + .56 * sin(1.9 * x - y + z) + .29 * fleck
  const tail = x < -18, face = x > 18
  let color: number = base
  if (pattern === 'Mackerel') color = mackerel(c, x, y, z, mask, fleck)
  if (pattern === 'Marble') color = tint(base, ink, clamp(.55 + .93 * sin(x * .9 + 3 * cos(.46 * y + z * .16) + mask)))
  if (pattern === 'Tortie' || pattern === 'Spotted') {
    const bar = tail ? x * 2.6 : face ? z * 4.2 + .3 * x :
      y < 12 ? y * 2.46 - .35 * x : x * 2.4 + 1.6 * sin(.48 * y + seed) + .39 * z
    const wave = tail || face ? 0 : .91 * sin(.62 * x + .37 * y + seed) + .74 * cos(.68 * y + .42 * z)
    const stripe = clamp((sin(bar + mask * .48 + wave) - .11 + mask * .17) * 1.72)
    color = pattern === 'Spotted'
      ? tint(mackerel(c, x, y, z, mask, fleck), ink, tail || face ? stripe * .37 :
        clamp((sin(x * 2.41 + .4 * mask + sin(y + z)) + cos(1.74 * y + mask + sin(1.36 * x)) - .71 + .39 * fleck) * 1.9))
      : tint(tint(0xdf8741, 0x884221, stripe), ink, clamp(.5 + 2 * (mask + sin(x * .3 + y * .56 + seed))))
  }
  // A tipped mantle follows the spine, breaking into softer locks at
  // the shoulder and framing the pale throat. Keep roots warm in shadow.
  const lock = mottle(.43 * x + .26 * y + seed, .71 * y - .33 * z)
  if (pattern === 'Solid' && c.tone === 'Silver') {
    const chest = clamp(.27 * (x - 9) + .19 * (22 - y) - .12 * z + .19 * lock)
    const mantle = clamp((y - 14.7) * .112 + .17 * lock + .051 * mask)
    const tips = tail ? .65 + .17 * lock : face ? .23 + .18 * lock : .34 + .61 * mantle
    color = tint(tint(0xb8aba0, 0x393337, tips), 0xf9e6cb, chest * (face ? .11 : .94) * clamp((y - 4) * .15))
  }
  if (pattern === 'Point') {
    const haze = clamp((y - 19) * .068 - .017 * x + .18 * lock)
    const silk = tint(tint(base, c.tone === 'Seal' ? 0xe4ded3 : 0xffedce, .83), base, haze * .35)
    const points = max((x - 21) * .23, (7 - y) * .21, tail ? 1 : 0, face ? (y - 28) * .48 : 0)
    color = tint(silk, ink, clamp(points + .08 * lock))
  }
  // Nested, body-space agouti variation below the larger bars and rosettes.
  const down = mottle(.17 * x + seed, .23 * y + .13 * z)
  color = shade(color, 1 + .094 * down + .083 * lock)
  if (pattern !== 'Mackerel') color = shade(color, 1 + .13 * fleck + .023 * mask)
  const white = shade(0xf3eadc, 1 + .068 * fleck)
  // A high-white piebald keeps colour at the tail and above the ears.
  if (marking === 'Piebald' && c.tone === 'Ivory' && pattern === 'Solid') {
    const cap = clamp((y - 26.6 + .37 * mask + .43 * lock) * 1.64) * clamp((x - 17.8) * .91)
    const charcoal = shade(0x3d3535, 1 + .12 * down + .23 * lock + .19 * fleck)
    return tint(white, charcoal, tail ? 1 : cap)
  }
  if (marking === 'Piebald' && !tail && mask + .9 * sin(.3 * x - .5 * z) > .12) return white
  if (marking !== 'Plain') {
    const sock = marking === 'Bib' ? (x < -7 ? 11.4 : 1.72) : marking === 'Piebald' ? 6.9 : 2.1
    const amount = clamp((sock - y + .45 * mask + .27 * sin(seed + z)) * 1.27 + .5)
    if (amount) return tint(color, white, amount)
  }
  if ((marking === 'Bib' || marking === 'Piebald') && !tail && ((y > 12 && y < 14.5 + mask) ||
    (x > 10 && y > 12 && y < 22 + .5 * mask && abs(z) < 3))) return white
  const belly = .08 + .33 * clamp((y - 10) * .29)
  return tint(color, white, clamp((18 - y) * .09) * belly)
}
