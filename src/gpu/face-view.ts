/**
 * Where the camera of the OPEN WIDE window stands, and where the parts of the
 * face are that a hand can take. The picture and its handles both read this.
 */
import { PerspectiveCamera, Vector3, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Point } from '@waterfallsim/studio/graphics/architecture'
import { faceAlone } from '@waterfallsim/studio/graphics/face-mesh'
import { orbit } from '@waterfallsim/studio/graphics/mask'
import { fangUniforms } from '@waterfallsim/studio/graphics/mask-bones'
import { carving } from '@waterfallsim/studio/graphics/mask-loft'

/** The water in the bowl, and the lower edge of the picture. */
export const bowl = { water: -3.95, x: 0, z: 1.75, radius: 2.05 } as const
const foot = -5
/** Radians. The face can turn this far to either side. */
export const farthestTurn = 0.95
const angle = 17

export interface FaceLook {
  /** Radians to the right. */
  readonly turn: number
  /** The height that has to fit into the picture. */
  readonly top: number
}

/** The top of the skull or of its headdress, with room for the lamp over it. */
export function faceTop(s: Settings) {
  const crown = s.maskRegalia > 0 ? 4.72 + 0.76 * s.maskRegalia : 4.77
  const stretched = crown + (crown - 2.67) * (s.maskCrane - 1) * 0.68
  return Math.max(5.3, (0.74 + 0.26 * s.maskCrane) * stretched + 1.2)
}

const camera = new PerspectiveCamera(angle)
camera.coordinateSystem = WebGPUCoordinateSystem

/** The camera for a look, ready to use until the next call. */
export function faceCamera({ turn, top }: FaceLook, aspect: number) {
  const tall = Math.max(top - foot, 6.4 / aspect)
  const away = tall / 2 / Math.tan((angle * Math.PI) / 360)
  const middle = foot + tall / 2
  camera.aspect = aspect
  camera.near = away - 9
  camera.far = away + 9
  // Level with the teeth: that looks down into the bowl and up under the brow.
  camera.position.set(-Math.sin(turn) * away, 0.8, Math.cos(turn) * away)
  camera.lookAt(0, middle, 0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return camera
}

export type FacePart = 'crown' | 'cheek' | 'socket' | 'gaze' | 'tooth' | 'jaw'
/** The place of each part that can be taken by hand. */
export function faceParts(s: Settings): Record<FacePart, Point> {
  const own = faceAlone(s),
    point = carving(own),
    at = (x: number, y: number, z: number) => point(x, y, z).p
  const right = orbit(s, 1),
    left = orbit(s, -1),
    size = 0.93 * left.rx * Math.min(1, 1.68 * s.maskPop)
  const tips = fangUniforms(Object.create(own, { maskDrips: { value: 1 } }) as Settings, { at: () => 1 })
  // Short rows have fewer places for beads. An unused one is all zeros.
  const canine = [12, 4, 0].find(i => tips[i + 3]) ?? 12
  return {
    crown: at(0, 4.6, 0.1),
    cheek: at(-(2.17 + 0.16 * (s.maskCheeks - 0.45)), 1.3, 0.4),
    socket: at(right.x + right.rx * 0.8, right.y + right.ry * 0.72, 1.1),
    gaze: at(
      -left.x - 0.364 * s.maskLook * size,
      left.y - 0.18 * size,
      0.46 + 0.568 * s.maskPop + 0.9 * size,
    ),
    // The outer canine on the right, or the smooth edge where there are no teeth.
    tooth: Math.round(s.maskFangs)
      ? [tips[canine]!, tips[canine + 1]!, tips[canine + 2]!]
      : at(0.62, 0.18, 1.1),
    jaw: at(1.52, 0.1 - 1.86 * s.maskJaw, 0.62),
  }
}

const spot = new Vector3()
/** A place in the picture, from 0 to 1 across and down. */
export function facePlace(place: Point, look: FaceLook, aspect: number) {
  spot.set(...place).project(faceCamera(look, aspect))
  return { x: spot.x / 2 + 0.5, y: 0.5 - spot.y / 2 }
}
