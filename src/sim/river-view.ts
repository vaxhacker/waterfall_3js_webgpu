import { riverPoint } from '@waterfallsim/studio/scene/channel'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'

const deg = Math.PI / 180, pitch = 46
/** What the camera sees through, and where its middle falls. */
export interface Film { readonly aspect: number; readonly fov: number; readonly offset: number }
const wall: Film = { aspect: 1.6, fov: 42, offset: 0 }
const clear = { side: .92, top: .76, bottom: -.88 }

/** The camera steepens by this many degrees as it backs away. See CameraRig. */
const lift = (s: Settings, radius: number) => {
  const wide = Math.min(1, Math.max(0, (radius - 14.5) / 17))
  return wide * wide * (3 - 2 * wide) * s.zoomRise
}
const limit = (key: 'frameX' | 'frameY' | 'frameZ' | 'frameRadius', value: number) =>
  Math.min(controls[key][2], Math.max(controls[key][1], value))

/** The nearest camera at one bearing that has the whole river in the clear part. */
function frameRiver(s: Settings, film: Film, left: number, right: number, yaw: number) {
  const turn = yaw * deg, tilt = pitch * deg, tall = 1 / Math.tan(film.fov * deg / 2), wide = tall / film.aspect
  const back = [Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)] as const
  const side = [Math.cos(turn), 0, -Math.sin(turn)] as const
  const up = [-Math.sin(turn) * Math.sin(tilt), Math.cos(tilt), -Math.cos(turn) * Math.sin(tilt)] as const
  const points = Array.from({ length: 13 }, (_, i) => i / 12 * s.riverLength).flatMap(d => {
    return [-.5, .5].map(across => riverPoint(s, d, across).toArray())
  })
  // Enough of the falls to see where the river goes.
  const lip = points[0]![1]
  points.push([points[0]![0], lip * .35, points[0]![2] + 1], [points[1]![0], lip * .35, points[1]![2] + 1])
  const dot = (a: readonly [number, number, number], b: readonly [number, number, number]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const seen = points.map(point => [dot(point, side), dot(point, up), dot(point, back)] as const)
  const deep = seen.reduce((sum, point) => sum + point[2], 0) / seen.length
  /** Where the river falls in the picture, seen toward a target from one distance. */
  const bounds = (across: number, over: number, middle: number, radius: number) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
    for (const [a, b, c] of seen) {
      const depth = Math.max(.5, radius - (c - middle)), x = (a - across) * wide / depth - film.offset, y = (b - over) * tall / depth
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
    }
    return { x0, x1, y0, y1 }
  }
  /** The river centered from one distance, as far as the target can go. */
  const aim = (distance: number) => {
    let across = 0, over = 0
    for (let i = 0; i < 24; i++) {
      const { x0, x1, y0, y1 } = bounds(across, over, deep, distance)
      across += ((x0 + x1) - (left + right)) / 2 * distance / wide
      over += ((y0 + y1) - (clear.bottom + clear.top)) / 2 * distance / tall
    }
    const goal = [0, 1, 2].map(i => side[i]! * across + up[i]! * over + back[i]! * deep)
    // Slide a target past its limit toward the eye, which stays put.
    const slide = Math.min(distance - 6, Math.max(0, (controls.frameZ[1] - goal[2]!) / back[2]))
    const radius = limit('frameRadius', distance - slide)
    const target = [limit('frameX', goal[0]! + back[0] * slide), limit('frameY', goal[1]! + back[1] * slide), limit('frameZ', goal[2]! + back[2] * slide)] as const
    const { x0, x1, y0, y1 } = bounds(dot(target, side), dot(target, up), dot(target, back), radius)
    return { target, radius, inside: x0 >= left - .02 && x1 <= right + .02 && y0 >= clear.bottom - .02 && y1 <= clear.top + .02 }
  }
  for (let distance = 8; distance <= 60; distance += .5) {
    const { target: [frameX, frameY, frameZ], radius, inside } = aim(distance)
    if (inside) return { frameRadius: radius, frameYaw: yaw, framePitch: pitch - lift(s, radius), frameX, frameY, frameZ }
  }
  return undefined
}

/** A camera on the whole river, from its source to the falls, seen from the side
 * that Upstream River draws. `left` and `right` are the edges of the clear part
 * of the picture, from -1 to 1, so that no open window covers the river. A long
 * river may need a straighter look, or some of the room behind the windows. */
export function riverView(s: Settings, film: Film = wall, left = -clear.side, right = clear.side) {
  const looks = [0, .5, 1].flatMap(behind => [-35, -25, -15, 0, 15, 30, 45]
    .map(yaw => [left + (-clear.side - left) * behind, right + (clear.side - right) * behind, yaw] as const))
  let view: ReturnType<typeof frameRiver>
  for (const look of looks) {
    view = frameRiver(s, film, ...look)
    if (view) break
  }
  // A long lens cannot take in the whole river. Center what it can.
  view ??= frameRiver(s, { ...film, fov: wall.fov }, -clear.side, clear.side, -15)
  return {
    path: 'Manual', roll: 0, inverted: false,
    ...view ?? { frameRadius: 34, frameYaw: -15, framePitch: 20, frameX: -.72, frameY: 6, frameZ: -10 },
  } satisfies Partial<Settings>
}
