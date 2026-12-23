import { Euler, Matrix4, Vector3 } from 'three'
import { rockReach, type RockPose } from '../sim/placed-rock'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { boulderScan, fieldScans } from './field'

const reach = 1.02
type Plane = 'front' | 'plan'

let middle: Vector3 | undefined
function center() {
  if (middle) return middle
  const { meshes, vertices } = fieldScans(), mesh = meshes[boulderScan]!
  const lo = new Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate(), v = new Vector3()
  for (let i = 0; i < mesh.count; i++) {
    v.fromArray(vertices, (mesh.base + i) * 8)
    lo.min(v)
    hi.max(v)
  }
  middle = lo.add(hi).multiplyScalar(.5)
  return middle
}

/** Where the rock can really be. It stands in the pool, on the bank or against
 * the cliff behind it, and never hangs in the air. */
export function seatRock(s: Settings, land: Terrain): RockPose {
  const pose = { x: s.boulderX, y: s.boulderY, z: s.boulderZ, size: s.boulderSize, tilt: s.boulderTilt }
  const r = pose.size
  let support = 0
  for (const across of [-.5, 0, .5])
    for (const out of [-.9, -.45, 0, .45])
      support = Math.max(support, land.at(pose.x + across * r, pose.z + out * r))
  pose.y = Math.min(pose.y, support + .7 * r)
  return pose
}

function transform({ x, y, z, size, tilt }: RockPose) {
  const c = center()
  return new Matrix4().makeRotationFromEuler(new Euler(0, 2.1, -tilt * Math.PI / 180, 'ZYX'))
    .scale(new Vector3().setScalar(size / reach)).setPosition(x, y, z)
    .multiply(new Matrix4().makeTranslation(-c.x, -c.y, -c.z))
}

/** The same scan, in the same place, for the picture, its shadow and
 * everything that touches it. The land itself is shared and never written. */
export function placeRock(s: Settings, land: Terrain) {
  const { meshes, vertices, indices } = fieldScans(), mesh = meshes[boulderScan]!
  const pose = seatRock(s, land), matrix = transform(pose), terrain = land.copy(), v = new Vector3()
  const coords = new Float32Array(mesh.count * 3)
  for (let i = 0; i < mesh.count; i++)
    v.fromArray(vertices, (mesh.base + i) * 8).applyMatrix4(matrix).toArray(coords, i * 3)
  terrain.addIndexed(coords, indices, mesh.base, mesh.start, mesh.length)
  terrain.placed = rockReach(pose, coords)
  terrain.bare = land
  const m = matrix.elements
  // Rows of the matrix, then the stone layer, density, shade and phase, as
  // the field packs its own rocks.
  const instance = new Float32Array([
    m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], 5, 0, .96, 1.7,
  ])
  return { terrain, instance }
}

/** The outline of the scan from the front or from above, in meters. */
export function rockOutline(pose: RockPose, plane: Plane): [number, number][] {
  const { meshes, vertices } = fieldScans(), mesh = meshes[boulderScan]!, matrix = transform(pose), v = new Vector3()
  const points: [number, number][] = []
  for (let i = 0; i < mesh.count; i += 3) {
    v.fromArray(vertices, (mesh.base + i) * 8).applyMatrix4(matrix)
    points.push(plane === 'plan' ? [v.x, v.z] : [v.x, v.y])
  }
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: [number, number][]) => {
    const hull: [number, number][] = []
    for (const p of list) {
      while (hull.length > 1) {
        const a = hull.at(-2)!, b = hull.at(-1)!
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break
        hull.pop()
      }
      hull.push(p)
    }
    hull.pop()
    return hull
  }
  return [...half(points), ...half(points.reverse())]
}
