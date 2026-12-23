import { designSurface } from './designer-flow'
import { halfHeight, readRocks, rocksPlaced, type Rock, type RockPose } from './placed-rocks'
import { outlet, steady } from './rock-contact'
import type { Settings } from './settings'

const lanes = 17

/** The author's own values, without what an LFO or a sensor adds. Rocks stay
 * where they are while the wind swings the water on and off them. */
function resting(s: Settings): Settings {
  for (let base = s; ;) {
    const next = Object.getPrototypeOf(base) as Settings | null
    if (!next || next.lip === undefined) return base
    base = next
  }
}

let held: { text: string; rocks: Rock[] } = { text: '', rocks: [] }
function parsed(text: string) {
  if (held.text !== text) held = { text, rocks: readRocks(text) }
  return held.rocks
}

/** The mean path of the falls with nothing in the way. */
export function openFalls(s: Settings) {
  const surface = designSurface(steady(resting(s)), 0)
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

/** Each rock stands as far out as the water that comes down on its crown. */
export function seatRocks(s: Settings): RockPose[] {
  if (!rocksPlaced(s)) return []
  const falls = openFalls(s)
  return parsed(s.rocks).map(rock => {
    const strands = falls(Math.min(6.1, rock.y + .8 * halfHeight(rock)))
    const at = strands.reduce((a, b) => Math.abs(b.x - rock.x) < Math.abs(a.x - rock.x) ? b : a)
    return { ...rock, z: Number(at.z.toFixed(3)) }
  })
}

/** Changes whenever a rock has to be moved or sounds different. Empty without rocks. */
export const seatKey = (poses: readonly RockPose[]) =>
  poses.map(p => [p.shape, p.material, p.x, p.y, p.z, p.size, p.tilt, p.sound].join()).join(';')
