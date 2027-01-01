import { airTime } from '@waterfallsim/studio/scene/nappe'
import { inPicture, pictureAspect, uprightness, type PictureCamera } from '@waterfallsim/studio/scene/scene-crop'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** The strongest streaks that stay calm on an upright picture, by the measure
 * below. It parts the library: of 474 scenes, nearly all that flickered on a
 * phone because of their water were above it, and few of the others. */
const calm = .6

/** How much is left of the streaks in the falling water. They race past, and
 * where they are strong, well lit and large in the picture, whole parts of an
 * upright picture flicker with them. There they are held back to what stays
 * calm. A picture at least as wide as it is high keeps them as they are set. */
export function streaksKept(camera: PictureCamera, s: Settings) {
  const upright = uprightness(camera)
  if (!upright) return 1
  const lip = inPicture(camera, -.72, 6.48, -2.9), foot = inPicture(camera, -.72, 0, -2.9)
  // Too close to see both ends: the falls are larger than the picture.
  const height = lip && foot ? Math.min(1.5, Math.hypot((lip.x - foot.x) * pictureAspect(camera), lip.y - foot.y)) : 1.5
  const streaks = (s.fallChunks + s.fallGrain + s.fallBells) / 2.16
  // One for falls as high as they are drawn, at their own speed.
  const pace = 1.184 * s.fallDirection * s.timeScale / airTime(s)
  const swing = height ** 1.5 * (streaks * pace) ** 2 * s.ambient * Math.sqrt(s.sunlight * s.flow / 10.5)
  return 1 - upright * Math.max(0, 1 - calm / swing)
}
