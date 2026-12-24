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
  /** How far its row stands in front of the falling water. */
  out: number
  /** How far it reaches from its middle, each way around. */
  reach: ArrayLike<number>
  /** How far out the falls come down at x. */
  water(x: number): number
}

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

const sweeps = 16
/** What neighbors may sink into each other, in halves of the smaller one's
 * width: side by side, and one behind the other, where nobody sees it. */
const beside = .32, behind = .58
/** How far apart the rows start, and what is left of that under the water. */
const rows = 1.8, home = .5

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
/** Moves b away from a. The lighter one gives way more. */
function part(a: Stone, b: Stone, x: number, z: number) {
  const f = b.weight / (a.weight + b.weight)
  a.x -= x * f
  a.z -= z * f
  b.x += x * (1 - f)
  b.z += z * (1 - f)
}
const weigh = (stones: readonly Stone[]) => stones.reduce((sum, s) => sum + s.weight, 0)

/** Closes the ranks: whichever boulders there are lean on each other, as a
 * flood leaves them, in falls that reach `room` to each side. Left stays left
 * of right and front in front of back, and the heavy ones hardly move. */
export function wedge(stones: readonly Stone[], room: number) {
  keepIn(stones, room)
  if (stones.length < 2) {
    for (const s of stones) s.z = s.water(s.x) + s.out
    return
  }
  // A little nearer to the middle of the falls than their places are.
  const middle = .8 * stones.reduce((sum, s) => sum + s.weight * s.x, 0) / weigh(stones)
  const pairs = stones.flatMap((a, i) => stones.slice(i + 1).map(b => {
    const [left, right] = a.x <= b.x ? [a, b] : [b, a], [back, front] = a.out <= b.out ? [a, b] : [b, a], wide = a.half + b.half
    // The one behind shows past the one in front, more so when it is hardly taller.
    const show = wide - .76 * back.half * Math.max(1, back.top / front.top)
    return { left, right, back, front, wide, aside: Math.max(.15 * wide, show, Math.min(right.x - left.x, .85 * wide)), ahead: Math.min(rows * (front.out - back.out), .4 * wide) }
  }))
  for (const s of stones) s.z = s.water(s.x) + rows * s.out
  for (let n = 0; n < sweeps; n++) {
    // Drawn together less and less, so that at the end they only settle.
    const pull = 1 - n / sweeps
    for (const s of stones) {
      s.x += .25 * pull * (middle - s.x)
      s.z += .5 * pull * (s.water(s.x) + home * s.out - s.z)
    }
    for (let k = 0; k < 2; k++) {
      // The front rows give way before the back one leaves the falling water.
      for (const s of stones) s.z = Math.max(s.z, s.water(s.x) - .7 * s.deep)
      for (const { left, right, back, front, wide, aside, ahead } of pairs) {
        if (right.x - left.x > wide) continue
        const { clear, x, z } = between(left, right)
        if (clear < 0) part(left, right, -x * clear, -z * clear)
        const near = aside - right.x + left.x
        if (near > 0) part(left, right, near, 0)
        const level = ahead - front.z + back.z
        if (level > 0) part(back, front, 0, level)
      }
    }
    keepIn(stones, room)
  }
  join(stones)
  keepIn(stones, room)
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

/** Moves the whole pile under the falls, or to their middle when it is wider. */
function keepIn(stones: readonly Stone[], room: number) {
  const left = Math.min(...stones.map(s => s.x - s.half)), right = Math.max(...stones.map(s => s.x + s.half))
  const middle = (left + right) / 2, free = Math.max(0, room - (right - left) / 2), aside = Math.min(free, Math.max(-free, middle)) - middle
  for (const s of stones) s.x += aside
}
