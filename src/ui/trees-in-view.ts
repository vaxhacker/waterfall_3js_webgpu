import type { Land } from '@waterfallsim/studio/graphics/deer-sites'
import type { ChristmasTree } from '@waterfallsim/studio/graphics/christmas/shape'
import type { Point } from '@waterfallsim/studio/scene/bent-space'
import { inside, open, type Shot } from '@waterfallsim/studio/ui/herd-view'

export type Body = Pick<ChristmasTree, 'x' | 'y' | 'z' | 'height' | 'radius'>
/** The foot, the topper and the widest boughs on both sides. */
export const outline = ({ x, y, z, height, radius }: Body): Point[] =>
  [[x, y + .08 * height, z], [x, y + 1.1 * height, z], [x - radius, y + .2 * height, z], [x + radius, y + .2 * height, z]]
/** Whether a tree stands between the viewer and a point. */
function between({ camera: { position: eye } }: Shot, { x, y, z, height, radius }: Body, [px, py, pz]: Point) {
  const dx = px - eye.x, dz = pz - eye.z, t = ((x - eye.x) * dx + (z - eye.z) * dz) / (dx * dx + dz * dz)
  if (t <= 0 || t >= 1) return false
  const up = (eye.y + (py - eye.y) * t - y) / height
  return up > 0 && up < 1.1 && Math.hypot(eye.x + dx * t - x, eye.z + dz * t - z) < radius * Math.max(0, 1 - up) + .04 * height
}
/** How much of some points a tree hides, from 0 to 1. */
export const hides = (shot: Shot, tree: Body, points: readonly Point[]) => points.filter((point) => between(shot, tree, point)).length / points.length

/** Whether a picture has all of a tree in it, and nothing solid in front. */
export const isWhole = (shot: Shot, tree: Body, land: Land) => outline(tree).every((point) => inside(shot, point) && open(shot, point, land))
