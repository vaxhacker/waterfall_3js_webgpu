import { dice, type ChristmasTree, type Point3 } from './shape'

/** Heights over a square around the trunk, in tree space, for many quick looks. */
export interface Field { reach: number; step: number; side: number; heights: Float32Array }
export function fieldOf(reach: number, step: number, height: (x: number, z: number) => number): Field {
  const side = 2 * Math.ceil(reach / step) + 1, half = (side - 1) / 2, heights = new Float32Array(side * side)
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) heights[j * side + i] = height((i - half) * step, (j - half) * step)
  return { reach, step, side, heights }
}
export function heightIn({ step, side, heights }: Field, x: number, z: number) {
  const half = (side - 1) / 2, last = side - 1.001
  const u = Math.min(last, Math.max(0, x / step + half)), v = Math.min(last, Math.max(0, z / step + half)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * side + i
  return (1 - b) * ((1 - a) * heights[k]! + a * heights[k + 1]!) + b * ((1 - a) * heights[k + side]! + a * heights[k + side + 1]!)
}

const add = (a: Point3, b: Point3, t = 1): Point3 => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t]
const dot = (a: Point3, b: Point3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Point3, b: Point3): Point3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Point3): Point3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

export type GiftShape = 'box' | 'round' | 'soft'
/** A present as it lies. Its front is cross(side, up). */
export interface Gift {
  shape: GiftShape
  /** The middle of its underside, in tree space. */
  at: Point3
  up: Point3
  side: Point3
  /** From side to side, from front to back, and how thick it is, in meters. */
  wide: number; deep: number; tall: number
  /** What holds it: the ground or the skirt, a present under it, or one that it leans on. */
  on: 'floor' | 'gift' | 'lean'
  /** Which present that is, in the list. */
  rest: number
  /** Something lies on top of it, so there is no room for a bow. */
  loaded: boolean
  seed: number
}

interface Block { middle: Point3; axes: readonly [Point3, Point3, Point3]; half: Point3 }
const blockOf = ({ at, up, side, wide, deep, tall }: Pick<Gift, 'at' | 'up' | 'side' | 'wide' | 'deep' | 'tall'>): Block =>
  ({ middle: add(at, up, tall / 2), axes: [side, up, cross(side, up)], half: [wide / 2, tall / 2, deep / 2] })
/** Meters of air between two boxes along the direction that shows the most, below 0 where they cut into each other. */
export function gap(a: Block, b: Block) {
  const apart: Point3 = add(b.middle, a.middle, -1)
  let most = -Infinity
  const look = (axis: Point3) => {
    const l = Math.hypot(...axis)
    if (l < 1e-3) return
    let reach = 0
    for (let i = 0; i < 3; i++) reach += a.half[i]! * Math.abs(dot(a.axes[i]!, axis)) + b.half[i]! * Math.abs(dot(b.axes[i]!, axis))
    most = Math.max(most, (Math.abs(dot(apart, axis)) - reach) / l)
  }
  for (const axis of a.axes) look(axis)
  for (const axis of b.axes) look(axis)
  if (most < 0) for (const p of a.axes) for (const q of b.axes) look(cross(p, q))
  return most
}
export const giftGap = (a: Gift, b: Gift) => gap(blockOf(a), blockOf(b))
/** The highest corner of a present. */
export const topOf = ({ at, up, side, wide, deep, tall }: Gift) =>
  at[1] + tall * up[1] + wide / 2 * Math.abs(side[1]) + deep / 2 * Math.abs(cross(side, up)[1])

type Way = Gift['on']
/** The order in which they are laid: shape, width, thickness and depth in units,
 * and what it would like to rest on. The large ones carry the small ones. */
const plan: readonly (readonly [shape: GiftShape, wide: number, tall: number, deep: number, way: Way])[] = [
  ['box', 1.05, .86, .95, 'floor'], ['box', 1.6, .42, 1.1, 'floor'], ['box', .78, .5, .62, 'gift'], ['box', .66, 1.35, .6, 'floor'], ['box', 1.15, .17, .85, 'lean'],
  ['round', .92, .52, .92, 'floor'], ['box', .56, .54, .54, 'gift'], ['box', 1.9, .34, .5, 'floor'], ['soft', 1.15, .4, .82, 'floor'], ['box', .62, .3, .46, 'gift'],
  ['box', 1.25, .7, .8, 'floor'], ['box', .5, .46, .5, 'floor'], ['box', .9, .13, .66, 'lean'], ['round', .44, 1.05, .44, 'floor'], ['box', .7, .24, .7, 'gift'],
  ['box', .9, .9, .9, 'floor'], ['box', 1.3, .26, .9, 'floor'], ['box', .42, .4, .42, 'gift'], ['soft', .85, .32, .6, 'floor'], ['box', .55, 1.05, .5, 'floor'],
  ['round', .56, .3, .56, 'gift'], ['box', 1, .15, .74, 'lean'], ['box', .8, .62, .66, 'floor'], ['box', .5, .2, .36, 'gift'], ['box', 1.5, .3, .42, 'floor'],
  ['box', .6, .58, .6, 'floor'], ['box', .46, .36, .4, 'gift'], ['soft', .7, .3, .55, 'floor'], ['box', .74, .12, .56, 'lean'], ['box', .38, .36, .38, 'floor'],
]
export const mostGifts = plan.length
/** Edge of a middling present, in meters. Presents grow slower than trees. */
export const giftUnit = (height: number) => Math.min(.55, .075 + .062 * height)
/** How far the stand reaches from the trunk. No present goes there. */
export const standReach = ({ height, trunk }: ChristmasTree) => 2.2 * trunk + .03 * height + .05

/** How far a present may hang over a hollow at one corner, and sink into moss or cloth. */
export const slack = .05, sink = .008
const steepest = Math.cos(.47)

/** The presents of a tree in the order they were laid, so that the first ones
 * stay where they are when more come. `floor` is the ground with the skirt on
 * it, `air` the least height above the pool. What finds no safe place is left out. */
export function layGifts(tree: ChristmasTree, floor: Field, air: number): Gift[] {
  const { height, radius, skirt } = tree, roll = dice(tree.seed * .73 + .19), size = giftUnit(height), gifts: Gift[] = [], blocks: Block[] = [], inner = standReach(tree)
  const reach = floor.reach - floor.step, step = .5 * height * .1 + .12
  /** Presents stay below the lowest boughs, except in front of them. */
  const fits = (gift: Gift) => {
    const out = Math.hypot(gift.at[0], gift.at[2]), room = skirt * 1.02 + Math.max(0, out / radius - .88) * 6 * skirt
    return topOf(gift) < room
  }
  const free = (gift: Gift, but = -1) => {
    const block = blockOf(gift), wide = Math.hypot(...block.half)
    for (const [i, other] of blocks.entries()) {
      const far = Math.hypot(...add(block.middle, other.middle, -1))
      if (far < wide + Math.hypot(...other.half) + .01 && gap(block, other) < (i === but ? .0005 : .008)) return false
    }
    // The trunk stands in the way as a post.
    return gap(block, { middle: [0, .5, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], half: [inner * .8, 1, inner * .8] }) > 0
  }

  /** Laid down on the floor, with the slope. */
  function settle(gift: Gift, x: number, z: number, turn: number): Gift | undefined {
    const { wide, deep } = gift, cos = Math.cos(turn), sin = Math.sin(turn), n = 4, h: number[] = []
    let mean = 0, a = 0, b = 0, sa = 0, sb = 0
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const u = (i / n - .5) * wide, v = (j / n - .5) * deep, y = heightIn(floor, x + u * cos - v * sin, z + u * sin + v * cos)
      if (y < air || Math.abs(y) > step + .4 * height * .1) return
      h.push(y); mean += y; a += u * y; b += v * y; sa += u * u; sb += v * v
    }
    mean /= h.length; a /= sa; b /= sb
    let over = -Infinity, under = Infinity
    for (const [k, y] of h.entries()) {
      const rest = y - mean - a * (k % (n + 1) / n - .5) * wide - b * (Math.floor(k / (n + 1)) / n - .5) * deep
      over = Math.max(over, rest); under = Math.min(under, rest)
    }
    if (over - under - sink > Math.min(slack, .3 * gift.tall + .01)) return
    const side = unit([cos, a, sin]), front = unit([-sin, b, cos]), up = unit(cross(front, side))
    if (up[1] < steepest) return
    return { ...gift, side, up, at: [x, mean + over - sink, z] }
  }

  /** On top of one that lies well. */
  function stack(base: Gift): Gift | undefined {
    const { wide: w, deep: d } = base
    let best: Gift | undefined, least = Infinity
    for (const [k, under] of gifts.entries()) {
      if (under.shape === 'soft' || under.on !== 'floor' || under.loaded || under.tall > 1.25 * Math.min(under.wide, under.deep)) continue
      const room = under.shape === 'round' ? .7 : 1
      if (w > under.wide * room - .01 || d > under.deep * room - .01) continue
      for (let t = 0; t < 4; t++) {
        const twist = (roll() - .5) * .7, c = Math.cos(twist), s = Math.sin(twist), front = cross(under.side, under.up)
        const left = under.wide * room / 2 - .5 * (w * Math.abs(c) + d * Math.abs(s)) - .004, back = under.deep * room / 2 - .5 * (w * Math.abs(s) + d * Math.abs(c)) - .004
        if (left < 0 || back < 0) continue
        const u = (roll() - .5) * 1.6 * left, v = (roll() - .5) * 1.6 * back
        const gift: Gift = { ...base, on: 'gift', rest: k, up: under.up, side: add([under.side[0] * c, under.side[1] * c, under.side[2] * c], front, s),
          at: add(add(add(under.at, under.up, under.tall + .0006), under.side, u), front, v) }
        const worth = k * .2 + roll()
        if (worth < least && fits(gift) && free(gift, k)) { best = gift; least = worth }
      }
    }
    return best
  }
  /** On its edge, against a side of one that looks away from the trunk. */
  function lean(base: Gift): Gift | undefined {
    const { wide: w, deep: d } = base
    let best: Gift | undefined, least = .4
    for (const [k, back] of gifts.entries()) {
      if (back.shape !== 'box' || back.on !== 'floor' || back.tall < .5 * d) continue
      const front = cross(back.side, back.up)
      for (const [face, half, along] of [[front, back.deep / 2, back.side], [back.side, back.wide / 2, front], [add([0, 0, 0], back.side, -1), back.wide / 2, front]] as const) {
        const out = unit([face[0], 0, face[2]]), worth = roll() - 1.5 * (out[0] * back.at[0] + out[2] * back.at[2]) / (Math.hypot(back.at[0], back.at[2]) || 1)
        if (worth >= least) continue
        const tilt = .24 + .16 * roll(), slide = (roll() - .5) * .3 * (along === front ? back.deep : back.wide)
        const up: Point3 = [out[0] * Math.cos(tilt), Math.sin(tilt), out[2] * Math.cos(tilt)], side: Point3 = unit([out[2], 0, -out[0]])
        const down = cross(side, up), foot: Point3 = add(add(back.at, face, half), along, slide)
        /** Its lower edge on the floor, so far from the other one. */
        const stand = (far: number): Gift | undefined => {
          let high = -Infinity, low = Infinity
          for (let e = -2; e <= 2; e++) for (const thick of [0, base.tall]) {
            const p = add(add(add(foot, out, far), side, e / 4 * w), up, thick), y = heightIn(floor, p[0], p[2]) - up[1] * thick
            if (thick === 0) low = Math.min(low, y)
            high = Math.max(high, y)
          }
          if (low < air || high - low > .035) return
          return { ...base, on: 'lean', rest: k, up, side, at: add([foot[0] + out[0] * far, high - sink, foot[2] + out[2] * far], down, -d / 2) }
        }
        let near = 0, far = d
        for (let t = 0; t < 14; t++) {
          const middle = (near + far) / 2, gift = stand(middle)
          if (gift && gap(blockOf(gift), blocks[k]!) < .001) near = middle
          else far = middle
        }
        const gift = stand(far)
        if (gift && gap(blockOf(gift), blocks[k]!) < .004 && far > .25 * d * Math.sin(tilt) && fits(gift) && free(gift, k)) { best = gift; least = worth }
      }
    }
    return best
  }
  /** The large ones near the trunk, the small ones before them, most of them on the side that people see. */
  function lay(base: Gift, i: number): Gift | undefined {
    const { wide: w, deep: d } = base, bulk = Math.sqrt(w * d) / size, want = inner + .5 * d + (radius * 1.12 - inner) * Math.max(.06, .74 - .42 * bulk + .12 * i / plan.length)
    let best: Gift | undefined, least = Infinity
    for (let t = 0; t < 46; t++) {
      const spread = roll(), hand = (i + +(t > 24)) % 2 ? -1 : 1, azimuth = Math.PI / 2 + Math.PI * hand * spread ** 1.35 * (i < 5 && t < 24 ? .55 : 1), out = Math.min(reach - .6 * Math.hypot(w, d), want * (.8 + .55 * roll() * roll() + (t > 24 ? .5 * roll() : 0)))
      const x = out * Math.cos(azimuth), z = out * Math.sin(azimuth), gift = settle(base, x, z, azimuth - Math.PI / 2 + (roll() - .5) * 1.1)
      if (!gift || !fits(gift)) continue
      let near = gifts.length ? Infinity : 0
      for (const other of gifts) near = Math.min(near, Math.hypot(other.at[0] - x, 1.5 * (other.at[1] - gift.at[1]), other.at[2] - z) - .45 * (Math.min(w, d) + Math.min(other.wide, other.deep)))
      // It stays a heap: none lies by itself, or on a ledge below the others.
      if (near > (t > 24 ? 1.5 : .8) * size) continue
      const worth = Math.max(0, near) * 1.6 + Math.abs(out - want) + .5 * spread * radius + .25 * Math.abs(gift.at[1]) + 2 * (1 - gift.up[1])
      if (worth < least && free(gift)) { best = gift; least = worth }
    }
    return best
  }

  for (const [i, [shape, wide, tall, deep, way]] of plan.entries()) {
    const vary = () => size * (.9 + .24 * roll()), w = wide * vary(), d = shape === 'round' ? w : deep * vary()
    const base: Gift = { shape, at: [0, 0, 0], up: [0, 1, 0], side: [1, 0, 0], wide: w, deep: d, tall: tall * vary(), on: 'floor', rest: -1, loaded: false, seed: roll() }
    const smaller = (share: number): Gift => ({ ...base, wide: w * share, deep: d * share, tall: base.tall * share })
    // Where the ground is too rough for a large one, a smaller one may still find a place.
    const gift = (way === 'gift' ? stack(base) : way === 'lean' ? lean(base) : undefined) ?? lay(base, i) ?? lay(smaller(.72), i) ?? stack(smaller(.72)) ?? lay(smaller(.5), i)
    if (!gift) continue
    if (gift.on === 'gift') gifts[gift.rest]!.loaded = true
    gifts.push(gift)
    blocks.push(blockOf(gift))
  }
  return gifts
}
