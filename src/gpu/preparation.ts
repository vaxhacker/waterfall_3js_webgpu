import type { Settings } from '../sim/settings'
import { Buildings, builtSpace } from '../sim/built-space'
import { solidCells } from '../sim/solid-cells'
import { Terrain } from '../sim/terrain'
import { bankBounds } from './bank-visibility'
import { populate } from './field'
import { landscape, groundPlants } from './landscape'
import { plantSpots } from './plant-spots'

export function prepare(s: Settings, miniature = false, scratch?: Float32Array, compact = false) {
  const { vertices, solidCount, roots, architecture, buildings, branches } = landscape(s, miniature, scratch, compact)
  // Only geometry-key settings belong here. Changing flow or quality
  // should not rebuild a landscape or miss the prepared ledges.
  const ledges = !miniature && s.space === 'Gorge' && !s.riverEnabled && s.region !== 'Power station'
  const terrain = new Terrain(vertices, solidCount, s.basin, s.depth, ledges)
  terrain.branches = branches
  const field = populate(s, terrain)
  terrain.solid = solidCells(terrain, vertices, solidCount)
  const planted = groundPlants(vertices, roots, terrain, s)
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
  // Plants come after the buildings, so those are where they were.
  const built = () => builtSpace(terrain, planted, buildings)
  terrain.buildings = new Buildings(buildings, compact ? { cells: built() } : built)
  const bounds = bankBounds(planted, architecture.start)
  return {
    vertices: planted, solidCount, withoutHemp, hemp: hemp.reverse(),
    architecture: { ...architecture, bounds }, buildings, terrain, field,
  }
}
export type LandscapeData = ReturnType<typeof prepare>
