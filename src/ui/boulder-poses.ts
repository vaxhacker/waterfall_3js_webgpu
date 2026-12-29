import type { BoulderShape } from '@waterfallsim/studio/scene/boulder-shapes'
import type { Boulder } from '@waterfallsim/studio/scene/placed-rocks'
import { layPile } from '@waterfallsim/studio/scene/rock-places'
import { outline, type Pose } from '@waterfallsim/studio/ui/boulder-painter'
import { sights, type Sight } from '@waterfallsim/studio/ui/boulder-sight'
import { world, type View } from '@waterfallsim/studio/ui/boulder-view'

/** What a screen reader calls each place. */
export const placeNames = ['front, left of the middle', 'front, right of the middle', 'far left', 'far right',
  'second row, middle', 'second row, left', 'back, the tall one', 'second row, right'] as const

/** The falls that the drawing shows, 5.4 m wide. */
const falls = (y: number) => Array.from({ length: 17 }, (_, i) => ({ x: -2.7 + i * 5.4 / 16, z: -1.04 - .16 * y }))

/** What stands in each place, whatever stone it is cut from. */
export type Standing = readonly (Pick<Boulder, 'shape' | 'turn'> | null)[]
/** A whole pile as it stands in the drawing, one entry for each place. */
export interface Laid { poses: readonly (Pose | null)[]; sights: readonly (Sight | null)[] }
const known = new Map<string, Laid>()
/** Where every boulder of a pile stands, and what can be seen of it. Each pile
 * is laid once, so this is free for one that is already there. */
export function laid(pile: Standing): Laid {
  const key = pile.map(b => b ? b.shape + b.turn : '').join()
  let made = known.get(key)
  if (made) return made
  const poses = layPile(falls, pile.map(b => b && { shape: b.shape, turn: b.turn, material: 'Slate' })).map((p): Pose | null => p && {
    shape: p.shape.slice(p.shape.indexOf(' ') + 1) as BoulderShape, cut: p.shape.startsWith('tall') ? 1 : 0, yaw: p.yaw,
    at: [p.x, p.y, p.z], by: [p.form[0] * p.size, p.form[1] * p.size, p.form[2] * p.size],
  })
  made = { poses, sights: sights(poses) }
  known.set(key, made)
  // The oldest leaves. A drag needs eight, and a few more around it.
  if (known.size > 256) known.delete(known.keys().next().value!)
  return made
}

const alone = (place: number) => laid(Array.from({ length: placeNames.length }, (_, i) => i === place ? { shape: 'Round', turn: 0 } : null)).poses[place]!
/** How far one place is from another, to find the nearest free one. */
export function apart(a: number, b: number) {
  const { at: p, by: r } = alone(a), { at: q, by: s } = alone(b)
  return Math.hypot(p[0] - q[0], (p[1] + r[1] - q[1] - s[1]) * .8, (p[2] - q[2]) * .6)
}

/** The boulders on the ledge: half sizes in meters at its distance, and which way they face. */
const shelf: Record<BoulderShape, { by: readonly [number, number, number]; yaw: number }> = {
  Round: { by: [.385, .42, .36], yaw: 30 }, Dome: { by: [.47, .31, .40], yaw: 20 }, Block: { by: [.40, .40, .37], yaw: 28 },
  Wedge: { by: [.42, .42, .37], yaw: 12 }, Tooth: { by: [.375, .48, .36], yaw: 40 },
}
export const shelfZ = 2
/** A boulder on the ledge, with its foot at a point of the drawing. */
export function onShelf(view: View, shape: BoulderShape, px: number, ground: number, grow = 1): Pose {
  const { by: full, yaw } = shelf[shape], [across, up, deep] = full.map(v => v * grow) as [number, number, number]
  const { X, Y } = outline(shape, false, yaw), at = world(view, px, ground, shelfZ)
  return { shape, yaw, cut: 0, by: [across, up, deep], at: [at.x - across * (X[0] + X[1]) / 2, at.y - up * Y[0], shelfZ] }
}
