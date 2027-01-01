import { gorgeForm, gorgeLand } from '@waterfallsim/studio/scene/basalt-gorge'
import { cliffForm } from '@waterfallsim/studio/scene/lake-cliff'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { hillHeights } from '@waterfallsim/studio/graphics/foothills'
import { lakeLand, landSettings } from '@waterfallsim/studio/graphics/lake-cliff'

/** The streets on both sides of the basin in sluice.ts. Behind the falls they lie a hand lower. */
const streets = 0.16

interface Place {
  x: number
  z: number
}
/** Heights where the map of the ground ends: the hills, the streets around a sluice, or at a lake cliff its
 * wooded top and the open lake. */
export function farLand(s: Settings) {
  // landscape.ts builds no hills around the basin of a city, and the streets end where banks in sluice.ts does.
  if (s.citySluice > 0) return (_x: number, z: number) => (z < s.basin - 10 ? streets : -s.depth)
  if (gorgeLand(s)) return gorgeForm(s).top
  if (!lakeLand(s)) return hillHeights(s)
  const form = cliffForm(landSettings(s)),
    rim = Array.from({ length: form.reach + 1 }, (_, i) => form.spot(2 * i - form.reach))
  // The land lies behind the shoreline, as far back as anyone sees. Each metre of z knows the edges that cross it.
  const back = -118,
    outline = [...rim, { x: rim.at(-1)!.x, z: back }, { x: rim[0]!.x, z: back }]
  const crossing: (readonly [Place, Place])[][] = []
  for (const [i, to] of outline.entries()) {
    const from = outline.at(i - 1)!,
      high = Math.max(from.z, to.z)
    for (let row = Math.floor(Math.min(from.z, to.z) - back); row <= high - back; row++)
      crossing[row] = [...(crossing[row] ?? []), [from, to]]
  }
  return (x: number, z: number) => {
    let inland = false
    for (const [a, b] of crossing[Math.floor(z - back)] ?? [])
      if (a.z > z !== b.z > z && x < a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)) inland = !inland
    return inland ? form.top(x, z) : -s.depth
  }
}
