import type { Settings } from '../sim/settings'
import { builtSpace } from '../sim/built-space'
import { solidCells } from '../sim/solid-cells'
import { Terrain } from '../sim/terrain'
import { bankBounds } from './bank-visibility'
import { populate } from './field'
import { landscape, groundPlants } from './landscape'
import { plantSpots } from './plant-spots'
import { stalkGround } from './planting'

export function prepare(s: Settings, miniature = false, scratch?: Float32Array, compact = false) {
  const { vertices, solidCount, roots, architecture, buildings, branches, vines, stones } = landscape(s, miniature, scratch, compact)
  // Only geometry-key settings belong here. Changing flow or quality
  // should not rebuild a landscape or miss the prepared ledges. Without them
  // a side stream would end in the air above the first one, in a small picture too.
  const ledges = s.space === 'Gorge' && !s.riverEnabled && s.region !== 'Power station'
  const terrain = new Terrain(vertices, stones ? 0 : solidCount, s.basin, s.depth, ledges)
  const places = stones ? stalkGround(terrain, vertices, solidCount, stones) : terrain
  terrain.branches = branches
  terrain.vines = vines
  const field = populate(s, terrain)
  terrain.twin = undefined
  terrain.solid = solidCells(terrain, vertices, solidCount)
  terrain.built = builtSpace(terrain, vertices, buildings)
  const planted = groundPlants(vertices, roots, terrain, s, places)
  terrain.plants = plantSpots(planted, roots, field)
  // Fan leaves follow the grass. A tail of rooted hemp disappears at
  // zero density in displace(). Never truncate vines or other geometry.
  let withoutHemp = planted.length / 8
  const hemp = []
  for (let i = roots.length - 1; i >= 0; i--) {
    const root = roots[i]!
    const kind = planted[root.start + 6]!
    if (Math.floor(kind) !== 10) break
    const first = root.start / 8
    const end = root.end / 8
    if (end === withoutHemp) withoutHemp = first
    // Every stem and blade of a fan shares this exact float32 material.
    hemp.push({ first, end, threshold: kind - 10 })
  }
  const bounds = bankBounds(planted, architecture.start)
  return {
    vertices: planted, solidCount, withoutHemp, hemp: hemp.reverse(),
    architecture: { ...architecture, bounds }, terrain, field,
  }
}
export type LandscapeData = ReturnType<typeof prepare>
