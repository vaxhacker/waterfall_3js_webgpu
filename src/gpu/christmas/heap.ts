import { dice, type ChristmasTree, type Point3 } from '@waterfallsim/studio/graphics/christmas/shape'

/** Heights over a square around the trunk, in tree space, for many quick looks. */
export interface Field {
  reach: number
  step: number
  side: number
  heights: Float32Array
}
export function fieldOf(reach: number, step: number, height: (x: number, z: number) => number): Field {
  const side = 2 * Math.ceil(reach / step) + 1,
    half = (side - 1) / 2,
    heights = new Float32Array(side * side)
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) heights[j * side + i] = height((i - half) * step, (j - half) * step)
  return { reach, step, side, heights }
}
export function heightIn({ step, side, heights }: Field, x: number, z: number) {
  const half = (side - 1) / 2,
    last = side - 1.001
  const u = Math.min(last, Math.max(0, x / step + half)),
    v = Math.min(last, Math.max(0, z / step + half)),
    i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    k = j * side + i
  return (
    (1 - b) * ((1 - a) * heights[k]! + a * heights[k + 1]!) +
    b * ((1 - a) * heights[k + side]! + a * heights[k + side + 1]!)
  )
}

const add = (a: Point3, b: Point3, t = 1): Point3 => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t]
const dot = (a: Point3, b: Point3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Point3, b: Point3): Point3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const size3 = (a: Point3) => Math.sqrt(dot(a, a))
const unit = (a: Point3): Point3 => {
  const l = size3(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

export type GiftShape = 'box' | 'round' | 'soft'
/** A present as it lies. Its front is cross(side, up). */
export interface Gift {
  shape: GiftShape
  /** The middle of its underside, in tree space. */
  at: Point3
  up: Point3
  side: Point3
  /** From side to side, from front to back, and how thick it is, in meters. */
  wide: number
  deep: number
  tall: number
  /** What holds it: the ground or the skirt, a present under it, or one that it leans on. */
  on: 'floor' | 'gift' | 'lean'
  /** Which present that is, in the list. One that leans on -1 leans on the trunk. */
  rest: number
  /** Something lies on top of it, so there is no room for a bow. */
  loaded: boolean
  seed: number
}

interface Block {
  middle: Point3
  axes: readonly [Point3, Point3, Point3]
  half: Point3
}
const blockOf = ({
  at,
  up,
  side,
  wide,
  deep,
  tall,
}: Pick<Gift, 'at' | 'up' | 'side' | 'wide' | 'deep' | 'tall'>): Block => ({
  middle: add(at, up, tall / 2),
  axes: [side, up, cross(side, up)],
  half: [wide / 2, tall / 2, deep / 2],
})
/** Meters of air between two boxes along the direction that shows the most, below
 * 0 where they cut into each other. It looks no further once it found `enough`. */
function gap(a: Block, b: Block, enough = Infinity) {
  const apart: Point3 = add(b.middle, a.middle, -1)
  let most = -Infinity
  const look = (axis: Point3) => {
    const l = Math.sqrt(dot(axis, axis))
    if (l < 1e-3 || most >= enough) return
    let reach = 0
    for (let i = 0; i < 3; i++)
      reach += a.half[i]! * Math.abs(dot(a.axes[i]!, axis)) + b.half[i]! * Math.abs(dot(b.axes[i]!, axis))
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
  at[1] + tall * up[1] + (wide / 2) * Math.abs(side[1]) + (deep / 2) * Math.abs(cross(side, up)[1])

type Way = Gift['on']
/** The order in which they are laid: shape, width, thickness and depth in units,
 * and what it would like to rest on. The large ones carry the small ones. */
const plan: readonly (readonly [shape: GiftShape, wide: number, tall: number, deep: number, way: Way])[] = [
  ['box', 1.05, 0.86, 0.95, 'floor'],
  ['box', 1.6, 0.42, 1.1, 'floor'],
  ['box', 0.78, 0.5, 0.62, 'gift'],
  ['box', 0.66, 1.35, 0.6, 'floor'],
  ['box', 1.15, 0.17, 0.85, 'lean'],
  ['round', 0.92, 0.52, 0.92, 'floor'],
  ['box', 0.56, 0.54, 0.54, 'gift'],
  ['box', 1.9, 0.34, 0.5, 'floor'],
  ['soft', 1.15, 0.4, 0.82, 'floor'],
  ['box', 0.62, 0.3, 0.46, 'gift'],
  ['box', 1.25, 0.7, 0.8, 'floor'],
  ['box', 0.5, 0.46, 0.5, 'floor'],
  ['box', 0.9, 0.13, 0.66, 'lean'],
  ['round', 0.44, 1.05, 0.44, 'floor'],
  ['box', 0.7, 0.24, 0.7, 'gift'],
  ['box', 0.9, 0.9, 0.9, 'floor'],
  ['box', 1.3, 0.26, 0.9, 'floor'],
  ['box', 0.42, 0.4, 0.42, 'gift'],
  ['soft', 0.85, 0.32, 0.6, 'floor'],
  ['box', 0.55, 1.05, 0.5, 'floor'],
  ['round', 0.56, 0.3, 0.56, 'gift'],
  ['box', 1, 0.15, 0.74, 'lean'],
  ['box', 0.8, 0.62, 0.66, 'floor'],
  ['box', 0.5, 0.2, 0.36, 'gift'],
  ['box', 1.5, 0.3, 0.42, 'floor'],
  ['box', 0.6, 0.58, 0.6, 'floor'],
  ['box', 0.46, 0.36, 0.4, 'gift'],
  ['soft', 0.7, 0.3, 0.55, 'floor'],
  ['box', 0.74, 0.12, 0.56, 'lean'],
  ['box', 0.38, 0.36, 0.38, 'floor'],
]
/** Edge of a middling present, in meters. Presents grow slower than trees. */
export const giftUnit = (height: number) => Math.min(0.55, 0.075 + 0.062 * height)
/** How far the stand reaches from the trunk. No present goes there. */
export const standReach = ({ height, trunk }: ChristmasTree) => 2.2 * trunk + 0.03 * height + 0.05

/** The circle of a toy train, with its middle and the width of a car. */
interface Ring {
  radius: number
  x: number
  z: number
  wide: number
}
/** How far the farthest corner of a present is from the trunk, or from another place. */
export function reachOf(gift: Gift, x = 0, z = 0) {
  const { middle, axes, half } = blockOf(gift)
  let far = 0
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      for (const c of [-1, 1]) {
        const corner = add(add(add(middle, axes[0], a * half[0]), axes[1], b * half[1]), axes[2], c * half[2])
        far = Math.max(far, Math.hypot(corner[0] - x, corner[2] - z))
      }
  return far
}
/** Whether a train goes past a present: inside its circle, or behind it, where it doesn't hide the train. */
function besides(gift: Gift, { radius, x, z, wide }: Ring) {
  const { middle, axes, half } = blockOf(gift),
    from = Math.hypot(middle[0] - x, middle[2] - z)
  return (
    reachOf(gift, x, z) < radius - 0.85 * wide ||
    (middle[2] < z - 0.25 * radius &&
      from - Math.hypot(half[0], half[2]) - Math.abs(axes[1][0] * half[1]) > radius + 0.85 * wide)
  )
}

/** How far a present may hang over a hollow at one corner, and sink into moss or cloth. */
export const slack = 0.05,
  sink = 0.008
/** The steepest slope on which paper lies still on felt or moss. Tall ones stand only where it is more level. */
const steepest = 0.58

/** Where presents can lie: the ground with the skirt on it, the least height
 * above the pool, how far the stand is in the way, and the track of the toy train. */
export interface Room {
  floor: Field
  air: number
  stand: number
  track?: Ring | undefined
}
/** So many presents of a tree in the order they were laid: the first ones stay
 * where they are when more come. What finds no safe place is left out. */
export function layGifts(
  tree: ChristmasTree,
  { floor, air, stand: inner, track }: Room,
  most = plan.length,
): Gift[] {
  const { height, radius, skirt } = tree,
    roll = dice(tree.seed * 0.73 + 0.19),
    size = giftUnit(height),
    gifts: Gift[] = [],
    blocks: Block[] = []
  const outer = track ? track.radius : 1.3 * radius,
    reach = floor.reach - floor.step,
    step = 0.5 * height * 0.1 + 0.12
  /** Presents stay below the lowest boughs, except in front of them. */
  const fits = (gift: Gift) => {
    const out = Math.hypot(gift.at[0], gift.at[2]),
      room = skirt * 1.02 + Math.max(0, out / radius - 0.88) * 6 * skirt
    return topOf(gift) < room && (!track || besides(gift, track))
  }
  const post: Block = {
    middle: [0, 0.5, 0],
    axes: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
    half: [inner * 0.8, 1, inner * 0.8],
  }
  const free = (gift: Gift, but?: number) => {
    const block = blockOf(gift),
      wide = size3(block.half)
    for (let i = 0; i < blocks.length; i++) {
      const other = blocks[i]!,
        least = i === but ? 0.0005 : 0.008
      if (
        size3(add(block.middle, other.middle, -1)) < wide + size3(other.half) + 0.01 &&
        gap(block, other, least) < least
      )
        return false
    }
    return but === -1 || gap(block, post, 1e-6) > 0
  }

  /** Laid down on the floor, with the slope. */
  function settle(gift: Gift, x: number, z: number, turn: number): Gift | undefined {
    const { wide, deep } = gift,
      cos = Math.cos(turn),
      sin = Math.sin(turn),
      n = 4,
      h: number[] = [],
      most = Math.min(slack, 0.3 * gift.tall + 0.01) + sink
    const [p, q, r, s] = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].map(([u, v]) =>
      heightIn(
        floor,
        x + (u! * wide * cos - v! * deep * sin) / 2,
        z + (u! * wide * sin + v! * deep * cos) / 2,
      ),
    ) as [number, number, number, number]
    // Most places are out at one look at the corners: too rough, or too steep.
    if (
      Math.abs(p + s - q - r) > 2 * most ||
      Math.hypot((q + s - p - r) / (2 * wide), (r + s - p - q) / (2 * deep)) > 1.2 * steepest
    )
      return
    let mean = 0,
      a = 0,
      b = 0,
      sa = 0,
      sb = 0
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const u = (i / n - 0.5) * wide,
          v = (j / n - 0.5) * deep,
          y = heightIn(floor, x + u * cos - v * sin, z + u * sin + v * cos)
        if (y < air || Math.abs(y) > step + 0.4 * height * 0.1) return
        h.push(y)
        mean += y
        a += u * y
        b += v * y
        sa += u * u
        sb += v * v
      }
    mean /= h.length
    a /= sa
    b /= sb
    let over = -Infinity,
      under = Infinity
    for (const [k, y] of h.entries()) {
      const rest =
        y - mean - a * ((k % (n + 1)) / n - 0.5) * wide - b * (Math.floor(k / (n + 1)) / n - 0.5) * deep
      over = Math.max(over, rest)
      under = Math.min(under, rest)
    }
    if (over - under > most) return
    const side = unit([cos, a, sin]),
      front = unit([-sin, b, cos]),
      up = unit(cross(front, side))
    if (Math.hypot(up[0], up[2]) > Math.min(steepest, (0.32 * Math.min(wide, deep)) / gift.tall) * up[1])
      return
    return { ...gift, side, up, at: [x, mean + over - sink, z] }
  }

  /** On top of one that lies well. */
  function stack(base: Gift): Gift | undefined {
    const { wide: w, deep: d } = base
    let best: Gift | undefined,
      least = Infinity
    for (const [k, under] of gifts.entries()) {
      if (
        under.shape === 'soft' ||
        under.on !== 'floor' ||
        under.loaded ||
        under.tall > 1.25 * Math.min(under.wide, under.deep)
      )
        continue
      const room = under.shape === 'round' ? 0.7 : 1
      if (w > under.wide * room - 0.01 || d > under.deep * room - 0.01) continue
      for (let t = 0; t < 4; t++) {
        const twist = (roll() - 0.5) * 0.7,
          c = Math.cos(twist),
          s = Math.sin(twist),
          front = cross(under.side, under.up)
        const left = (under.wide * room) / 2 - 0.5 * (w * Math.abs(c) + d * Math.abs(s)) - 0.004,
          back = (under.deep * room) / 2 - 0.5 * (w * Math.abs(s) + d * Math.abs(c)) - 0.004
        if (left < 0 || back < 0) continue
        const u = (roll() - 0.5) * 1.6 * left,
          v = (roll() - 0.5) * 1.6 * back
        const gift: Gift = {
          ...base,
          on: 'gift',
          rest: k,
          up: under.up,
          side: add([under.side[0] * c, under.side[1] * c, under.side[2] * c], front, s),
          at: add(add(add(under.at, under.up, under.tall + 0.0006), under.side, u), front, v),
        }
        const worth = k * 0.1 + roll() - (2 * under.at[2]) / radius
        if (worth < least && fits(gift) && free(gift, k)) {
          best = gift
          least = worth
        }
      }
    }
    return best
  }
  /** On its edge, against the front of the trunk or a side of one that looks away from it. */
  function lean(base: Gift): Gift | undefined {
    const { wide: w, deep: d } = base
    let best: Gift | undefined,
      least = 0.4
    /** What holds it: the present or the trunk, one side of that, how far it is from the middle, and room to shift. */
    const backs: {
      k: number
      at: Point3
      block: Block
      face: Point3
      half: number
      along: Point3
      room: number
    }[] = []
    if (!gifts.some(({ on, rest }) => on === 'lean' && rest < 0))
      for (let t = 0; t < 5; t++) {
        const a = Math.PI / 2 + 1.7 * (roll() - 0.5),
          face: Point3 = [Math.cos(a), 0, Math.sin(a)],
          along: Point3 = [face[2], 0, -face[0]],
          half = tree.trunk
        backs.push({
          k: -1,
          at: [0, 0, 0],
          block: { middle: [0, 0, 0], axes: [along, [0, 1, 0], face], half: [half, 2, half] },
          face,
          half,
          along,
          room: 0,
        })
      }
    for (const [k, back] of gifts.entries()) {
      if (back.shape !== 'box' || back.on !== 'floor' || back.tall < 0.5 * d) continue
      const front = cross(back.side, back.up),
        one = { k, at: back.at, block: blocks[k]! }
      backs.push(
        { ...one, face: front, half: back.deep / 2, along: back.side, room: back.wide },
        { ...one, face: back.side, half: back.wide / 2, along: front, room: back.deep },
        { ...one, face: add([0, 0, 0], back.side, -1), half: back.wide / 2, along: front, room: back.deep },
      )
    }
    for (const { k, at, block, face, half, along, room } of backs) {
      const out = unit([face[0], 0, face[2]]),
        worth =
          k < 0
            ? -2 + roll()
            : roll() -
              (1.5 * (out[0] * at[0] + out[2] * at[2])) / (Math.hypot(at[0], at[2]) || 1) -
              out[2] -
              at[2] / radius
      if (worth >= least) continue
      const tilt = 0.24 + 0.16 * roll(),
        slide = (roll() - 0.5) * 0.3 * room
      const up: Point3 = [out[0] * Math.cos(tilt), Math.sin(tilt), out[2] * Math.cos(tilt)],
        side: Point3 = unit([out[2], 0, -out[0]])
      const down = cross(side, up),
        foot = add(add(at, face, half), along, slide)
      /** Its lower edge on the floor, so far from the other one. */
      const stand = (far: number): Gift | undefined => {
        let high = -Infinity,
          low = Infinity
        for (let e = -2; e <= 2; e++)
          for (const thick of [0, base.tall]) {
            const p = add(add(add(foot, out, far), side, (e / 4) * w), up, thick),
              y = heightIn(floor, p[0], p[2]) - up[1] * thick
            if (thick === 0) low = Math.min(low, y)
            high = Math.max(high, y)
          }
        if (low < air || high - low > 0.035) return
        return {
          ...base,
          on: 'lean',
          rest: k,
          up,
          side,
          at: add([foot[0] + out[0] * far, high - sink, foot[2] + out[2] * far], down, -d / 2),
        }
      }
      let near = 0,
        far = d
      for (let t = 0; t < 14; t++) {
        const middle = (near + far) / 2,
          gift = stand(middle)
        if (gift && gap(blockOf(gift), block) < 0.001) near = middle
        else far = middle
      }
      const gift = stand(far)
      if (
        gift &&
        gap(blockOf(gift), block) < 0.004 &&
        far > 0.25 * d * Math.sin(tilt) &&
        fits(gift) &&
        free(gift, k)
      ) {
        best = gift
        least = worth
      }
    }
    return best
  }
  /** The large ones farther in, the small ones before them, clear of the boughs
   * that hide what lies near the trunk: on the side that people see, or all around. */
  function lay(base: Gift, i: number, front: boolean): Gift | undefined {
    const { wide: w, deep: d } = base,
      bulk = Math.sqrt(w * d) / size,
      want = inner + 0.5 * d + (outer - inner) * Math.max(0.04, 0.82 - 0.4 * bulk + (0.12 * i) / plan.length)
    let best: Gift | undefined,
      least = Infinity
    for (let t = 0; t < 40; t++) {
      const spread = roll(),
        hand = (i + +(t > 24)) % 2 ? -1 : 1,
        azimuth = Math.PI / 2 + Math.PI * hand * spread * (front ? 0.56 : 1),
        out = Math.min(
          reach - 0.6 * Math.hypot(w, d),
          want * (0.8 + 0.55 * roll() * roll() + (t > 24 ? 0.5 * roll() : 0)),
        )
      const x = (track?.x ?? 0) + out * Math.cos(azimuth),
        z = (track?.z ?? 0) + out * Math.sin(azimuth),
        gift = settle(base, x, z, azimuth - Math.PI / 2 + (roll() - 0.5) * 1.1)
      if (!gift || !fits(gift)) continue
      let near = gifts.length ? Infinity : 0
      for (const other of gifts)
        near = Math.min(
          near,
          Math.hypot(other.at[0] - x, 1.5 * (other.at[1] - gift.at[1]), other.at[2] - z) -
            0.45 * (Math.min(w, d) + Math.min(other.wide, other.deep)),
        )
      // It stays a heap: none lies by itself, or on a ledge below the others.
      if (near > (t > 24 ? 1.5 : 0.7) * size) continue
      const worth =
        Math.max(0, near) * 1.6 +
        Math.abs(out - want) +
        (front ? 0.2 : 0.8) * spread * radius +
        0.25 * Math.abs(gift.at[1]) +
        2 * (1 - gift.up[1])
      if (worth < least && free(gift)) {
        best = gift
        least = worth
      }
    }
    return best
  }

  for (const [i, [shape, wide, tall, deep, way]] of plan.entries()) {
    if (gifts.length >= most) break
    const vary = () => size * (0.9 + 0.24 * roll()),
      w = wide * vary(),
      d = shape === 'round' ? w : deep * vary()
    const base: Gift = {
      shape,
      at: [0, 0, 0],
      up: [0, 1, 0],
      side: [1, 0, 0],
      wide: w,
      deep: d,
      tall: tall * vary(),
      on: 'floor',
      rest: -1,
      loaded: false,
      seed: roll(),
    }
    const smaller = (share: number): Gift => ({
      ...base,
      wide: w * share,
      deep: d * share,
      tall: base.tall * share,
    })
    // Where there is little room in front, a smaller one may still find some, there or on top of another. The rest goes behind.
    const gift =
      (way === 'gift' ? stack(base) : way === 'lean' ? lean(base) : undefined) ??
      (i % 6 < 5 ? lay(base, i, true) : undefined) ??
      lay(smaller(0.7), i, true) ??
      (shape === 'box' ? lean({ ...smaller(0.8), tall: 0.14 * size }) : undefined) ??
      stack(base) ??
      stack(smaller(0.7)) ??
      lay(smaller(0.5), i, true) ??
      lay(base, i, false) ??
      lay(smaller(0.6), i, false)
    if (!gift) continue
    if (gift.on === 'gift') gifts[gift.rest]!.loaded = true
    gifts.push(gift)
    blocks.push(blockOf(gift))
  }
  return gifts
}
