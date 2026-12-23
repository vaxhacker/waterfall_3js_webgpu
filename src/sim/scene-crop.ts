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

/** The largest piece of the picture with this shape, width over height. */
export function fitCrop(aspect: number, shape: number, x = .5, y = .5, height = 1): SceneCrop {
  const tall = clamp(height, .05, Math.min(1, aspect / shape)), width = tall * shape / aspect
  return { x: clamp(x, width / 2, 1 - width / 2), y: clamp(y, tall / 2, 1 - tall / 2), width, height: tall }
}

/** Cut a piece with the falls in its middle. Size is its height against the
 * falls. A camera that looks away or stands in the water gives the middle of
 * its picture. */
export function fallsCrop(camera: PictureCamera, shape: number, size = 1.5): SceneCrop {
  const aspect = pictureAspect(camera), ends = fallsEnds(camera)
  if (!ends) return fitCrop(aspect, shape)
  const { middle, lip, foot } = ends
  return fitCrop(aspect, shape, middle.x, middle.y, Math.max(.16, size * Math.hypot((lip.x - foot.x) * aspect, lip.y - foot.y)))
}
/** The falls in the picture, or nothing for a camera that looks away. */
function fallsEnds(camera: PictureCamera) {
  const middle = inPicture(camera, falls.x, falls.y, falls.z)
  const lip = inPicture(camera, falls.x, falls.y + falls.height / 2, falls.z)
  const foot = inPicture(camera, falls.x, falls.y - falls.height / 2, falls.z)
  if (!middle || !lip || !foot || middle.x < 0 || middle.x > 1 || middle.y < -.2 || middle.y > 1.2) return
  return { middle, lip, foot }
}

/** Cut a piece whose lip and foot of the falls land at two given heights of
 * the box, so that artwork above them lines up in every scene. The piece may
 * start above the frame, where the picture repeats its first row: fade that
 * part out. `squash` is how much flatter than the frame it may get. */
export function framedFalls(camera: PictureCamera, shape: number, lipAt: number, footAt: number, squash = 1.34): SceneCrop {
  const aspect = pictureAspect(camera), ends = fallsEnds(camera), widest = aspect / shape * squash
  if (!ends || ends.foot.y - ends.lip.y < .05) return fitCrop(aspect, shape)
  const { lip, foot, middle } = ends
  const height = Math.max(.16, Math.min((foot.y - lip.y) / (footAt - lipAt), widest, Math.max(.2, (1 - lip.y) / (1 - lipAt))))
  const width = Math.min(1, height * shape / aspect)
  return { x: clamp(middle.x, width / 2, 1 - width / 2), y: lip.y + height * (.5 - lipAt), width, height }
}
