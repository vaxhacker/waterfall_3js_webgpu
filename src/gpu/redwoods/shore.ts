import { cliffForm } from '../../sim/lake-cliff'
import type { Settings } from '../../sim/settings'
import { hillHeights } from '../foothills'
import { lakeLand, landSettings } from '../lake-cliff'

interface Place { x: number; z: number }
/** Heights where the map of the ground ends: the hills, or at a lake cliff its wooded top and the open lake. */
export function farLand(s: Settings) {
  if (!lakeLand(s)) return hillHeights(s)
  const form = cliffForm(landSettings(s)), rim = Array.from({ length: form.reach + 1 }, (_, i) => form.spot(2 * i - form.reach))
  // The land lies behind the shoreline, as far back as anyone sees. Each metre of z knows the edges that cross it.
  const back = -118, outline = [...rim, { x: rim.at(-1)!.x, z: back }, { x: rim[0]!.x, z: back }]
  const crossing: (readonly [Place, Place])[][] = []
  for (const [i, to] of outline.entries()) {
    const from = outline.at(i - 1)!, high = Math.max(from.z, to.z)
    for (let row = Math.floor(Math.min(from.z, to.z) - back); row <= high - back; row++) crossing[row] = [...crossing[row] ?? [], [from, to]]
  }
  return (x: number, z: number) => {
    let inland = false
    for (const [a, b] of crossing[Math.floor(z - back)] ?? [])
      if (a.z > z !== b.z > z && x < a.x + (z - a.z) / (b.z - a.z) * (b.x - a.x)) inland = !inland
    return inland ? form.top(x, z) : -s.depth
  }
}
