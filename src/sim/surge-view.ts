import { designerUniforms } from '@waterfallsim/studio/scene/designer'
import { brinkCurve } from '@waterfallsim/studio/scene/designer-flow'
import { fallsCrop, fitCrop, inPicture, pictureAspect, type PictureCamera, type SceneCrop } from '@waterfallsim/studio/scene/scene-crop'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { calmSurges } from '@waterfallsim/studio/scene/surge-kinds'

export interface Box { width: number, height: number }
/** Where one place on the lip shows in a glass, in its pixels. Places go from
 * -1 to 1 for the pushes that can be sent, and a little further to the ends
 * of the lip. */
export type LipLine = (across: number) => { x: number, y: number }

/** The middle of the lip in meters, as BRINK in the shaders. */
const lip = { x: -.72, y: 6.48, z: -3.26 }
/** Half of the lip, and how far from the middle surgeSent in surge.wgsl puts
 * the last push, for each unit of lip width. */
const half = 1.95, reach = 1.7
/** Half of a push of size 1 at the lip, in meters. The outer quarter of what
 * surgeSent draws has thinned out. */
const pushed = .75 * 1.15

/** Half the width of a push as a share of the way to the last one. */
export const pushWidth = (s: Settings, size: number) => pushed * size / (reach * s.lip)
/** The push that a tap sends, no bigger than the surges the falls show. Billows
 * have a size at which even the shortest tail flickers. */
export function tapPush(s: Settings) {
  const { surgeSize: size } = calmSurges(s)
  return { size, width: pushWidth(s, size) }
}

const within = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value))
/** How far under the top edge the lip stands. The marker needs the room, and
 * the pushes that come round need more. Raised goes from 0 to 1 between them. */
const headroom = ({ height }: Box, raised: number) =>
  within(54, .13 * height, 64) * (1 - raised) + within(104, .32 * height, 178) * raised

/** The part of the picture for a tall face: the lip near the top of the free
 * area, the landing at its foot, and the pool below it. A picture without
 * that much around the falls gives a closer view, with the lip in the same
 * place. */
export function surgeCrop(camera: PictureCamera, glass: Box, free: Box, raised = 0): SceneCrop {
  const shape = glass.width / glass.height, aspect = pictureAspect(camera), top = headroom(free, raised)
  const brink = inPicture(camera, lip.x, lip.y, lip.z), foot = inPicture(camera, lip.x, 0, lip.z)
  if (!brink || !foot || foot.y <= brink.y || brink.x < .05 || brink.x > .95 || brink.y < .05 || brink.y > .95) return fallsCrop(camera, shape, 1.2)
  const across = free.width / 2 / glass.width, down = top / glass.height
  const wanted = (foot.y - brink.y) * glass.height / (free.height - top)
  const height = Math.min(wanted, brink.y / down, (1 - brink.y) / (1 - down), Math.min(brink.x / across, (1 - brink.x) / (1 - across)) * aspect / shape)
  return fitCrop(aspect, shape, brink.x + (.5 - across) * height * shape / aspect, brink.y + (.5 - down) * height, height)
}

/** Follow the lip across the glass, narrow falls included. A camera that sees
 * almost none of it gets a level line, so that a tap still has a place to go. */
export function lipLine(camera: PictureCamera, crop: SceneCrop, glass: Box, free: Box, s: Settings, raised = 0): LipLine {
  const design = designerUniforms(s)
  const point = (across: number) => {
    const along = Math.max(-half, Math.min(half, reach * across)) * s.lip
    const [x, z] = brinkCurve(design, along / (2 * half * s.lip))
    const at = inPicture(camera, lip.x + along + x, lip.y, lip.z + z)
    return at && { x: ((at.x - crop.x) / crop.width + .5) * glass.width, y: ((at.y - crop.y) / crop.height + .5) * glass.height }
  }
  const left = point(-1), middle = point(0), right = point(1)
  const seen = left && middle && right && Math.min(free.width, Math.max(left.x, right.x)) - Math.max(0, Math.min(left.x, right.x))
  const top = headroom(free, raised)
  if (!seen || seen < 16 || middle.y > free.height * .8) return across => ({ x: free.width * (.5 + .42 * across), y: top })
  return across => {
    const { x, y } = point(across) ?? middle
    return { x, y: Math.max(34, y) }
  }
}

/** The place on the lip above or below a point of the glass. */
export function placeOnLip(line: LipLine, x: number) {
  let best = 0, distance = Infinity
  for (let i = -50; i <= 50; i++) {
    const away = Math.abs(line(i / 50).x - x)
    if (away < distance) {
      distance = away
      best = i / 50
    }
  }
  return best
}
