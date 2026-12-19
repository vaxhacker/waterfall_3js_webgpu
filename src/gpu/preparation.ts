import type { Settings } from '../sim/settings'
import { Terrain } from '../sim/terrain'
import { populate } from './field'
import { landscape, groundPlants } from './landscape'

export function prepare(s: Settings, miniature = false, scratch?: Float32Array) {
  const { vertices, solidCount, roots } = landscape(s, miniature, scratch)
  const terrain = new Terrain(vertices, solidCount, s.basin, s.depth)
  const field = populate(s, terrain)
  groundPlants(vertices, roots, terrain)
  return { vertices, solidCount, terrain, field }
}
export type LandscapeData = ReturnType<typeof prepare>
