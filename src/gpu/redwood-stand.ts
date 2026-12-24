import { falls } from '../sim/scene-crop'
import type { Land, Redwood } from './redwoods/sites'

type Point = readonly [x: number, y: number, z: number]
/** Where someone stands to look at the foot of a redwood. */
export interface RedwoodStand {
  /** Bearing from the tree, one of `ways`. */
  way: number
  eye: Point
  /** A point in the middle of the picture. */
  target: Point
  /** Upright angle of view, in degrees. */
  fov: number
  /** Metres of the trunk between its foot and the upper edge. */
  metres: number
}
/** Metres from the eye to the tree, near enough to feel its size. The same for
 * every tree, so that more girth fills more of the picture. */
const steps = [15.5, 13, 10.5] as const
const ways = 48
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

/** Everything that stands or lies in the way, as round posts. */
const posts = (wood: readonly Redwood[]) => wood.flatMap(({ wood: kind, x, y, z, axis, radius, length }) => {
  const along = kind === 'log' ? Math.ceil(length / 3) : 0
  return Array.from({ length: along + 1 }, (_, i) => {
    const far = along && length * i / along
    return { x: x + axis[0] * far, y: y + axis[1] * far, z: z + axis[2] * far, radius }
  })
})

/** Find a place from which a picture of this shape, width over height, shows
 * the foot of the first tree with the falls beside it. `kept` is the bearing
 * of the last picture, which stays unless another is clearly better. */
export function standBefore([tree, ...others]: readonly Redwood[], land: Land, shape: number, kept?: number): RedwoodStand | undefined {
  if (!tree) return
  // A tall picture looks up the trunk. A wide one shows the foot and the pool.
  const rise = clamp(.66 / shape, .34, .95), wide = rise * shape, inTheWay = posts(others)
  let best: RedwoodStand | undefined, most = -Infinity
  for (let way = 0; way < ways; way++) for (const [step, far] of steps.entries()) {
    const turn = 2 * Math.PI * way / ways, x = tree.x + far * Math.cos(turn), z = tree.z + far * Math.sin(turn)
    const ground = Math.max(0, land(x, z)), y = Math.max(ground + 1.7, tree.y + .5)
    // The way to the tree, and what lies to the right of that.
    const ax = -Math.cos(turn), az = -Math.sin(turn), rx = -az, rz = ax
    let score = -.35 * step - .22 * Math.max(0, ground - tree.y) + (way === kept ? .8 : 0)
    // Land between the eye and the foot.
    let hidden = 0
    for (let part = .06; part < .8; part += .06) {
      const line = y + (tree.y + 1.2 - y) * part
      hidden = Math.max(hidden, land(x + ax * far * part, z + az * far * part) - line)
    }
    score -= 2.2 * clamp(hidden, 0, 2)
    for (const one of inTheWay) {
      if (one.y > y + 6) continue
      const dx = one.x - x, dz = one.z - z, ahead = dx * ax + dz * az, beside = Math.abs(dx * rx + dz * rz), room = one.radius * 1.4
      if (Math.hypot(dx, dz) < room + 1.2) score -= 20
      else if (ahead > 0 && ahead < far && beside < room + wide * ahead) score -= 5 * clamp(1 - (beside - room) / (wide * ahead), .2, 1) * clamp(one.radius, .3, 1)
    }
    // The falls stand beside the trunk, seen from the front.
    const fx = falls.x - x, fz = falls.z - z, ahead = fx * ax + fz * az, side = fx * rx + fz * rz
    const apart = ahead > 2 ? Math.abs(side) / ahead / wide : 9
    score += 3.4 * clamp(1.5 - Math.abs(apart - .95), 0, 1) * clamp((z - falls.z) / 6, 0, 1)
    if (score <= most) continue
    most = score
    // Turn toward the falls, so that the trunk makes room for them, and up
    // until the ground is a narrow strip below.
    const turned = Math.atan(clamp(apart - .35, 0, .5) * wide) * (Math.sign(side) || 1), cos = Math.cos(turned), sin = Math.sin(turned)
    const pitch = Math.atan(rise * (shape < 1 ? .72 : .5)) - Math.atan2(y - tree.y, far), top = pitch + Math.atan(rise)
    best = {
      way, eye: [x, y, z], target: [x + ax * cos + rx * sin, y + Math.tan(pitch), z + az * cos + rz * sin],
      fov: 2 * Math.atan(rise) * 180 / Math.PI, metres: top < 1.5 ? y - tree.y + far * Math.tan(top) : tree.length,
    }
  }
  return best
}
