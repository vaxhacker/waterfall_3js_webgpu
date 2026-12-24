import { bendSpace, type Point } from '../sim/bent-space'
import { CameraRig } from '../sim/camera'
import { designerUniforms } from '../sim/designer'
import { inPicture } from '../sim/scene-crop'
import type { Settings } from '../sim/settings'
import { waterMark } from '../sim/shot'
import { palmForms } from './palm-kinds'
import type { Palm } from './palm-sites'

export type Spot = readonly [x: number, z: number]
const unit = (x: number, z: number): Spot => {
  const length = Math.hypot(x, z) || 1
  return [x / length, z / length]
}

/** Only a grove that frames the picture follows the lens, and not one that breathes. */
export const palmLens = (s: Settings) => s.palmPlace === 'Framing the falls' && !s.routes.fov ? s.fov : 50
const wide = 16 / 9, upright = 9 / 19.5
/** The picture a scene opens with, seen from above. */
export function openingView(s: Settings) {
  const rig = new CameraRig()
  rig.frame(s)
  const { target, radius, yaw, pitch } = rig
  const x = target.x + radius * Math.cos(pitch) * Math.sin(yaw), z = target.z + radius * Math.cos(pitch) * Math.cos(yaw)
  const [ax, az] = unit(target.x - x, target.z - z), across = Math.tan((palmLens(s) * Math.PI) / 360) * wide
  return {
    /** The place this far into the picture and this far to its right, where 1 is the edge. */
    at: (depth: number, right: number): Spot => {
      const aside = right * depth * radius * across
      return [x + ax * depth * radius - az * aside, z + az * depth * radius + ax * aside]
    },
    right: [-az, ax] as Spot,
    /** Whether a trunk here would stand right before the camera or hide the falls.
     * A crown is wide and high, so it hides them from farther aside and farther back. */
    blocked(px: number, pz: number, crown = false) {
      const dx = px - x, dz = pz - z, depth = dx * ax + dz * az, aside = Math.abs(dz * ax - dx * az) - (crown ? 1.5 : 0)
      return Math.hypot(dx, dz) < 1.8 || (depth > 0 && depth < (crown ? .9 : .6) * radius && aside < .38 * across * depth)
    },
  }
}

/** A point of the trunk, from the foot at 0 to the crown at 1: gvAxis in palm-grove.wgsl. */
export function alongTrunk({ x, y, z, height, lean, bend }: Omit<Palm, 'kind' | 'phase'>, t: number): Point {
  const run = (t + bend * t * (1 - t)) * height
  return [x + lean[0] * run, y + t * height, z + lean[1] * run]
}

const steps = (count: number, from: number, to: number) => Array.from({ length: count }, (_, i) => from + (to - from) * i / (count - 1))
const trunkSteps = steps(16, .1, 1)
/** Points all over the falling water, from the lip to the pool. */
function fallsPoints(s: Settings) {
  const [amount, , , , , , , , bend, bow, wave] = designerUniforms(s)
  return steps(21, -1, 1).flatMap((across) => {
    const lip = waterMark(s, 'Lip', across), foot = waterMark(s, 'Impact', across)
    return steps(11, 0, 1).map((down): Point => {
      const middle = 4 * down * (1 - down)
      return [
        lip.x + (foot.x - lip.x) * down + amount * (bend * middle + wave * Math.sin(2 * Math.PI * down)),
        lip.y + (foot.y - lip.y) * down,
        lip.z + (foot.z - lip.z) * Math.sqrt(down) + amount * bow * middle,
      ]
    })
  })
}
/** The falls as a scene opens, in a wide picture and in an upright one, each
 * with a function that tells which points of the water a palm hides. Fronds let
 * light through toward their tips, so a crown counts as two thirds of its width. */
export function fallsInView(s: Settings, water: Settings) {
  const rig = new CameraRig(), { camera } = rig, falls = fallsPoints(water), lens = palmLens(s), zoom = 1 / Math.tan((lens * Math.PI) / 360)
  rig.frame(s)
  return [wide, upright].map((aspect) => {
    rig.update(aspect, lens, 0)
    camera.updateMatrixWorld()
    const view = { matrixWorld: camera.matrixWorld.clone(), projectionMatrix: camera.projectionMatrix.clone() }, eye = camera.position.clone()
    /** Where a place is seen, in half heights of the picture, and how wide a radius there looks. */
    const seen = (place: Point, radius = 0) => {
      const [x, y, z] = bendSpace(water, place), at = inPicture(view, x, y, z), far = Math.hypot(x - eye.x, y - eye.y, z - eye.z)
      return at && { x: (2 * at.x - 1) * aspect, y: 1 - 2 * at.y, far, radius: zoom * radius / far }
    }
    const points = falls.flatMap((place) => {
      const at = seen(place)
      return at && Math.abs(at.x) < aspect && Math.abs(at.y) < 1 ? at : []
    })
    const xs = points.map(({ x }) => x), ys = points.map(({ y }) => y)
    const left = Math.min(...xs), right = Math.max(...xs), low = Math.min(...ys), high = Math.max(...ys)
    return {
      points: points.length,
      hides(palm: Palm, { palmHeight: size, palmSkirt }: Pick<Settings, 'palmHeight' | 'palmSkirt'>) {
        const { frond, girth, skirt, skirtLength } = palmForms[palm.kind], reach = .62 * frond * size, [x, y, z] = alongTrunk(palm, 1)
        // A few old fronds let the falls through. More hang as a curtain that widens downward.
        const curtain = palmSkirt * skirt > 5 ? steps(12, 0, skirtLength * size) : []
        const parts = [{ place: [x, y + .1 * reach, z] as const, radius: reach, flat: .75 },
          ...trunkSteps.map((t) => ({ place: alongTrunk(palm, t), radius: .13 * girth, flat: 1 })),
          ...curtain.map((down) => ({ place: alongTrunk(palm, Math.max(.05, 1 - down / palm.height)), radius: .2 + .3 * down, flat: 1 }))]
        // Most palms are nowhere near the falls.
        const near = parts.flatMap(({ place, radius, flat }) => {
          const at = seen(place, radius), r = at?.radius ?? 0
          return at && at.x + r > left && at.x - r < right && at.y + r > low && at.y - r < high ? { ...at, flat } : []
        })
        return near.length ? points.flatMap((at, i) => near.some((part) => part.far < at.far &&
          (at.x - part.x) ** 2 + ((at.y - part.y) / part.flat) ** 2 < part.radius ** 2) ? i : []) : []
      },
    }
  })
}
