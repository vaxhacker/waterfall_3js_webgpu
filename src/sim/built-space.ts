import type { Terrain } from './terrain'

/** Height is kept in 32 slices, one bit each, from under the water to over the tallest palm. */
const lowest = -1.2, slice = .4
const slices = (low: number, high: number) => {
  const a = Math.max(0, Math.floor((low - lowest) / slice)), b = Math.min(31, Math.floor((high - lowest) / slice))
  return a > b ? 0 : (-1 << a) & (-1 >>> (31 - b))
}

/** What is built on a terrain, with everything overhead: for each of its cells the slices
 * of height with a wall, a step, a column, a beam or an arch in them. The heights leave
 * these out. `parts` are the vertices of the buildings, eight numbers each, three to a
 * triangle. Nothing on land without a building. */
export function builtSpace(terrain: Terrain, vertices: Float32Array, parts: readonly (readonly [start: number, end: number])[]) {
  const built = new Uint32Array(terrain.heights.length), step = .9 * terrain.spacing
  let any = false
  for (const [start, end] of parts) for (let i = 8 * start; i < 8 * end; i += 24) {
    // These two are the ground itself.
    const material = vertices[i + 6]!
    if (material === 0 || material === 4) continue
    const x = vertices[i]!, y = vertices[i + 1]!, z = vertices[i + 2]!
    const ux = vertices[i + 8]! - x, uy = vertices[i + 9]! - y, uz = vertices[i + 10]! - z
    const vx = vertices[i + 16]! - x, vy = vertices[i + 17]! - y, vz = vertices[i + 18]! - z
    const m = Math.ceil(Math.hypot(ux, uy, uz) / step) || 1, n = Math.ceil(Math.hypot(vx, vy, vz) / step) || 1
    for (let j = 0; j <= m; j++) for (let k = 0; k <= n * (1 - j / m); k++) {
      const u = j / m, v = k / n, cell = terrain.cell(x + u * ux + v * vx, z + u * uz + v * vz)
      if (cell < 0) continue
      const height = y + u * uy + v * vy
      built[cell]! |= slices(height, height)
      any = true
    }
  }
  return any ? built : undefined
}

/** Whether no building reaches into this ball. */
export function freeOfBuildings(terrain: Terrain, x: number, y: number, z: number, radius: number) {
  const { built, spacing } = terrain, n = Math.ceil(radius / spacing)
  if (!built) return true
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const up = radius ** 2 - (i ** 2 + j ** 2) * spacing ** 2, cell = up < 0 ? -1 : terrain.cell(x + i * spacing, z + j * spacing)
    if (cell >= 0 && built[cell]! & slices(y - Math.sqrt(up), y + Math.sqrt(up))) return false
  }
  return true
}
