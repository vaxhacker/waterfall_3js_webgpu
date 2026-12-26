import { fitCrop, inPicture, pictureAspect, type PictureCamera, type SceneCrop } from '../../../simulation/camera/scene-crop'
import type { Terrain } from '../../../simulation/land/terrain/terrain'

/** The highest flood the pool can hold, in meters. */
export const highest = 1.4
/** How many meters of the shore the picture shows from top to bottom. */
const tall = 3.3
/** The least of the picture the whole range may take up. A camera looking
 * straight down would otherwise put both lines on one pixel. */
const least = .12
const falls = { x: -.72, z: -2.9 }
/** Where the falling water hides the rock behind it: half its width, and how far out it lands. */
const sheet = { half: 2.5, front: -1.2 }

/** Where the falls land, and how far the mist hangs around it. */
const plunge = { z: -1.6, reach: 4.6 }

type Ground = Pick<Terrain, 'at'>
/** A spot where rock rises out of the pool, and which way it rises. */
export interface Shore { x: number, z: number, side: 1 | -1 }

const inside = (at: { x: number, y: number } | undefined, edge = 0): at is { x: number, y: number } =>
  !!at && at.x > edge && at.x < 1 - edge && at.y > edge && at.y < 1 - edge

/** Whether the camera sees this spot at the height of a flood over the rocks in front. */
function clear(ground: Ground, { matrixWorld: { elements: m } }: PictureCamera, x: number, y: number, z: number) {
  const dx = (m[12] ?? 0) - x, dy = (m[13] ?? 0) - y, dz = (m[14] ?? 0) - z, steps = 24
  for (let i = 2; i < steps; i++) {
    const t = (i / steps) ** 1.5
    if (ground.at(x + dx * t, z + dz * t) > y + dy * t) return false
  }
  return true
}
/** Whether the falling water stands in front of this spot. */
function curtained(camera: PictureCamera, { x, z }: Shore) {
  if (z > sheet.front) return false
  const at = inPicture(camera, x, .6, z), edges = [-1, 1].map(side => inPicture(camera, falls.x + side * sheet.half, .6, sheet.front)?.x ?? .5)
  return !!at && at.x > Math.min(...edges) && at.x < Math.max(...edges)
}
const visible = (ground: Ground, camera: PictureCamera, { x, z }: Shore) =>
  inside(inPicture(camera, x, .6, z), .06) && !curtained(camera, { x, z, side: 1 }) && clear(ground, camera, x, .7, z)

/** How much mist hangs between the camera and this spot, from none to one. */
function misted({ matrixWorld: { elements: m } }: PictureCamera, { x, z }: Shore) {
  const cx = m[12] ?? 0, cz = m[14] ?? 0, dx = cx - x, dz = cz - z
  const t = Math.min(1, Math.max(0, ((falls.x - x) * dx + (plunge.z - z) * dz) / (dx * dx + dz * dz || 1)))
  return Math.max(0, 1 - Math.hypot(x + t * dx - falls.x, z + t * dz - plunge.z) / plunge.reach)
}

/** Find rock at the water's edge that the camera can see, clear of the
 * mist but as close to the falls and the middle of the picture as there is. Keeps the last one while
 * it stays in view, so a moving camera doesn't hop along the bank. */
export function findShore(ground: Ground, camera: PictureCamera, last?: Shore): Shore | undefined {
  if (last && ground.at(last.x + last.side * .5, last.z) > .4 && ground.at(last.x - last.side * .2, last.z) < .5 && visible(ground, camera, last)) return last
  let best: Shore | undefined, least = Infinity
  for (let z = -2.6; z < 5; z += .3) for (const side of [1, -1] as const) {
    for (let reach = .8; reach < 9; reach += .12) {
      const x = falls.x + side * reach
      if (ground.at(x, z) < .3) continue
      // A bank keeps rising past the highest flood. A loose stone does not.
      const shore = { x, z, side }, rise = Math.min(highest, ground.at(x + side * .7, z))
      if (rise > .55 && visible(ground, camera, shore)) {
        const at = inPicture(camera, x, .6, z), cost = Math.hypot(x - falls.x, z - falls.z) + 5 * Math.abs((at?.x ?? 0) - .5) + 3 * (highest - rise) + 14 * misted(camera, shore)
        if (cost < least) { best = shore; least = cost }
      }
      break
    }
  }
  return best
}

/** Cut the camera's picture around a shore, with the water on one side and
 * rock on the other. Without a shore it is the middle of the picture. */
export function shoreCrop(camera: PictureCamera, shape: number, shore?: Shore): SceneCrop {
  const aspect = pictureAspect(camera)
  if (!shore) return fitCrop(aspect, shape)
  const { x, z, side } = shore, at = inPicture(camera, x + side * .45, .85, z), low = inPicture(camera, x, 0, z), high = inPicture(camera, x, 1, z)
  if (!at || !low || !high) return fitCrop(aspect, shape)
  const meter = Math.hypot((high.x - low.x) * aspect, high.y - low.y)
  return fitCrop(aspect, shape, at.x, at.y, Math.max(.24, tall * meter))
}

/** Heights of a level on the cut picture, from 0 at its top to 1. Without a
 * shore in view the grips keep an even scale of their own, and no line is
 * `seen`, because it would not be where the water goes. */
export function levelScale(cut: SceneCrop, camera?: PictureCamera, shore?: Shore) {
  const at = (level: number) => {
    const point = camera && shore && inPicture(camera, shore.x, level, shore.z)
    return point && .5 + (point.y - cut.y) / cut.height
  }
  const low = at(0), high = at(highest)
  if (low === undefined || high === undefined || low - high < least) return { zero: .78, rise: .4 / highest, seen: !camera }
  return { zero: low, rise: (low - high) / highest, seen: true }
}
