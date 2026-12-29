import type { Settings } from '../sim/settings'
import { Buildings, builtSpace, type BuildingParts } from '../sim/built-space'
import { copySettings } from '../sim/frames'
import { solidLayers } from '../sim/solid-cells'
import { Terrain } from '../sim/terrain'
import { bankBounds } from './bank-visibility'
import { populate } from './field'
import { landSettings } from './lake-cliff'
import { landscape, groundPlants } from './landscape'
import { plantSpots } from './plant-spots'
import { stalkGround } from './planting'

/** A phone gives the vertices of a land back once they are drawn. If the first palm comes
 * later, it draws up the land once more for the buildings on it. */
export function buildingsAgain(
  settings: Settings,
  miniature: boolean,
  terrain: Terrain,
  buildings: BuildingParts,
) {
  if (!buildings.parts.some(([start, end]) => end > start))
    return new Buildings(buildings, { cells: undefined })
  const s = landSettings(copySettings(settings))
  return new Buildings(buildings, () =>
    builtSpace(terrain, landscape(s, miniature, undefined, true).vertices, buildings),
  )
}
export function prepare(s: Settings, miniature = false, scratch?: Float32Array, compact = false) {
  const {
    vertices,
    solidCount,
    channelSurface,
    roots,
    architecture,
    buildings,
    branches,
    vines,
    stones,
    plan,
  } = landscape(s, miniature, scratch, compact)
  // Only geometry-key settings belong here. Changing flow or quality
  // should not rebuild a landscape or miss the prepared ledges. Without them
  // a side stream would end in the air above the first one, in a small picture too.
  const terrain = new Terrain(vertices, stones ? 0 : solidCount, s.basin, s.depth, s.space === 'Gorge')
  const places = stones ? stalkGround(terrain, vertices, solidCount, stones) : terrain
  terrain.branches = branches
  terrain.vines = vines
  const field = populate(s, terrain, plan)
  terrain.twin = undefined
  Object.assign(terrain, solidLayers(terrain, vertices, solidCount, channelSurface))
  terrain.channelRocks = channelSurface?.rocks
  const planted = groundPlants(vertices, roots, terrain, s, places, plan)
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
  if (!compact) terrain.buildings = new Buildings(buildings, () => builtSpace(terrain, planted, buildings))
  else if (s.palms >= 1)
    terrain.buildings = new Buildings(buildings, { cells: builtSpace(terrain, planted, buildings) })
  else terrain.buildings = buildingsAgain(s, miniature, terrain, buildings)
  const bounds = bankBounds(planted, architecture.start)
  return {
    vertices: planted,
    solidCount,
    withoutHemp,
    hemp: hemp.reverse(),
    architecture: { ...architecture, bounds },
    buildings,
    terrain,
    field,
  }
}
export type LandscapeData = ReturnType<typeof prepare>
