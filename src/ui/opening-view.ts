import type { Land } from '../gpu/deer-sites'
import { CameraRig } from '../sim/camera'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'

/** Width over height: a phone held upright, and a computer. */
export const pictureShapes = [390 / 844, 1440 / 900] as const
/** How close to the edge of the picture a whole deer or tree comes. */
const edge = .95
export type Point = readonly [x: number, y: number, z: number]
export type Shot = Pick<CameraRig, 'vp' | 'camera'>

/** The picture a scene opens with, in each shape. */
export function openingShots(s: Settings, terrain: Terrain): Shot[] {
  return pictureShapes.map((aspect) => {
    const rig = new CameraRig()
    rig.frame(s)
    rig.arrival = s.settle
    rig.reducedMotion = true
    rig.update(aspect, s.fov, 0, s, terrain)
    return rig
  })
}
/** Whether a point is in the picture. */
export const inside = ({ vp: { elements: e } }: Shot, [x, y, z]: Point) => {
  const w = edge * (e[3] * x + e[7] * y + e[11] * z + e[15])
  return Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) < w && Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) < w
}
/** Nothing of the ground, nothing solid on it and no falling water is in between. */
export function open({ camera: { position: eye } }: Shot, [x, y, z]: Point, { ground, clear, splash }: Land) {
  const far = Math.hypot(eye.x - x, eye.z - z)
  for (let gone = .5; gone < far; gone += .2) {
    const t = gone / far, px = x + (eye.x - x) * t, pz = z + (eye.z - z) * t, over = y + (eye.y - y) * t - ground(px, pz)
    if (over < 0 || (over < 2.4 && !clear(px, pz, 0))) return false
    if (pz < splash.front && px > splash.left - .3 && px < splash.right + .3) return false
  }
  return true
}
/** How far the spray drifts from the foot of the falls, in meters. */
const drift = .9
/** How high plants and spray stand over each cell of the ground, in the amounts of now. */
export function coverOf(s: Settings, terrain: Terrain, { splash: { left, right, front } }: Land) {
  const tops = new Map<number, number>(), { spacing } = terrain, spray = Math.min(1.5, s.spray / 60)
  if (s.foliage) for (const { x, z, top, wide, kind, from } of terrain.plants ?? []) if (from < (kind === 'foreground' ? s.foreground : s[kind] / 100)) {
    const hemp = kind === 'hemp', reach = .9 * wide * (hemp ? s.hempLeaf : 1), ground = terrain.at(x, z), height = (top - ground) * (hemp ? s.hempHeight : 1)
    for (let i = -reach; i <= reach; i += spacing) for (let j = -reach; j <= reach; j += spacing) if (i * i + j * j <= reach * reach) {
      const cell = terrain.cell(x + i, z + j)
      tops.set(cell, Math.max(ground + height, tops.get(cell) ?? -Infinity))
    }
  }
  return (x: number, z: number) => Math.max(tops.get(terrain.cell(x, z)) ?? -Infinity,
    x > left - drift && x < right + drift && z < front + drift ? spray : -Infinity)
}
/** Whether no more than a few leaves or a little spray are in front of a point. */
export function bare({ camera: { position: eye } }: Shot, [x, y, z]: Point, cover: ReturnType<typeof coverOf>) {
  const far = Math.hypot(eye.x - x, eye.z - z), step = .1
  let hidden = 0
  for (let gone = .3; gone < far && hidden < .25; gone += step) {
    const t = gone / far
    if (cover(x + (eye.x - x) * t, z + (eye.z - z) * t) > y + (eye.y - y) * t) hidden += step
  }
  return hidden < .25
}
