/** The five boulders, told apart by the top the water meets. Each stands in
 * the pool and is widest at the waterline, so no underside ever shows. */
export const boulderShapes = ['Round', 'Dome', 'Block', 'Wedge', 'Tooth'] as const
export type BoulderShape = (typeof boulderShapes)[number]
export const boulderHints: Record<BoulderShape, string> = {
  Round: 'Worn round. Water wraps it on every side.',
  Dome: 'Low and smooth. Water opens over it like a bell.',
  Block: 'Flat on top. Water sheets off its front edge.',
  Wedge: 'A slanted top. Turn it to choose the side the water leaves.',
  Tooth: 'Comes to a point. It splits the falls.',
}

type Point = [number, number, number]
interface Cut {
  /** How square the body is: 2 is a ball, more is a box. */
  square: number
  /** Faces split off by frost and floods, and how deep they go. */
  faces: number; deep: readonly [number, number]
  /** How sharply faces meet. */
  edge: number
  /** How much narrower it gets towards the top, and how far the top leans. */
  taper: number; lean: number
  /** Drops the right side of the top by this share of the height. */
  slant: number
  rough: number
  seed: number
}
const cuts: Record<BoulderShape, Cut> = {
  Round: { square: 2.5, faces: 20, deep: [.86, .97], edge: 24, taper: .04, lean: .05, slant: 0, rough: .035, seed: 1210 },
  Dome: { square: 2.05, faces: 12, deep: [.93, .99], edge: 13, taper: 0, lean: -.16, slant: .10, rough: .022, seed: 77 },
  Block: { square: 5.2, faces: 13, deep: [.84, .96], edge: 34, taper: .06, lean: .06, slant: .07, rough: .032, seed: 402 },
  Wedge: { square: 4.2, faces: 12, deep: [.86, .97], edge: 34, taper: .03, lean: -.05, slant: .52, rough: .032, seed: 938 },
  Tooth: { square: 3.1, faces: 15, deep: [.83, .95], edge: 38, taper: .60, lean: -.20, slant: .14, rough: .034, seed: 511 },
}

function dice(seed: number) {
  let n = seed
  return (low = 0, high = 1) => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return low + (high - low) * n / 4294967296
  }
}
const spot = (x: number, y: number, z: number) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)
  n = Math.imul(n ^ n >>> 13, 1274126177)
  return ((n ^ n >>> 16) >>> 0) / 4294967296
}
function lumps(x: number, y: number, z: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  const ease = (f: number) => f * f * (3 - 2 * f), a = ease(x - i), b = ease(y - j), c = ease(z - k)
  let sum = 0
  for (const u of [0, 1]) for (const v of [0, 1]) for (const w of [0, 1]) {
    sum += spot(i + u, j + v, k + w) * (u ? a : 1 - a) * (v ? b : 1 - b) * (w ? c : 1 - c)
  }
  return sum - .5
}

/** The surface around a point on the waterline. The boulder reaches `up`
 * above it and `down` below it, in halves of its width. */
export function boulderSurface(shape: BoulderShape, up: number, down: number, turn: number) {
  const cut = cuts[shape], roll = dice(cut.seed + 7919 * turn), { square: p } = cut, q = p / (p - 1)
  const reach = (y: number) => y > 0 ? up : down * 1.6
  // Even over the part above the water, with a few more near the shoulders.
  const faces = Array.from({ length: cut.faces }, (_, i) => {
    const y = -.25 + 1.2 * ((i + roll()) / cut.faces), a = 2 * Math.PI * (i * .618 + roll(-.12, .12)), r = Math.sqrt(Math.max(0, 1 - y * y))
    const n: Point = [r * Math.cos(a), y / up, r * Math.sin(a)], l = Math.hypot(...n)
    const [x, yy, z] = n.map(v => v / l) as Point
    const far = (Math.abs(x) ** q + (Math.abs(yy) * reach(yy)) ** q + Math.abs(z * .94) ** q) ** (1 / q)
    return [x, yy, z, far * roll(...cut.deep)] as const
  })
  return (n: Point): Point => {
    let sum = ((Math.abs(n[0]) ** p + (Math.abs(n[1]) / reach(n[1])) ** p + Math.abs(n[2] / .94) ** p) ** (1 / p)) ** cut.edge
    for (const [x, y, z, far] of faces) sum += (Math.max(0, n[0] * x + n[1] * y + n[2] * z) / far) ** cut.edge
    const r = sum ** (-1 / cut.edge)
    let [x, y, z] = [n[0] * r, n[1] * r, n[2] * r] as Point
    const s = 7 * turn
    const bump = 1 + cut.rough * (1.7 * lumps(2.3 * x + s, 2.3 * y, 2.3 * z + 4) + lumps(5.1 * x, 5.1 * y + s, 5.1 * z))
    x *= bump
    y *= bump
    z *= bump
    // Eased in from the waterline, or the top would meet the foot in a crease.
    const t = Math.max(0, y / up + .12) / 1.12, high = t * t / (t + .18) * 1.18, narrow = 1 - cut.taper * Math.min(1, 1.55 / up) * high
    y -= up * cut.slant * high * (.5 + .5 * Math.max(-1, Math.min(1, x)))
    return [x * narrow + cut.lean * Math.min(up, 1.7) * high * .6, y, z * narrow]
  }
}
