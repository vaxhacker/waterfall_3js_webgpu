import { automaticRoots, mushroomLine, placePatches } from '../gpu/planting'
import { sphereAnchor } from '../sim/suspended'
import { rotateBounds } from './feel'
import { room } from './orbit'
import { treesOf } from '../gpu/christmas/sites'
import { herdOf } from '../gpu/deer-sites'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { Registry } from './world'

/** Reserve trunks separately from crowns, and include the bends in a walk. */
export function reservations(s: Settings, terrain: Terrain, moving?: 'grove' | 'orbit') {
  const out = new Registry()
  if (s.xmasTrees) for (const t of treesOf(s, terrain)) {
    out.add('trunk', { x: t.x, z: t.z, radius: t.trunk, bottom: t.y, top: t.y + t.skirt })
    out.add('crown', { x: t.x, z: t.z, radius: t.radius, bottom: t.y + t.skirt, top: t.y + t.height })
  }
  if (s.deer) for (const deer of herdOf(s, terrain)) {
    const add = ({ x, z }: { x: number, z: number }) => {
      const bottom = terrain.at(x, z)
      out.add('walk', { x, z, bottom, radius: .55 * deer.size, top: bottom + 1.8 * deer.size })
    }
    add(deer)
    for (const leg of deer.route ?? []) for (let i = 0; i < leg.length; i += .4) add(leg.at(i))
  }
  if (moving === 'grove' && s.orbCount >= .5) {
    const anchor = sphereAnchor(s)
    const box = rotateBounds(room(s), anchor.yaw)
    out.add('orbit', { x: anchor.x, z: anchor.z, radius: Math.hypot(box.wide,box.deep), box,
      bottom: anchor.y - box.high, top: anchor.y + box.high })
  }
  if (moving === 'orbit' && s.fungi > 0) {
    const roots = rootLayout(s,terrain).roots.slice()
    placePatches(s,terrain,roots)
    for (let i=0; i<Math.min(16, s.fungi); i++) {
      const n = 64 + 4*i, bottom = roots[n+1]!
      if (bottom > -50) out.add('root',{x:roots[n]!, z:roots[n+2]!, radius:.12, bottom, top:bottom+.3})
    }
  }
  return out
}
export const occupied = (s: Settings, terrain: Terrain) => reservations(s, terrain).select()

/** Avoid rebuilding the automatic grove on every pointer event. Settings
 * outside the generator (including manual edits) leave this cache intact. */
const banks = new WeakMap<Terrain, { key: string, roots: Float32Array }>()
export function rootLayout(s: Settings, terrain: Terrain) {
  const key = [mushroomLine(s), s.plantLayout, s.opening, s.bankStart, s.fire, s.altar, s.resortRail,
    s.region, s.terrainSeed, s.cliffShore, s.riverEnabled].join()
  let bank = banks.get(terrain)
  if (!bank || bank.key !== key) {
    const roots = new Float32Array(128)
    automaticRoots(s, terrain, roots)
    bank = { key, roots }
    banks.set(terrain, bank)
  }
  return bank
}
