/** Part of the camera's picture: center and extent, each from zero to one. */
export interface SceneCrop { x: number, y: number, width: number, height: number }
export const wholeScene: SceneCrop = { x: .5, y: .5, width: 1, height: 1 }

/** The two matrices that place a point in the picture. A three.js camera fits. */
export interface PictureCamera {
  matrixWorld: { elements: ArrayLike<number> }
  projectionMatrix: { elements: ArrayLike<number> }
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const at = (m: ArrayLike<number>, i: number) => m[i] ?? 0
/** The middle of the falling sheet and its height, in meters. */
const falls = { x: -.72, y: 3.24, z: -2.9, height: 6.48 }

/** Width over height. */
export const pictureAspect = ({ projectionMatrix: { elements: p } }: PictureCamera) => at(p, 5) / at(p, 0)

/** Where a point of the scene lands in the picture. Nothing for a point
 * behind the camera. */
export function inPicture({ matrixWorld, projectionMatrix }: PictureCamera, x: number, y: number, z: number) {
  const m = matrixWorld.elements, p = projectionMatrix.elements
  const dx = x - at(m, 12), dy = y - at(m, 13), dz = z - at(m, 14)
  const along = (i: number) => dx * at(m, i) + dy * at(m, i + 1) + dz * at(m, i + 2)
  const depth = -along(8)
  if (depth < .1) return
  return {
    x: .5 + .5 * (at(p, 0) * along(0) / depth - at(p, 8)),
    y: .5 - .5 * (at(p, 5) * along(4) / depth - at(p, 9)),
  }
}

/** How high above the ground at x and z a line across the picture passes.
 * `down` counts from the top edge at zero to the bottom at one. Nothing for a
 * place behind the camera, or where the line never meets the upright. */
export function heightInPicture({ matrixWorld, projectionMatrix }: PictureCamera, x: number, z: number, down = 0) {
  const m = matrixWorld.elements, p = projectionMatrix.elements
  const dx = x - at(m, 12), dy = -at(m, 13), dz = z - at(m, 14)
  const along = (i: number) => dx * at(m, i) + dy * at(m, i + 1) + dz * at(m, i + 2)
  if (-along(8) < .1) return
  const slope = 1 - 2 * down + at(p, 9), rise = at(p, 5) * at(m, 5) + slope * at(m, 9)
  if (rise < 1e-6) return
  return (-slope * along(8) - at(p, 5) * along(4)) / rise
}

/** The largest piece of the picture with this shape, width over height. */
export function fitCrop(aspect: number, shape: number, x = .5, y = .5, height = 1): SceneCrop {
  const tall = clamp(height, .05, Math.min(1, aspect / shape)), width = tall * shape / aspect
  return { x: clamp(x, width / 2, 1 - width / 2), y: clamp(y, tall / 2, 1 - tall / 2), width, height: tall }
}

/** Cut a piece with the falls in its middle. Size is its height against the
 * falls. A camera that looks away or stands in the water gives the middle of
 * its picture. */
export function fallsCrop(camera: PictureCamera, shape: number, size = 1.5): SceneCrop {
  const aspect = pictureAspect(camera)
  const middle = inPicture(camera, falls.x, falls.y, falls.z)
  const lip = inPicture(camera, falls.x, falls.y + falls.height / 2, falls.z)
  const foot = inPicture(camera, falls.x, falls.y - falls.height / 2, falls.z)
  if (!middle || !lip || !foot || middle.x < 0 || middle.x > 1 || middle.y < -.2 || middle.y > 1.2) return fitCrop(aspect, shape)
  return fitCrop(aspect, shape, middle.x, middle.y, Math.max(.16, size * Math.hypot((lip.x - foot.x) * aspect, lip.y - foot.y)))
}

/** The largest piece of the picture, up to `size` times the falls, that has
 * their middle at this place in it. For a glass much larger than the falls. */
export function fallsAt(camera: PictureCamera, shape: number, size: number, across = .5, down = .5): SceneCrop {
  const aspect = pictureAspect(camera)
  const close = fallsCrop(camera, shape, 1)
  const middle = inPicture(camera, falls.x, falls.y, falls.z)
  if (!middle || middle.x < 0 || middle.x > 1 || middle.y < -.2 || middle.y > 1.2) return close
  const room = Math.min(middle.x / across, (1 - middle.x) / (1 - across)) * aspect / shape
  const height = clamp(close.height * size, .16, Math.max(.16, Math.min(1, room)))
  return fitCrop(aspect, shape, middle.x + (.5 - across) * height * shape / aspect, middle.y + (.5 - down) * height, height)
}
