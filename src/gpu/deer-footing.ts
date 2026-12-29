import { feetOf } from '@waterfallsim/studio/graphics/deer-pose'
import { rigOf } from '@waterfallsim/studio/graphics/deer-rig'
import type { Deer } from '@waterfallsim/studio/graphics/deer-sites'

export type Ground = Deer['ground']
/** Where a hoof stands, and whether the ground there holds it all around. */
export interface Hold {
  x: number
  y: number
  z: number
  firm: boolean
}

const { abs, atan, cos, max, min, sin } = Math
/** How much the ground may rise or fall 6 cm from the middle of a hoof. Beyond
 * it the hoof would hang in the air on one side or stand in stone. */
const edge = 0.065
/** Places around the one asked for, the nearest first, at a doe's size. */
const nearby = [0, 0.04, 0.08, 0.12].flatMap(r =>
  Array.from({ length: r ? 8 : 1 }, (_, i): [number, number] => [
    r * cos((i * Math.PI) / 4 + 9 * r),
    r * sin((i * Math.PI) / 4 + 9 * r),
  ]),
)
const known = new WeakMap<Ground, Map<number, Hold>>()

/** The hold a hoof finds within a hand's breadth of a place. It depends on the
 * place alone, so a hoof that stands never moves. */
export function holdAt(ground: Ground, x: number, z: number, size: number): Hold {
  let holds = known.get(ground)
  if (!holds || holds.size > 4000) {
    holds = new Map()
    known.set(ground, holds)
  }
  // To the tenth of a millimetre, within 400 m.
  const key = (Math.round(1e4 * x) + 4e6) * 8e6 + Math.round(1e4 * z) + 4e6,
    old = holds.get(key)
  if (old) return old
  let best: Hold | undefined,
    least = Infinity
  for (const [dx, dz] of nearby) {
    const px = x + size * dx,
      pz = z + size * dz,
      y = ground(px, pz)
    const rough = max(
      abs(ground(px + 0.06, pz) - y),
      abs(ground(px - 0.06, pz) - y),
      abs(ground(px, pz + 0.06) - y),
      abs(ground(px, pz - 0.06) - y),
    )
    if (rough < least) {
      least = rough
      best = { x: px, y, z: pz, firm: rough <= edge }
    }
    if (rough <= edge) break
  }
  holds.set(key, best!)
  return best!
}

/** The four places on the ground under a standing animal, to its left and
 * ahead of it in metres. No animal stands perfectly square. */
export function squareOf({ animal, size, seed }: Pick<Deer, 'animal' | 'size' | 'seed'>) {
  const rig = rigOf(animal),
    loose = 0.052 * rig.at.bladeL[1]
  return feetOf(rig).map(([side, , fore], i): readonly [side: number, fore: number] => [
    size * side,
    size * (fore + loose * sin(40 * seed + 2.4 * i)),
  ])
}

/** Slight relaxation of the legs when standing still, in model metres. */
export const standingRise = (withers: number) => -0.013 * 1.04 * withers

/** How the trunk settles over four hooves at these heights: tipped with the
 * slope, though less than it, and lower where the legs would not reach. One
 * that lies follows the ground. */
export function settleOver(heights: readonly number[], tall: number, lies = false) {
  const [a, b, c, d] = heights as [number, number, number, number],
    front = (a + b) / 2,
    rear = (c + d) / 2,
    left = (a + c) / 2,
    right = (b + d) / 2
  const long = abs(front - rear),
    across = max(abs(a - b), abs(c - d))
  /** What is over a limit, and nothing below it, without a corner between. */
  const over = (x: number, limit: number) => {
    const w = 0.04 * tall,
      t = x - limit * tall
    return t < -w ? 0 : t > w ? t : (t + w) ** 2 / (4 * w)
  }
  return {
    long: long / tall,
    across: across / tall,
    y: (front + rear) / 2 - (lies ? 0 : 0.35 * over(long, 0.3) + 0.4 * over(across, 0.17)),
    pitch: (lies ? 1 : 0.75) * atan((front - rear) / (0.73 * tall)),
    roll: (lies ? 0.9 : 0.3) * atan(min(tall, max(-tall, left - right)) / (0.2 * tall)),
  }
}
