import { PerspectiveCamera } from 'three'
import { wholeRack } from '../gpu/deer-antler-limbs'
import { antlerPoints } from '../gpu/deer-antlers'
import type { DeerShot } from '../gpu/deer-monitor'
import { rigOf, type Animal, type Point3 } from '../gpu/deer-rig'
import { seedOf, type Deer } from '../gpu/deer-sites'
import { aloft } from '../gpu/window-stage'

export const antlerSides = [1, -1] as const
/** Radians that the nose of a standing deer hangs below level. */
const nod = .42

/** What a picture of a head has to hold, in meters above the hooves, and how
 * far the head is in front of them. */
export interface HeadFrame { low: number, high: number, wide: number, z: number, points: Point3[] }
/** From the neck to the tips of a full head of antlers, and as wide as they
 * are. Those of `rack` get more room if they need it. */
export function headFrame(animal: Animal, seed: number, rack = wholeRack): HeadFrame {
  const { at: { head: [, y, z] }, skull } = rigOf(animal)
  const pair = (one: typeof rack) => animal.role === 'male' ? antlerSides.flatMap((side) => antlerPoints(animal, one, seed, side).all) : []
  const points = pair(rack), tips = (rack === wholeRack ? points : points.concat(pair(wholeRack))).map(([tx, ty, tz]) =>
    ({ x: Math.abs(tx), y: (ty - y) * Math.cos(nod) - (tz - z) * Math.sin(nod) }))
  return {
    low: y - .84 * skull, high: y + Math.max(.86 * skull, ...tips.map((tip) => 1.1 * tip.y)),
    wide: Math.max(1.7 * skull, ...tips.map((tip) => 2 * tip.x + .28)), z: z + .3 * skull, points,
  }
}
/** Looks a deer in the face from a little above, and goes along when it lowers
 * or lifts its neck. A little of the way down still shows. */
export class FaceCamera {
  private readonly camera = new PerspectiveCamera(15)
  constructor(private readonly animal: Animal, seed: number, public frame = headFrame(animal, seed)) {}

  /** Keep the usual framing as the head turns until a point approaches an edge.
   * Follow it in the same picture, even when the monitor runs at a low rate. */
  readonly aim: DeerShot['camera'] = (shape, where) => {
    const { camera, frame: { low, high, wide, z, points } } = this
    const { at: { head }, skull } = rigOf(this.animal), neck = where(0, 'head', head)
    const sunk = aloft + head[1] - neck.y, middle = aloft + (low + high) / 2 - (sunk > 0 ? .85 : 1) * sunk
    const slope = .06, tangent = Math.tan(camera.fov * Math.PI / 360)
    let left = neck.x - .6 * skull, right = neck.x + .6 * skull
    let bottom = neck.y - .8 * skull, top = neck.y + .55 * skull
    for (const point of points) {
      const p = where(0, 'head', point), near = p.z - z, y = p.y - slope * near
      // Beams pointing toward us need extra room in a perspective camera.
      const room = .055 + tangent * Math.max(0, near)
      left = Math.min(left, p.x - room * shape)
      right = Math.max(right, p.x + room * shape)
      bottom = Math.min(bottom, y - room)
      top = Math.max(top, y + room)
    }
    const half = .5 * Math.max(high - low, wide / shape, top - bottom, (right - left) / shape)
    const x = Math.min(left + half * shape, Math.max(0, right - half * shape))
    const y = Math.min(bottom + half, Math.max(middle, top - half)), back = half / tangent
    camera.aspect = shape
    camera.near = back / 4
    camera.far = back * 4
    camera.position.set(x, y + slope * back, z + back)
    camera.lookAt(x, y, z)
    return camera
  }
}
/** One deer that stands on nothing and looks at the camera. */
export const exampleDeer = (animal: Animal, slot: number): Deer =>
  ({ slot, animal, stance: 'Standing', seed: seedOf(slot), size: 1, x: 0, y: 0, z: 0, heading: 0, ground: () => 0, route: [], posing: true })
