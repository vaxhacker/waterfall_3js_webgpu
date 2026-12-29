/** A boulder in its pile, seen from above: x across the falls from their
 * middle, z out from them. In meters. */
export interface Stone {
  /** Its middle at the pool. It starts where it would stand alone. */
  x: number
  z: number
  /** Half its width and depth, its top above the pool and how hard it is to push. */
  half: number
  deep: number
  top: number
  weight: number
  /** How far it stands in front of the falling water when it stands alone. */
  out: number
  /** Whether it belongs to the front row. */
  low: boolean
  /** How far it reaches from its middle, each way around. */
  reach: ArrayLike<number>
  /** Its left and right side, from the pool to its top in equal steps. */
  sides: readonly (readonly [number, number])[]
}
const sidesAt = ({ sides, top }: Stone, high: number) => sides[Math.floor(high / top * sides.length)]!

// Side by side they sink this far into each other, in shares of the smaller
// one's half width, and one behind the other deeper: the slope hides that.
const beside = .4, behind = .6
// So much of the smaller of two neighbors is covered, half way up the lower one.
const share = .4
// The rows start this much farther apart, and the pile settles in this many
// turns. Each push goes only part of the way, so no single one upsets it.
const rows = 1.4, sweeps = 12, ease = .6
const ways = 32
const east = Array.from({ length: ways }, (_, i) => Math.cos(2 * Math.PI * i / ways))
const south = Array.from({ length: ways }, (_, i) => Math.sin(2 * Math.PI * i / ways))
/** The reach of an outline, from its points in pairs of x and z. */
export function reachOf(points: readonly number[]) {
  return east.map((x, n) => {
    let far = -Infinity
    for (let i = 0; i < points.length; i += 2) far = Math.max(far, points[i]! * x + points[i + 1]! * south[n]!)
    return far
  })
}

/** How far b stands clear of a, and the way it lies. Less than nothing when
 * they are deeper in each other than neighbors may be. */
function between(a: Stone, b: Stone) {
  const dx = b.x - a.x, dz = b.z - a.z
  let far = -Infinity, at = 0
  for (let i = 0; i < ways; i++) {
    const d = dx * east[i]! + dz * south[i]! - a.reach[i]! - b.reach[(i + ways / 2) % ways]!
    if (d <= far) continue
    far = d
    at = i
  }
  const x = east[at]!, z = south[at]!
  return { clear: far + Math.min(a.half, b.half) * (beside + (behind - beside) * z * z), x, z }
}
/** How far b still has to come forward to stand clear of a. */
function lacking(a: Stone, b: Stone) {
  const dx = b.x - a.x, dz = b.z - a.z, least = Math.min(a.half, b.half)
  let near = Infinity
  for (let i = 1; i < ways / 2; i++) {
    const z = south[i]!, d = dx * east[i]! + dz * z - a.reach[i]! - b.reach[i + ways / 2]!
    near = Math.min(near, -(d + least * (beside + (behind - beside) * z * z)) / z)
  }
  return Math.max(0, near)
}
/** Moves b away from a. The lighter one gives way more. */
function part(a: Stone, b: Stone, x: number, z: number) {
  const f = b.weight / (a.weight + b.weight)
  a.x -= x * f
  a.z -= z * f
  b.x += x * (1 - f)
  b.z += z * (1 - f)
}
/** How far back it may go, in shares of its depth. The falls lean out as they
 * come down, so one that stands high would have its top behind the water. */
const backward = ({ top }: Stone) => .8 - .25 * Math.min(1, Math.max(0, (top - 2) / .5))
const weigh = (stones: readonly Stone[]) => stones.reduce((sum, s) => sum + s.weight, 0)

/** Closes the ranks: whichever boulders there are lean on each other, as a
 * flood leaves them. Neighbors overlap for whoever looks at the falls, one in
 * front of the other. Left stays left of right and front in front of back, and
 * the heavy ones hardly move. */
export function wedge(stones: readonly Stone[]) {
  for (const s of stones) s.z = s.out
  if (stones.length < 2) return
  const middle = .8 * stones.reduce((sum, s) => sum + s.weight * s.x, 0) / weigh(stones), order = [...stones].sort((a, b) => a.x - b.x)
  const sorted = (a: Stone, b: Stone) => a.out <= b.out ? [a, b] as const : [b, a] as const
  // The one behind stays in view beside or above the one in front.
  const apart = (a: Stone, b: Stone) => {
    const [back, front] = sorted(a, b), wide = a.half + b.half
    return Math.max(.1 * wide, wide - .76 * back.half * Math.max(1, back.top / front.top))
  }
  const pairs = order.flatMap((left, i) => order.slice(i + 1).map((right, j) => {
    const [back, front] = sorted(left, right), wide = left.half + right.half, high = .5 * Math.min(left.top, right.top), row = order.slice(i, i + j + 2)
    let most = Infinity
    if (!j || left.low && right.low && !row.slice(1, -1).some(s => s.low)) {
      // Neighbors cover a good part of each other, half way up the lower one, and stand no farther apart than their places.
      const [l, end] = sidesAt(left, high), [start, r] = sidesAt(right, high)
      most = Math.min(right.x - left.x, end - start - share * Math.min(end - l, r - start))
      // Those in the row behind them keep most of their room.
      if (j) most = Math.max(most, row.slice(1).reduce((sum, s, n) => sum + apart(row[n]!, s), 0) * .85)
    }
    return { left, right, back, front, wide, least: Math.min(most, apart(left, right)), most, ahead: Math.min(rows * (front.out - back.out), .4 * wide) }
  }))
  for (const s of stones) s.z = rows * s.out
  for (let n = 0; n < sweeps; n++) {
    const pull = 1 - n / sweeps
    for (const s of stones) {
      s.x += .04 * stones.length * pull * (middle - s.x)
      s.z += .5 * pull * (.5 * s.out - s.z)
    }
    for (let k = 0; k < 2; k++) {
      // The water still comes down on every one.
      for (const s of stones) s.z = Math.min(1.25 * s.deep, Math.max(s.z, -backward(s) * s.deep))
      for (const { left, right, back, front, wide, most, ahead } of pairs) {
        if (right.x - left.x > wide) continue
        if (Math.abs(front.z - back.z) < front.deep + back.deep) {
          const { clear, x, z } = between(left, right)
          if (clear < 0) {
            // Two that can't go farther apart make room one behind the other.
            if (x < 0 || right.x - left.x - x * clear > most) part(back, front, 0, ease * lacking(back, front))
            else part(left, right, -ease * x * clear, -ease * z * clear)
          }
        }
        part(back, front, 0, Math.max(0, ahead - front.z + back.z))
      }
      for (const { left, right, least, most } of pairs) {
        const now = right.x - left.x
        part(left, right, Math.min(most, Math.max(least, now)) - now, 0)
      }
    }
  }
  join(stones)
  // The last push can put a short stone in front of the stream. Slide the
  // pile back as a unit, keeping its joints and the tallest tops in view.
  const excess = Math.max(...stones.map(s => s.z - .9 * s.deep))
  const room = Math.min(...stones.map(s => s.z + backward(s) * s.deep))
  const shift = Math.max(0, Math.min(excess, room))
  for (const s of stones) s.z -= shift
}

/** Whatever still stands apart slides together, the nearest first. */
function join(stones: readonly Stone[]) {
  const groups = stones.map(s => [s])
  while (groups.length > 1) {
    let least = { clear: Infinity, x: 0, z: 0 }, one = groups[0]!, other = one
    for (const g of groups) for (const h of groups.slice(groups.indexOf(g) + 1)) for (const a of g) for (const b of h) {
      const now = between(a, b)
      if (now.clear < least.clear) [least, one, other] = [now, g, h]
    }
    const gap = Math.max(0, least.clear), f = weigh(other) / (weigh(one) + weigh(other))
    for (const s of one) {
      s.x += least.x * gap * f
      s.z += least.z * gap * f
    }
    for (const s of other) {
      s.x -= least.x * gap * (1 - f)
      s.z -= least.z * gap * (1 - f)
    }
    one.push(...other)
    groups.splice(groups.indexOf(other), 1)
  }
}
