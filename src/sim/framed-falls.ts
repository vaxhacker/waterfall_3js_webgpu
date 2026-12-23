import { fitCrop, inPicture, pictureAspect, type PictureCamera, type SceneCrop } from './scene-crop'

/** The middle of the falling sheet and its height, in meters. */
const falls = { x: -.72, y: 3.24, z: -2.9, height: 6.48 }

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
  return { x: Math.min(1 - width / 2, Math.max(width / 2, middle.x)), y: lip.y + height * (.5 - lipAt), width, height }
}
