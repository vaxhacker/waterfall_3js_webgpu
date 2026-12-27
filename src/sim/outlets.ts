import type { Terrain } from './terrain'

/** Pressure belongs in open water, never in a dry column between two
 * channels. Search only across and downstream in the spray fan, nearest
 * first. A trapped stream wets the shelf without driving a distant pool. */
export function seatOutlet(terrain: Terrain, land: Float32Array, i: number, level: number, reach = .65) {
  const x = land[i]!, z = land[i + 1]!
  if (!terrain.heights) return true
  const open = (x: number, z: number) => terrain.cell(x, z) >= 0 && !terrain.blocked(x, z, level)
  if (open(x, z)) return true
  const step = terrain.spacing, radius = Math.ceil(reach / step)
  let best = Infinity
  for (let j = 0; j <= radius && j * j < best; j++) {
    for (let k = -radius; k <= radius; k++) {
      const d = j * j + k * k
      if (d >= best || d > radius * radius || !open(x + k * step, z + j * step)) continue
      best = d
      land[i] = x + k * step
      land[i + 1] = z + j * step
    }
  }
  return best < Infinity
}
