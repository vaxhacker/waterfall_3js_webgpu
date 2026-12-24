import type { PerspectiveCamera } from 'three'
import { antlerTip } from '../gpu/deer-antlers'
import { rigOf, type Animal } from '../gpu/deer-rig'
import { seedOf, type Deer } from '../gpu/deer-sites'
import { aloft } from '../gpu/window-stage'

export const antlerSides = [1, -1] as const
/** Radians that the nose of a standing deer hangs below level. */
const nod = .42

/** What a picture of a head has to hold, in meters above the hooves, and how
 * far the head is in front of them. */
export interface HeadFrame { low: number, high: number, wide: number, z: number }
/** From the chest to the tips of a full head of antlers, and as wide as they are. */
export function headFrame(animal: Animal, seed: number): HeadFrame {
  const { at: { head: [, y, z] }, skull } = rigOf(animal)
  const tips = animal.role === 'male' ? antlerSides.map((side) => {
    const [tx, ty, tz] = antlerTip(animal, 1, seed, side)
    return { x: Math.abs(tx), y: (ty - y) * Math.cos(nod) - (tz - z) * Math.sin(nod) }
  }) : []
  return {
    low: y - 1.28 * skull, high: y + Math.max(.86 * skull, ...tips.map((tip) => 1.07 * tip.y)),
    wide: Math.max(1.7 * skull, ...tips.map((tip) => 2 * tip.x + .28)), z: z + .3 * skull,
  }
}
/** Looks a deer in the face from a little above. `shape` is width over height. */
export function faceDeer(camera: PerspectiveCamera, { low, high, wide, z }: HeadFrame, shape: number) {
  const middle = aloft + (low + high) / 2, tall = Math.max(high - low, wide / shape), back = tall / 2 / Math.tan(camera.fov * Math.PI / 360)
  camera.aspect = shape
  camera.near = back / 4
  camera.far = back * 4
  camera.position.set(0, middle + .06 * back, z + back)
  camera.lookAt(0, middle, z)
  return camera
}
/** One deer that stands on nothing and looks at the camera. */
export const exampleDeer = (animal: Animal, slot: number): Deer =>
  ({ slot, animal, stance: 'Standing', seed: seedOf(slot), size: 1, x: 0, y: 0, z: 0, heading: 0, ground: () => 0, route: [] })
