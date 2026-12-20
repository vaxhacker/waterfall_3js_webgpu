import { Vector3 } from 'three'
import type { BranchSite } from './branches'
import { POOL } from './dynamics'

const N = 256

/** Orthographic raster of the riverbed, shared by object collisions and the GPU shoreline. */
export class Terrain {
  branches: readonly BranchSite[] | undefined
  readonly heights = new Float32Array(N * N)
  private readonly dx: number
  private readonly origin: number
  private ridges: Float32Array | undefined
  get spacing() {
    return this.dx
  }
  constructor(vertices: Float32Array, vertexCount: number, span = POOL, depth = 2.4) {
    this.dx = span / N
    this.origin = POOL / 2 / this.dx
    this.heights.fill(-depth)
    this.add(vertices, vertexCount)
  }
  add(vertices: Float32Array, vertexCount: number) {
    this.ridges = undefined
    for (let i = 0; i < vertexCount * 8; i += 24) {
      // Include basalt slabs and the stepped altar in the pool boundary.
      const material = vertices[i + 6]
      if (material !== 0 && material !== 4) continue
      this.triangle(vertices, i, i + 8, i + 16)
    }
  }
  // Scanned rocks use mesh-local transformed xyz positions and a shared
  // GPU index buffer. Rasterize directly without expanding a triangle list.
  addIndexed(coords: Float32Array, indices: Uint32Array, base: number, start: number, length: number) {
    this.ridges = undefined
    for (let i = start; i < start + length; i += 3)
      this.triangle(
        coords,
        (indices[i]! - base) * 3,
        (indices[i + 1]! - base) * 3,
        (indices[i + 2]! - base) * 3,
      )
  }
  private triangle(vertices: Float32Array, a: number, b: number, c: number) {
    const ax = vertices[a]! / this.dx + N / 2,
      bx = vertices[b]! / this.dx + N / 2,
      cx = vertices[c]! / this.dx + N / 2
    const minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      maxX = Math.min(N - 1, Math.max(ax, bx, cx))
    if (minX > maxX) return
    const az = vertices[a + 2]! / this.dx + this.origin,
      bz = vertices[b + 2]! / this.dx + this.origin,
      cz = vertices[c + 2]! / this.dx + this.origin
    const minZ = Math.max(0, Math.ceil(Math.min(az, bz, cz))),
      maxZ = Math.min(N - 1, Math.max(az, bz, cz))
    if (minZ > maxZ) return
    const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
    if (Math.abs(det) < 1e-8) return
    const ay = vertices[a + 1]!,
      by = vertices[b + 1]!,
      cy = vertices[c + 1]!
    for (let z = minZ; z <= maxZ; z++)
      for (let x = minX; x <= maxX; x++) {
        const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det
        const v = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / det
        if (u < 0 || v < 0 || u + v > 1) continue
        const index = z * N + x
        this.heights[index] = Math.max(this.heights[index]!, ay + u * (by - ay) + v * (cy - ay))
      }
  }
  at(x: number, z: number) {
    const i = Math.round(x / this.dx) + N / 2,
      j = Math.round(z / this.dx + this.origin)
    return i < 0 || j < 0 || i >= N || j >= N ? -2.4 : this.heights[i + j * N]!
  }
  /** A camera approaching a sheer face needs warning before it reaches
   * the first solid cell. Propagate a slope-limited envelope from the
   * highest rock in each column, leaving the collision map unchanged. */
  private buildRidges() {
    const ridges = this.heights.slice()
    const drop = this.dx * 2.4
    for (let z = 0; z < N; z++) {
      const start = N * z
      for (let i = start + 1; i < start + N; i++) ridges[i] = Math.max(ridges[i]!, ridges[i - 1]! - drop)
      for (let i = start + N - 2; i >= start; i--) ridges[i] = Math.max(ridges[i]!, ridges[i + 1]! - drop)
    }
    for (let i = N; i < ridges.length; i++) ridges[i] = Math.max(ridges[i]!, ridges[i - N]! - drop)
    for (let i = ridges.length - N - 1; i >= 0; i--) ridges[i] = Math.max(ridges[i]!, ridges[i + N]! - drop)
    return ridges
  }
  sightHeight(x: number, z: number) {
    this.ridges ??= this.buildRidges()
    const cells = this.ridges
    const ix = x / this.dx + N / 2,
      iz = z / this.dx + this.origin
    const column = Math.max(0, Math.min(N - 1, ix)),
      row = Math.max(0, Math.min(N - 1, iz))
    const i = Math.min(N - 2, Math.floor(column)),
      j = Math.min(N - 2, Math.floor(row))
    const u = column - i,
      v = row - j,
      base = i + j * N
    const low = cells[base]! * (1 - u) + cells[base + 1]! * u
    const high = cells[base + N]! * (1 - u) + cells[base + N + 1]! * u
    // Continue the ramp at the edge of a finite collision map.
    return low * (1 - v) + high * v - (Math.abs(ix - column) + Math.abs(iz - row)) * 2.4 * this.dx
  }

  normal(x: number, z: number) {
    return new Vector3(
      this.at(x - this.dx, z) - this.at(x + this.dx, z),
      2 * this.dx,
      this.at(x, z - this.dx) - this.at(x, z + this.dx),
    ).normalize()
  }
}
