import { bendSpace, type Point } from '@waterfallsim/studio/scene/bent-space'
import { CameraRig } from '@waterfallsim/studio/scene/camera'
import { designerUniforms } from '@waterfallsim/studio/scene/designer'
import { inPicture } from '@waterfallsim/studio/scene/scene-crop'
import { authoredSettings, draftFrame, type Settings } from '@waterfallsim/studio/scene/settings'
import { waterMark } from '@waterfallsim/studio/scene/shot'
import { palmForms } from '@waterfallsim/studio/graphics/palm-kinds'
import type { Palm } from '@waterfallsim/studio/graphics/palm-sites'

export type Spot = readonly [x: number, z: number]
const unit = (x: number, z: number): Spot => {
  const length = Math.hypot(x, z) || 1
  return [x / length, z / length]
}

/** Only a grove that frames the picture follows the lens, and not one that breathes. */
export const palmLens = (s: Settings) => (s.palmPlace === 'Framing the falls' && !s.routes.fov ? s.fov : 50)
const wide = 16 / 9,
  upright = 9 / 19.5
/** What the automatic starting view follows and the ground doesn't tell. No LFO
 * or morph moves a palm, so all of it is taken from the scene itself. */
function follows(s: Settings) {
  const { path, riverWidth, riverLength, palms, fish, rays, jellies, fire, hemp, grass } = authoredSettings(s)
  return { path, riverWidth, riverLength, palms, fish, rays, jellies, fire, hemp, grass }
}
/** Two scenes on the same ground with the same key open with the same automatic view. */
export function viewKey(s: Settings) {
  if (s.frameRadius > 0) return ''
  const { path, riverWidth, riverLength, palms, fish, rays, jellies, fire, hemp, grass } = follows(s)
  // Only the view up the river asks how long and wide it is, and for a grove.
  const river = path === 'Upstream' && s.riverEnabled ? [riverWidth, riverLength, palms >= 8] : []
  return [path, ...river, fish + rays + jellies > 0, jellies > 0, fire, hemp >= 95 && grass < 30].join()
}
function framed(s: Settings) {
  const rig = new CameraRig()
  rig.frame(Object.assign(draftFrame(s), follows(s)))
  return rig
}
/** The picture a scene opens with, seen from above. */
export function openingView(s: Settings) {
  const rig = framed(s)
  const { target, radius, yaw, pitch } = rig
  const x = target.x + radius * Math.cos(pitch) * Math.sin(yaw),
    z = target.z + radius * Math.cos(pitch) * Math.cos(yaw)
  const [ax, az] = unit(target.x - x, target.z - z),
    across = Math.tan((palmLens(s) * Math.PI) / 360) * wide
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
      const dx = px - x,
        dz = pz - z,
        depth = dx * ax + dz * az,
        aside = Math.abs(dz * ax - dx * az) - (crown ? 1.5 : 0)
      return (
        Math.hypot(dx, dz) < 1.8 ||
        (depth > 0 && depth < (crown ? 0.9 : 0.6) * radius && aside < 0.38 * across * depth)
      )
    },
  }
}

/** A point of the trunk, from the foot at 0 to the crown at 1: gvAxis in palm-grove.wgsl. */
export function alongTrunk({ x, y, z, height, lean, bend }: Omit<Palm, 'kind' | 'phase'>, t: number): Point {
  const run = (t + bend * t * (1 - t)) * height
  return [x + lean[0] * run, y + t * height, z + lean[1] * run]
}

const steps = (count: number, from: number, to: number) =>
  Array.from({ length: count }, (_, i) => from + ((to - from) * i) / (count - 1))
const trunkSteps = steps(16, 0.1, 1)
/** Points all over the falling water, from the lip to the pool. */
function fallsPoints(s: Settings) {
  const [amount, , , , , , , , bend, bow, wave] = designerUniforms(s)
  return steps(21, -1, 1).flatMap(across => {
    const lip = waterMark(s, 'Lip', across),
      foot = waterMark(s, 'Impact', across)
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
/** What of a palm hides the view, as balls around places of the scene. Fronds let
 * light through toward their tips, so a crown counts as two thirds of its width. */
function outline(
  palm: Palm,
  { palmHeight: size, palmSkirt }: Pick<Settings, 'palmHeight' | 'palmSkirt'>,
  bend: (place: Point) => Point,
) {
  const { frond, girth, skirt, skirtLength } = palmForms[palm.kind],
    reach = 0.62 * frond * size,
    [x, y, z] = alongTrunk(palm, 1)
  const ball = (place: Point, radius: number) => ({ place: bend(place), radius }),
    top = y + 0.1 * reach,
    crown = ball([x, top, z], 0.85 * reach)
  // Bent space can pull a crown apart, so the balls around its middle grow with their distance.
  const around = steps(8, 0, 1.75 * Math.PI).map(turn => {
    const place = bend([x + 0.5 * reach * Math.cos(turn), top, z + 0.5 * reach * Math.sin(turn)])
    return { place, radius: Math.hypot(...place.map((value, axis) => value - crown.place[axis]!)) }
  })
  // A few old fronds let the falls through. More hang as a curtain that widens downward.
  const curtain = palmSkirt * skirt > 5 ? steps(12, 0, skirtLength * size) : []
  return {
    crown: crown.place,
    balls: [
      crown,
      ...around,
      ...trunkSteps.map(t => ball(alongTrunk(palm, t), 0.13 * girth)),
      ...curtain.map(down =>
        ball(alongTrunk(palm, Math.max(0.05, 1 - down / palm.height)), 0.2 + 0.3 * down),
      ),
    ],
  }
}
const nothing = { points: [] as readonly number[], amid: false }
/** The falls as a scene opens, in a wide picture and in an upright one. Each tells
 * which points of the water a palm hides, and whether its crown is amid them. */
export function fallsInView(s: Settings, water: Settings) {
  const rig = framed(s),
    { camera } = rig,
    lens = palmLens(s),
    zoom = 1 / Math.tan((lens * Math.PI) / 360)
  const bend = (place: Point) => bendSpace(water, place),
    falls = fallsPoints(water).map(bend)
  return [wide, upright].map(aspect => {
    rig.update(aspect, lens, 0)
    camera.updateMatrixWorld()
    const view = {
        matrixWorld: camera.matrixWorld.clone(),
        projectionMatrix: camera.projectionMatrix.clone(),
      },
      eye = camera.position.clone()
    /** Where a place is seen, in half heights of the picture, and how wide a radius there looks. */
    const seen = ([x, y, z]: Point, radius = 0) => {
      const at = inPicture(view, x, y, z),
        far = Math.hypot(x - eye.x, y - eye.y, z - eye.z)
      return at && { x: (2 * at.x - 1) * aspect, y: 1 - 2 * at.y, far, radius: (zoom * radius) / far }
    }
    const points = falls.flatMap(place => {
      const at = seen(place)
      return at && Math.abs(at.x) < aspect && Math.abs(at.y) < 1 ? at : []
    })
    const xs = points.map(({ x }) => x),
      ys = points.map(({ y }) => y)
    const left = Math.min(...xs),
      right = Math.max(...xs),
      low = Math.min(...ys),
      high = Math.max(...ys)
    return {
      points: points.length,
      hides(palm: Palm, shape: Pick<Settings, 'palmHeight' | 'palmSkirt'>) {
        const { crown, balls } = outline(palm, shape, bend)
        const near = balls.flatMap(({ place, radius }) => {
          const at = seen(place, radius),
            r = at?.radius ?? 0
          return at && at.x + r > left && at.x - r < right && at.y + r > low && at.y - r < high ? at : []
        })
        // Most palms are nowhere near the falls.
        if (!near.length) return nothing
        const middle = seen(crown),
          across = points.flatMap(({ x, y, far }) =>
            middle && far > middle.far && Math.abs(y - middle.y) < 0.1 ? x : [],
          )
        const from = Math.min(...across),
          to = Math.max(...across)
        return {
          points: points.flatMap((at, i) =>
            near.some(
              ball => ball.far < at.far && (at.x - ball.x) ** 2 + (at.y - ball.y) ** 2 < ball.radius ** 2,
            )
              ? i
              : [],
          ),
          amid: !!middle && Math.abs(middle.x - (from + to) / 2) < (to - from) / 4,
        }
      },
    }
  })
}
