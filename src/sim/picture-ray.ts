import type { PictureCamera, SceneCrop } from '@waterfallsim/studio/scene/scene-crop'

export interface Point { readonly x: number; readonly y: number; readonly z: number }
const at = (m: ArrayLike<number>, i: number) => m[i] ?? 0

/** From a place in the picture out into the scene, the way back from
 * `inPicture`. The direction covers one meter of depth. */
export function pictureRay({ matrixWorld, projectionMatrix }: PictureCamera, u: number, v: number) {
  const m = matrixWorld.elements, p = projectionMatrix.elements
  // Undo the film shift and flip screen Y to get camera coordinates (across, up,
  // −1). At the bottom right of a square 90° view the ray is (1,−1,−1) in that
  // frame. One step covers √3 metres but advances one metre in depth.
  const across = (2 * u - 1 + at(p, 8)) / at(p, 0), up = (1 - 2 * v + at(p, 9)) / at(p, 5)
  const along = (i: number) => across * at(m, i) + up * at(m, i + 4) - at(m, i + 8)
  return { from: { x: at(m, 12), y: at(m, 13), z: at(m, 14) }, to: { x: along(0), y: along(1), z: along(2) } }
}

/** The point of a level plane under a place in the picture. Nothing at or
 * above its horizon. */
export function levelHit(camera: PictureCamera, u: number, v: number, y = 0): Point | undefined {
  // Solve from.y + t·to.y = y. With a level camera 2 m up, looking .02 m down per
  // metre of depth puts the hit at 100 m. Halve the slope and it reaches the 200 m
  // limit.
  const { from, to } = pictureRay(camera, u, v), t = (y - from.y) / to.y
  if (!Number.isFinite(t) || t < 0.05 || t > 200) return
  return { x: from.x + t * to.x, y, z: from.z + t * to.z }
}

/** Unit vector to the right of the picture along the ground. */
export function pictureRight({ matrixWorld: { elements: m } }: PictureCamera) {
  const length = Math.hypot(at(m, 8), at(m, 10))
  return length > 0.1 ? { x: at(m, 10) / length, z: -at(m, 8) / length } : undefined
}

/** Distance to the right of a point and height, on the upright plane through
 * it that faces the camera. Nothing when the camera looks straight down. */
export function uprightHit(camera: PictureCamera, u: number, v: number, through: Point) {
  const right = pictureRight(camera)
  if (!right) return
  const { from, to } = pictureRay(camera, u, v)
  // In the ground plane, (−right.z, right.x) is perpendicular to the upright
  // plane. Divide the separation along this normal by the ray's speed along it.
  const t = ((through.x - from.x) * -right.z + (through.z - from.z) * right.x) / (to.x * -right.z + to.z * right.x)
  if (!Number.isFinite(t) || t < 0.05 || t > 200) return
  return { across: (from.x + t * to.x - through.x) * right.x + (from.z + t * to.z - through.z) * right.z, y: from.y + t * to.y }
}

/** Between a cropped window, zero to one across it, and the whole picture. */
export const intoCrop = (crop: SceneCrop, u: number, v: number) =>
  ({ x: (u - crop.x) / crop.width + 0.5, y: (v - crop.y) / crop.height + 0.5 })
export const outOfCrop = (crop: SceneCrop, x: number, y: number) =>
  ({ u: crop.x + (x - 0.5) * crop.width, v: crop.y + (y - 0.5) * crop.height })
