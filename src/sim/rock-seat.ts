import { designSurface } from './designer-flow'
import { readRocks, rocksPlaced, type Boulders, type RockPose } from './placed-rocks'
import { outlet, steady } from './rock-contact'
import { stand } from './rock-places'
import { authoredSettings, type Settings } from './settings'

const lanes = 17

let held: { text: string; rocks: Boulders } = { text: '', rocks: [] }
function parsed(text: string) {
  if (held.text !== text) held = { text, rocks: readRocks(text) }
  return held.rocks
}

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

/** Every boulder on its spot, in the order of the places. */
export function seatRocks(s: Settings): RockPose[] {
  if (!rocksPlaced(s)) return []
  const falls = openFalls(s)
  return parsed(s.rocks).flatMap((rock, place) => rock ? [stand(falls, place, rock)] : [])
}

/** Changes whenever a rock has to be moved. Empty without rocks. */
export const seatKey = (poses: readonly RockPose[]) =>
  poses.map(p => [p.shape, p.material, p.x, p.y, p.z, p.size, p.yaw, p.form].join()).join(';')
