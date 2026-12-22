import type { Axis } from './orrery'
import type { PictureCamera, SceneCrop } from './scene-crop'

const quarter = Math.PI / 2
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const at = (m: ArrayLike<number>, i: number) => m[i] ?? 0

export interface Point2 { x: number, y: number }
interface Box { left: number, top: number, width: number, height: number }

/** Beyond the picture, near directions keep more room than far ones. */
const bend = .62
const fold = (share: number) => clamp(share, 0, 1) ** bend
const unfold = (share: number) => clamp(share, 0, 1) ** (1 / bend)

/** The whole sky in one window. Inside the picture this is exactly the
 * camera's projection, so a mark lands on the body the scene draws. The
 * rest of the sky folds into the margins: left and right as far as straight
 * behind the camera, up and down as far as its poles. */
export function skyWindow({ matrixWorld, projectionMatrix }: PictureCamera, pane: Box, picture: Box, crop: SceneCrop) {
  const m = matrixWorld.elements, p = projectionMatrix.elements
  const slope = (ndc: number, axis: 0 | 1) => (ndc + at(p, 8 + axis)) / at(p, axis * 5)
  const left = slope(2 * (crop.x - crop.width / 2) - 1, 0), right = slope(2 * (crop.x + crop.width / 2) - 1, 0)
  const top = slope(1 - 2 * (crop.y - crop.height / 2), 1), bottom = slope(1 - 2 * (crop.y + crop.height / 2), 1)
  const west = Math.atan(left), east = Math.atan(right)
  const room = {
    left: picture.left - pane.left, right: pane.left + pane.width - picture.left - picture.width,
    top: picture.top - pane.top, bottom: pane.top + pane.height - picture.top - picture.height,
  }
  const edges = (turn: number) => {
    const c = Math.cos(clamp(turn, west, east))
    return { c, high: Math.atan(top * c), low: Math.atan(bottom * c) }
  }
  return {
    /** Radians of sky across the picture. */
    across: east - west,
    project(axis: Axis): Point2 & { inside: boolean } {
      const along = (i: number) => axis[0] * at(m, i) + axis[1] * at(m, i + 1) + axis[2] * at(m, i + 2)
      const turn = Math.atan2(along(0), -along(8)), rise = Math.asin(clamp(along(4), -1, 1))
      const { c, high, low } = edges(turn)
      const x = turn < west ? picture.left - room.left * fold((west - turn) / (west + Math.PI))
        : turn > east ? picture.left + picture.width + room.right * fold((turn - east) / (Math.PI - east))
        : picture.left + (Math.tan(turn) - left) / (right - left) * picture.width
      const y = rise > high ? picture.top - room.top * fold((rise - high) / (quarter - high))
        : rise < low ? picture.top + picture.height + room.bottom * fold((low - rise) / (low + quarter))
        : picture.top + (top - Math.tan(rise) / c) / (top - bottom) * picture.height
      return { x, y, inside: turn >= west && turn <= east && rise >= low && rise <= high }
    },
    direction({ x, y }: Point2): Axis {
      const dx = x - picture.left, dy = y - picture.top
      const turn = dx < 0 ? west - (west + Math.PI) * unfold(-dx / room.left)
        : dx > picture.width ? east + (Math.PI - east) * unfold((dx - picture.width) / room.right)
        : Math.atan(left + (right - left) * dx / picture.width)
      const { c, high, low } = edges(turn)
      const rise = dy < 0 ? high + (quarter - high) * unfold(-dy / room.top)
        : dy > picture.height ? low - (low + quarter) * unfold((dy - picture.height) / room.bottom)
        : Math.atan((top - (top - bottom) * dy / picture.height) * c)
      const u = Math.sin(turn) * Math.cos(rise), v = Math.sin(rise), w = -Math.cos(turn) * Math.cos(rise)
      const world = (k: number) => u * at(m, k) + v * at(m, 4 + k) + w * at(m, 8 + k)
      return [world(0), world(1), world(2)]
    },
  }
}
export type SkyWindow = ReturnType<typeof skyWindow>
