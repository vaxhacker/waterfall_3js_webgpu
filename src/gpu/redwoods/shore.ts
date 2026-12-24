import { cliffForm } from '../../sim/lake-cliff'
import type { Settings } from '../../sim/settings'
import { hillHeights } from '../foothills'
import { lakeLand, landSettings } from '../lake-cliff'

/** Heights where the map of the ground ends: the hills, or at a lake cliff its wooded top and the open lake. */
export function farLand(s: Settings) {
  if (!lakeLand(s)) return hillHeights(s)
  const form = cliffForm(landSettings(s)), rim = Array.from({ length: form.reach + 1 }, (_, i) => form.spot(2 * i - form.reach))
  // The land lies behind the shoreline, as far back as anyone sees.
  const land = [...rim, { x: rim.at(-1)!.x, z: -118 }, { x: rim[0]!.x, z: -118 }]
  return (x: number, z: number) => {
    let inland = false
    for (const [i, b] of land.entries()) {
      const a = land.at(i - 1)!
      if (a.z > z !== b.z > z && x < a.x + (z - a.z) / (b.z - a.z) * (b.x - a.x)) inland = !inland
    }
    return inland ? form.top(x, z) : -s.depth
  }
}
