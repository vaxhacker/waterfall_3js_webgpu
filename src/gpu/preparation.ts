import type { Settings } from '../sim/settings'
import { Terrain } from '../sim/terrain'
import { populate } from './field'
import { landscape, groundPlants } from './landscape'

export function prepare(s: Settings, miniature = false, scratch?: Float32Array) {
  const { vertices, solidCount, roots, architecture } = landscape(s, miniature, scratch)
  const terrain = new Terrain(vertices, solidCount, s.basin, s.depth)
  const field = populate(s, terrain)
  const planted = groundPlants(vertices, roots, terrain, s)
  // Fan leaves follow the grass. A tail of rooted hemp disappears at
  // zero density in displace(). Never truncate vines or other geometry.
  let withoutHemp = planted.length / 8
  for (let i = roots.length - 1; i >= 0; i--) {
    const root = roots[i]!
    if (root.end !== withoutHemp * 8 || Math.floor(planted[root.start + 6]!) !== 10) break
    withoutHemp = root.start / 8
  }
  return { vertices: planted, solidCount, withoutHemp, architecture, terrain, field }
}
export type LandscapeData = ReturnType<typeof prepare>
