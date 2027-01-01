import { designSurface } from '@waterfallsim/studio/scene/designer-flow'
import { readRocks, rocksPlaced, type RockPose } from '@waterfallsim/studio/scene/placed-rocks'
import { outlet, steady } from '@waterfallsim/studio/scene/rock-contact'
import { layPile } from '@waterfallsim/studio/scene/rock-places'
import { authoredSettings } from '@waterfallsim/studio/scene/frames'
import type { Settings } from '@waterfallsim/studio/scene/settings'

const lanes = 17

/** The mean path of the falls with nothing in the way, from the author's own
 * values. Rocks stay where they are while the wind swings the water on and
 * off them. */
export function openFalls(s: Settings) {
  const surface = designSurface(steady(authoredSettings(s)), 0)
  const filaments = Array.from({ length: lanes }, (_, i) => surface.filament(i / (lanes - 1) - .5))
  /** The strands at a height, from left to right. */
  return (y: number) => {
    const station = surface.station(Math.sqrt(Math.max(.03, 1 - y / outlet.brink)))
    return filaments.map(path => {
      const p = path(station)
      return { x: outlet.x + p.x, z: outlet.z + p.z + .09 }
    })
  }
}

/** The pile of each scene. An edit makes a new scene, so what is laid stays. */
const piles = new WeakMap<Settings, { text: string; poses: readonly RockPose[] }>()
/** Every boulder on its spot, in the order of the places. The renderer asks in
 * every frame, so a pile is only laid once. */
export function seatRocks(s: Settings): readonly RockPose[] {
  if (!rocksPlaced(s)) return []
  const scene = authoredSettings(s), had = piles.get(scene)
  if (had?.text === s.rocks) return had.poses
  const poses = layPile(openFalls(s), readRocks(s.rocks)).filter(pose => pose !== null)
  piles.set(scene, { text: s.rocks, poses })
  return poses
}

/** Changes whenever a rock has to be moved. Empty without rocks. */
export const seatKey = (poses: readonly RockPose[]) =>
  poses.map(p => [p.shape, p.material, p.x, p.y, p.z, p.size, p.yaw, p.form].join()).join(';')
