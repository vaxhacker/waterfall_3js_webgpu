import type { BoulderShape } from '../sim/boulder-shapes'
import type { Boulder } from '../sim/placed-rocks'
import { places, stand } from '../sim/rock-places'
import { outline, type Pose } from './boulder-painter'
import { world, type View } from './boulder-view'

/** Where the hand aims for each place: the middle of what can be seen of a
 * boulder there with the others standing, in meters from the middle of the
 * falls and up from the pool. */
export const grips: readonly (readonly [number, number])[] =
  [[-.62, .68], [1.10, .44], [-1.98, .30], [1.98, .27], [.52, 1.44], [-1.58, 1.16], [-.46, 2.36], [1.72, .98]]
/** What a screen reader calls each place. */
export const placeNames = ['front, left of the middle', 'front, right of the middle', 'far left', 'far right',
  'second row, middle', 'second row, left', 'back, the tall one', 'second row, right'] as const

/** The falls that the places were drawn for, 5.4 m wide. */
const falls = (y: number) => Array.from({ length: 17 }, (_, i) => ({ x: -2.7 + i * 5.4 / 16, z: -1.04 - .16 * y }))
const known = new Map<string, Pose>()
/** A boulder standing in a place of the drawing. */
export function seated(place: number, { shape, turn }: Pick<Boulder, 'shape' | 'turn'>): Pose {
  const key = `${place} ${shape} ${turn}`, had = known.get(key)
  if (had) return had
  const p = stand(falls, place, { shape, turn, material: 'Slate' }), [across, up, deep] = p.form
  const pose: Pose = { shape, cut: p.shape.startsWith('tall') ? 1 : 0, yaw: p.yaw, at: [p.x, p.y, p.z], by: [across * p.size, up * p.size, deep * p.size] }
  known.set(key, pose)
  return pose
}
/** How far one place is from another, to find the nearest free one. */
export function apart(a: number, b: number) {
  const p = places[a]!, q = places[b]!
  return Math.hypot(p.x - q.x, (p.top - q.top) * .8, (p.out - q.out) * .6)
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
