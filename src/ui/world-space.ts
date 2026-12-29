import { PerspectiveCamera, Vector3 } from 'three'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { type ModelId, shownAmount, type WorldKey } from '@waterfallsim/studio/ui/wrlds-settings'

const { cos, sin, PI, max, min, abs, round } = Math
const radians = PI / 180
const at = (x: number, y: number, z: number) => new Vector3(x, y, z)
/** The turn that archiveVS gives a pair of coordinates. */
export const turned = (x: number, y: number, a: number) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)] as const

const hub = at(0, 3.58, 1.1), tilt = -.13, rim = 3.17
/** The far end of the jetty before it is lengthened. */
const jettyEnd = 3.56

/** From a model's own space to the scene. */
function place(p: Vector3, x: number, z: number, scale: number, yaw: number) {
  const [a, b] = turned(p.x, p.z, yaw)
  return at(x + a * scale, p.y * scale, z + b * scale)
}
const mill = (p: Vector3, s: Settings) => place(p, s.vrMillX, s.vrMillZ, shownAmount('mill', s), s.vrMachYaw * radians)

function jettyTip(reach: number, past: number, s: Settings) {
  const [x, z] = turned(0, 1.4 + (jettyEnd - 1.4) * reach / 100 + past, -PI / 4)
  return mill(at(x, .62, z), s)
}
/** One point on the turning path of the sails. */
function sailRim(degrees: number, s: Settings) {
  const a = (degrees + 135) * radians, [y, z] = turned(sin(a) * rim, .18, tilt)
  return mill(at(cos(a) * rim, y, z).add(hub), s)
}
const circle = (point: (a: number) => Vector3) => Array.from({ length: 49 }, (_, i) => point(i / 24 * PI))

export interface Handle {
  key: WorldKey
  kind: 'ring' | 'arrow'
  /** Where the handle stands for any value of its setting. */
  path: (value: number, s: Settings) => Vector3
  /** A line to follow: the whole ring, or the track of an arrow. */
  guide?: (s: Settings) => Vector3[]
}
const flight = (radius: number, a: number, s: Settings) => at(radius * cos(a) - .72, s.vrAltitude, -1 + .74 * radius * sin(a))
const onDisc = (x: number, y: number, z: number, r: number, degrees: number) => {
  const [a, b] = turned(0, r, degrees * radians)
  return at(x + a, y, z + b)
}
const studySize = (s: Settings) => shownAmount('study', s)

/** The two settings that can be moved on each model itself. */
export const handles: Record<ModelId, readonly [Handle, Handle]> = {
  temple: [{
    key: 'vrMachYaw', kind: 'ring',
    path: (v, s) => onDisc(s.vrShrineX, .3, s.vrShrineZ, 3.1 * shownAmount('temple', s), v),
    guide: s => circle(a => onDisc(s.vrShrineX, .3, s.vrShrineZ, 3.1 * shownAmount('temple', s), a / radians)),
  }, {
    key: 'vrOrb', kind: 'arrow',
    path: (v, s) => at(s.vrShrineX + (.7 + v * 1.9) * shownAmount('temple', s), 1.94 * shownAmount('temple', s), s.vrShrineZ),
  }],
  mill: [{
    key: 'vrSailStart', kind: 'ring', path: sailRim,
    guide: s => circle(a => sailRim(a / radians, s)),
  }, {
    key: 'vrMillReach', kind: 'arrow',
    path: (v, s) => jettyTip(v, .42, s),
  }],
  towers: [{
    key: 'vrRepeat', kind: 'ring',
    path: (v, s) => at(s.vrSetback - .52 + 1.3 * s.vrDeck, .3, s.vrRowZ + v),
    guide: s => [0, s.vrRepeat].map(z => at(s.vrSetback - .52 + 1.3 * s.vrDeck, .3, s.vrRowZ + z)),
  }, {
    key: 'vrFloors', kind: 'arrow',
    path: (v, s) => at(s.vrSetback - .52, (1.5 + .683 * v) * s.vrDeck, s.vrRowZ),
  }],
  ships: [{
    key: 'vrOrbit', kind: 'ring', path: (v, s) => flight(v, .45, s),
    guide: s => circle(a => flight(s.vrOrbit, a, s)),
  }, { key: 'vrAltitude', kind: 'arrow', path: v => at(-.72, v, -1) }],
  study: [{
    key: 'vrMachYaw', kind: 'ring',
    path: (v, s) => onDisc(-.72, s.vrShapesY, s.vrShapesZ, 2.1 * studySize(s), v),
    guide: s => circle(a => onDisc(-.72, s.vrShapesY, s.vrShapesZ, 2.1 * studySize(s), a / radians)),
  }, { key: 'vrShapesY', kind: 'arrow', path: (v, s) => at(-.72, v + 1.3 * studySize(s), s.vrShapesZ) }],
}

/** The corners of the box around a model, with every copy of it, then
 * anything that reaches out of the box. */
export function boundsOf(id: ModelId, s: Settings) {
  const jetty: Vector3[] = []
  let x = 0, z = 0, reach = 0, deep = 0, low = 0, high = 0
  if (id === 'temple' || id === 'mill') {
    const scale = shownAmount(id, s)
    ;[x, z] = id === 'mill' ? [s.vrMillX, s.vrMillZ] : [s.vrShrineX, s.vrShrineZ]
    reach = deep = (id === 'mill' ? 3.1 : 2.7) * scale
    high = (id === 'mill' ? 6.7 : 5.4) * scale
    // The jetty can run well past the quay.
    if (id === 'mill') jetty.push(jettyTip(s.vrMillReach, 0, s))
  } else if (id === 'towers') {
    const back = (shownAmount('towers', s) - 1) * s.vrRepeat
    x = -.52
    z = s.vrRowZ + back / 2
    reach = s.vrSetback + s.vrDeck
    deep = back / 2 + s.vrDeck
    high = (1.6 + .683 * round(s.vrFloors)) * s.vrDeck
  } else {
    const ships = id === 'ships', size = ships ? s.vrShipSize : 2.1 * studySize(s), y = ships ? s.vrAltitude : s.vrShapesY
    x = -.72
    z = ships ? -1 : s.vrShapesZ
    reach = (ships ? s.vrOrbit : 0) + size
    deep = (ships ? .74 * s.vrOrbit : 0) + size
    low = y - (ships ? 1 : size)
    high = y + (ships ? 1 : size)
  }
  return [...[x - reach, x + reach].flatMap(px => [low, high].flatMap(py => [z - deep, z + deep].map(pz => at(px, py, pz)))), ...jetty]
}

export interface Pose { target: Vector3; from: Vector3; fov: number }
/** The viewpoint of the whole valley, for a wide or a narrow picture. */
export function overview(aspect: number): Pose {
  const wide = min(1, max(0, (aspect - 1.25) / .4)), mix = (a: number, b: number) => a + (b - a) * wide
  return { target: at(mix(.35, -.2), mix(3.75, 3.85), 0), from: at(mix(2.75, 3.4), mix(1.25, 1.15), mix(17.4, 16.2)), fov: mix(44, 42) }
}
export function cameraAt({ target, from, fov }: Pose, aspect: number) {
  const camera = new PerspectiveCamera(fov, aspect, .1, 160)
  camera.position.copy(target).add(from)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  return camera
}
/** Hold the view of the valley, and move toward a model only as far as it
 * takes to keep all of it in the picture. */
export function poseFor(id: ModelId, s: Settings, aspect: number): Pose {
  const home = overview(aspect), corners = boundsOf(id, s), first = corners[0], last = corners[7]
  if (!first || !last) return home
  const middle = first.clone().add(last).multiplyScalar(.5), away = home.from.length()
  const narrow = min(1, aspect), distance = max(away, first.distanceTo(last) / 2 / sin(home.fov / 2 * radians) / narrow)
  const pose = (t: number): Pose => ({
    target: home.target.clone().lerp(middle, t), fov: home.fov,
    from: home.from.clone().multiplyScalar(1 + (distance / away - 1) * t),
  })
  const fits = (t: number) => {
    const camera = cameraAt(pose(t), aspect)
    return corners.every(corner => {
      const depth = -corner.clone().applyMatrix4(camera.matrixWorldInverse).z, p = corner.clone().project(camera)
      return depth > 2 && abs(p.x) < 1.02 && p.y < 1.02 && p.y > -1.12
    })
  }
  if (fits(0)) return home
  let low = 0, high = 1
  for (let i = 0; i < 9; i++) {
    const t = (low + high) / 2
    if (fits(t)) high = t
    else low = t
  }
  return pose(high)
}

/** The part of the picture that a model covers. */
export function areaOf(id: ModelId, s: Settings, camera: PerspectiveCamera, width: number, height: number) {
  const points = boundsOf(id, s).map(corner => onPicture(corner, camera, width, height))
  const span = (values: number[], size: number, room: number) => {
    const low = max(4, min(...values)), high = min(size - 4, max(...values)), middle = min(size - 4 - room / 2, max(4 + room / 2, (low + high) / 2))
    return high - low < room ? [middle - room / 2, room] as const : [low, high - low] as const
  }
  const [x, w] = span(points.map(p => p.x), width, 110), [y, h] = span(points.map(p => p.y), height, 60)
  return { x, y, w, h }
}

/** A point of the scene in picture pixels. */
export function onPicture(p: Vector3, camera: PerspectiveCamera, width: number, height: number) {
  const { x, y } = p.clone().project(camera)
  return { x: (x + 1) / 2 * width, y: (1 - y) / 2 * height }
}
/** The value whose handle comes nearest a point of the picture. The search
 * stays near the present value first, so a ring seen from the side does not
 * jump to its far edge. */
export function nearestValue(point: (value: number) => { x: number; y: number }, x: number, y: number, from: number, low: number, high: number) {
  const far = (value: number) => {
    const p = point(value), lost = abs(value - from) / (high - low)
    return (p.x - x) ** 2 + (p.y - y) ** 2 + 900 * lost * lost
  }
  let best = from, score = far(from), span = (high - low) / 96
  for (let value = low; value <= high; value += span) {
    const d = far(value)
    if (d < score) [best, score] = [value, d]
  }
  for (let i = 0; i < 12; i++) {
    span /= 2
    for (const value of [best - span, best + span]) {
      if (value < low || value > high) continue
      const d = far(value)
      if (d < score) [best, score] = [value, d]
    }
  }
  return best
}
