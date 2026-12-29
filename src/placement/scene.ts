import { treesOf } from '@waterfallsim/studio/graphics/christmas/sites'
import { herdOf } from '@waterfallsim/studio/graphics/deer-sites'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { Occupant } from '@waterfallsim/studio/placement/world'

/** Reserve trunks separately from crowns, and include the bends in a walk. */
export function occupied(s: Settings, terrain: Terrain) {
  const out: Occupant[] = []
  if (s.xmasTrees) for (const t of treesOf(s, terrain)) {
    out.push({ x: t.x, z: t.z, radius: t.trunk, bottom: t.y, top: t.y + t.skirt },
      { x: t.x, z: t.z, radius: t.radius, bottom: t.y + t.skirt, top: t.y + t.height })
  }
  if (s.deer) for (const deer of herdOf(s, terrain)) {
    const add = ({ x, z }: { x: number, z: number }) => {
      const bottom = terrain.at(x, z)
      out.push({ x, z, bottom, radius: .55 * deer.size, top: bottom + 1.8 * deer.size })
    }
    add(deer)
    for (const leg of deer.route ?? []) for (let i = 0; i < leg.length; i += .4) add(leg.at(i))
  }
  return out
}
