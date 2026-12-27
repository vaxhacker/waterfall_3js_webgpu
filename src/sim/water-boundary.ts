import type { Settings } from './settings'
import type { Terrain } from './terrain'

/** The ground occupies everything below its height. Other solids have a
 * bottom too. A bridge carries water underneath, its piers displace it, and
 * both disappear under a high enough flood. Each column stores the outer
 * interval of a solid, at the same 256 samples across as Terrain. */
export const waterSide = 256
export const waterCells = waterSide ** 2

export function waterSpace(s: Settings) {
  return s.space !== 'Klein bottle' && s.space !== 'Möbius strip'
}

/** The first two materials are already in the bed. Channel templates move
 * from local space in the shader. The lake adds a core under its overhang.
 * Decorations and planting live outside the solid range of the mesh. */
export function waterMaterial(material: number) {
  if (material === 0 || material === 4) return 'ground'
  if (material < .03 || material === 5.15625 || material === 5.1875 ||
      (material >= 10 && material < 11)) return 'decoration'
  return 'solid'
}

/** Empty columns have an inverted interval. A pair of planes allows a
 * strided upload without an additional shader binding. */
export function waterSpans() {
  const spans = new Float32Array(2 * waterCells)
  spans.fill(1, 0, waterCells)
  return spans
}
export function coverWater(spans: Float32Array, i: number, bottom: number, top: number) {
  if (i < 0 || i >= waterCells || top < bottom) return
  const j = i + waterCells
  if (spans[i]! > spans[j]!) {
    spans[i] = bottom
    spans[j] = top
  } else {
    spans[i] = Math.min(spans[i]!, bottom)
    spans[j] = Math.max(spans[j]!, top)
  }
}

/** Stage-local moving footprints. Only cells touched on the last tick
 * need clearing. No object writes into a cached landscape or another deck. */
export class WaterBodies {
  readonly cells = new Uint8Array(waterCells)
  private readonly used: number[] = []
  get active() { return !!this.used.length }
  clear() {
    for (const i of this.used) this.cells[i] = 0
    this.used.length = 0
  }
  disc(terrain: Terrain, x: number, z: number, radius: number) {
    const step = terrain.spacing, r = radius / step
    if (r < .5) return
    const cx = x / step + waterSide / 2, cz = (z + 12) / step
    const left = Math.max(0, Math.ceil(cx - r)), right = Math.min(waterSide - 1, cx + r)
    const end = Math.min(waterSide - 1, cz + r)
    for (let j = Math.max(0, Math.ceil(cz - r)); j <= end; j++) {
      for (let k = left; k <= right; k++) {
        if ((k - cx) ** 2 + (j - cz) ** 2 > r * r) continue
        const i = j * waterSide + k
        if (!this.cells[i]) this.used.push(i)
        this.cells[i] = 1
      }
    }
  }
}

/** Packed as ground, underside, crown and a moving mask (one byte per
 * cell, read as four bytes to a word). The first plane is still the bed
 * seen through the water. An empty span must never close on a low tide. */
export function waterBuffer(terrain: Terrain) {
  const data = new Float32Array(3 * waterCells + waterCells / 4)
  data.set(terrain.heights)
  if (terrain.spans) data.set(terrain.spans, waterCells)
  return data
}

export function blocked(terrain: Terrain, i: number, level: number, bodies?: WaterBodies) {
  if (i < 0 || i >= waterCells) return false
  const { spans, heights } = terrain
  return heights[i]! > level || !!bodies?.cells[i] ||
    (!!spans && spans[i]! <= level && spans[waterCells + i]! > level)
}

/** Analytic beds supply just a height function. */
export function closedAt(terrain: Terrain, x: number, z: number, level: number, bodies?: WaterBodies) {
  return terrain.heights ? blocked(terrain, terrain.cell(x, z), level, bodies) : terrain.at(x, z) > level
}

/** Remove inward flow at the boundary. The diagonals bias it toward
 * the open shoulder of a pier. A parallel flow keeps its speed, water
 * leaving the bank remains free. Same stencil as steer() in waves.wgsl. */
export function steer(terrain: Terrain, x: number, z: number, level: number,
  vx: number, vz: number, bodies?: WaterBodies) {
  const i = terrain.cell(x, z)
  if (i < 0) return { vx, vz }
  if (blocked(terrain, i, level, bodies)) return { vx: 0, vz: 0 }
  const n = waterSide, col = i % n
  const wall = (dx: number, dz: number) =>
    col + dx >= 0 && col + dx < n && blocked(terrain, i + dx + n * dz, level, bodies)
  const east = wall(1, 0), west = wall(-1, 0), south = wall(0, 1), north = wall(0, -1)
  const a = +wall(1, 1) - +wall(-1, -1), b = +wall(-1, 1) - +wall(1, -1)
  const nx = +east - +west + .5 * (a - b), nz = +south - +north + .5 * (a + b)
  const toward = Math.max(0, vx * nx + vz * nz) / Math.max(1, nx * nx + nz * nz)
  vx -= toward * nx
  vz -= toward * nz
  if (vx > 0 ? east : west) vx = 0
  if (vz > 0 ? south : north) vz = 0
  return { vx, vz }
}
