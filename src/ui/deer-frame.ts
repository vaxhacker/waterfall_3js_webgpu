import { PerspectiveCamera, Vector3 } from 'three'
import { wholeRack } from '../gpu/deer-antler-limbs'
import { antlerPoints } from '../gpu/deer-antlers'
import type { DeerFinder } from '../gpu/deer-monitor'
import { rigOf, type Animal } from '../gpu/deer-rig'
import { seedOf, type Deer } from '../gpu/deer-sites'
import { aloft } from '../gpu/window-stage'

export const antlerSides = [1, -1] as const
/** Radians that the nose of a standing deer hangs below level. */
const nod = .42

/** What a picture of a head has to hold, in meters above the hooves, and how
 * far the head is in front of them. */
export interface HeadFrame { low: number, high: number, wide: number, z: number }
/** From the neck to the tips of a full head of antlers, and as wide as they
 * are. Those of `rack` get more room if they need it. */
export function headFrame(animal: Animal, seed: number, rack = wholeRack): HeadFrame {
  const { at: { head: [, y, z] }, skull } = rigOf(animal)
  const tips = animal.role === 'male' ? [wholeRack, rack].flatMap((one) => antlerSides.flatMap((side) => antlerPoints(animal, one, seed, side).all)).map(([tx, ty, tz]) =>
    ({ x: Math.abs(tx), y: (ty - y) * Math.cos(nod) - (tz - z) * Math.sin(nod) })) : []
  return {
    low: y - .84 * skull, high: y + Math.max(.86 * skull, ...tips.map((tip) => 1.1 * tip.y)),
    wide: Math.max(1.7 * skull, ...tips.map((tip) => 2 * tip.x + .28)), z: z + .3 * skull,
  }
}
/** Looks a deer in the face from a little above, and goes along when it lowers
 * or lifts its neck. A little of the way down still shows. */
export class FaceCamera {
  private readonly camera = new PerspectiveCamera(15)
  private readonly rest = new Vector3()
  /** Meters that the picture shows from top to bottom, and how far the head is below its place at rest. */
  private tall = 1
  private sunk = 0
  constructor(private readonly animal: Animal, seed: number, public frame = headFrame(animal, seed)) {}

  /** `shape` is width over height. */
  readonly aim = (shape: number) => {
    const { camera, sunk, frame: { low, high, wide, z } } = this, middle = aloft + (low + high) / 2 - (sunk > 0 ? .85 : 1) * sunk
    this.tall = Math.max(high - low, wide / shape)
    const back = this.tall / 2 / Math.tan(camera.fov * Math.PI / 360)
    camera.aspect = shape
    camera.near = back / 4
    camera.far = back * 4
    camera.position.set(0, middle + .06 * back, z + back)
    camera.lookAt(0, middle, z)
    return camera
  }
  /** Learns from the last picture where the head is. */
  follow(find: DeerFinder) {
    const place = rigOf(this.animal).at.head, [x, y, z] = place
    const sunk = (find(0, 'head', place).y - .5 + .5 * this.rest.set(x, aloft + y, z).project(this.camera).y) * this.tall
    // Under a few millimetres it holds still, so that a resting deer is drawn once.
    if (Math.abs(sunk - this.sunk) > .004) this.sunk = sunk
  }
}
/** One deer that stands on nothing and looks at the camera. */
export const exampleDeer = (animal: Animal, slot: number): Deer =>
  ({ slot, animal, stance: 'Standing', seed: seedOf(slot), size: 1, x: 0, y: 0, z: 0, heading: 0, ground: () => 0, route: [], posing: true })
