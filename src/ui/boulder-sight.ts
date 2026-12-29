import { rockMesh } from '@waterfallsim/studio/scene/rock-shapes'
import type { Pose } from '@waterfallsim/studio/ui/boulder-painter'
import { eye } from '@waterfallsim/studio/ui/boulder-view'

/** Points of the drawing in meters, seen from the eye on the plane at depth 0:
 * `left` and `low` are the first, `step` is how far apart they are. */
interface Grid { left: number; low: number; step: number; wide: number; high: number }

/** Every corner of a boulder as the drawing shows it: across, up and depth.
 * The same sums as rockVS. */
function corners({ shape, at, by, yaw, cut, lean = 0 }: Pose & { lean?: number }) {
  const low = rockMesh(`low ${shape}`), a = low.vertices, b = rockMesh(`tall ${shape}`).vertices, out = new Float32Array(a.length / 8 * 3)
  const c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180), cl = Math.cos(lean), sl = Math.sin(lean)
  for (let i = 0, n = 0; i < a.length; i += 8) {
    const px = a[i]! + (b[i]! - a[i]!) * cut, py = a[i + 1]! + (b[i + 1]! - a[i + 1]!) * cut, pz = a[i + 2]! + (b[i + 2]! - a[i + 2]!) * cut
    const x = (c * px + s * pz) * by[0], y = (py + 1) * by[1], z = at[2] + (c * pz - s * px) * by[2], w = (eye.far - z) / eye.far
    out[n++] = (at[0] + cl * x - sl * y) / w
    out[n++] = eye.y + (at[1] - by[1] + sl * x + cl * y - eye.y) / w
    out[n++] = z
  }
  return { out, faces: low.indices }
}

/** Which boulder is seen at each point of a grid, by its number, or -1. What
 * is under the water doesn't count. */
export function survey(poses: readonly (Pose | null)[], { left, low, step, wide, high }: Grid) {
  const who = new Int8Array(wide * high).fill(-1), near = new Float32Array(wide * high).fill(-Infinity)
  for (const [n, pose] of poses.entries()) if (pose) {
    // Too far to the side to be on the grid at all.
    const w = (eye.far - pose.at[2]) / eye.far, beside = Math.abs(left + step * (wide - 1) / 2 - pose.at[0] / w)
    if (beside > step * wide / 2 + 1.8 * pose.by[0] / w) continue
    const { out, faces } = corners(pose)
    for (let f = 0; f < faces.length; f += 3) {
      const a = 3 * faces[f]!, b = 3 * faces[f + 1]!, c = 3 * faces[f + 2]!
      const ax = (out[a]! - left) / step, bx = (out[b]! - left) / step, cx = (out[c]! - left) / step
      const i0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), i1 = Math.min(wide - 1, Math.floor(Math.max(ax, bx, cx)))
      if (i0 > i1) continue
      const ay = (out[a + 1]! - low) / step, by = (out[b + 1]! - low) / step, cy = (out[c + 1]! - low) / step
      const j0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))), j1 = Math.min(high - 1, Math.floor(Math.max(ay, by, cy)))
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
      if (area <= 0) continue
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const u = ((bx - i) * (cy - j) - (cx - i) * (by - j)) / area, v = ((cx - i) * (ay - j) - (ax - i) * (cy - j)) / area
        if (u < 0 || v < 0 || u + v > 1) continue
        const z = u * out[a + 2]! + v * out[b + 2]! + (1 - u - v) * out[c + 2]!, cell = j * wide + i
        if (z <= near[cell]! || eye.y + (low + j * step - eye.y) * (eye.far - z) / eye.far < 0) continue
        near[cell] = z
        who[cell] = n
      }
    }
  }
  return who
}

const step = .11, all: Grid = { left: -3.6, low: -.4, step, wide: 66, high: 44 }
export interface Sight {
  /** The middle of what can be seen of it, in meters on the plane at depth 0. */
  x: number; y: number
  /** How much of it can be seen, in square meters. */
  area: number
}
/** What can be seen of each boulder of a pile. One that is wholly hidden is
 * where its top would be. */
export function sights(poses: readonly (Pose | null)[]): (Sight | null)[] {
  const who = survey(poses, all), at = (cell: number) => ({ x: all.left + step * (cell % all.wide), y: all.low + step * Math.floor(cell / all.wide) })
  const cells = poses.map((): number[] => [])
  for (const [cell, n] of who.entries()) if (n >= 0) cells[n]!.push(cell)
  return poses.map((pose, n) => {
    if (!pose) return null
    const own = cells[n]!.map(at), w = (eye.far - pose.at[2]) / eye.far, area = own.length * step * step
    if (!own.length) return { x: pose.at[0] / w, y: eye.y + (pose.at[1] + pose.by[1] * .8 - eye.y) / w, area }
    const x = own.reduce((sum, c) => sum + c.x, 0) / own.length, y = own.reduce((sum, c) => sum + c.y, 0) / own.length
    // Its middle may be behind another one. Then the nearest part of it that shows.
    const far = (c: { x: number; y: number }) => Math.hypot(c.x - x, c.y - y), least = own.reduce((a, b) => far(b) < far(a) ? b : a)
    return { ...far(least) < .71 * step ? { x, y } : least, area }
  })
}
