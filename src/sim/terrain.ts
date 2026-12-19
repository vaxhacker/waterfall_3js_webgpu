import { Vector3 } from 'three'
import { POOL } from './dynamics'

const N = 256

/** Orthographic raster of the riverbed, shared by object collisions and the GPU shoreline. */
export class Terrain {
  readonly heights = new Float32Array(N * N)
  private readonly dx: number
  private readonly origin: number
  get spacing(){return this.dx}
  constructor(vertices: Float32Array, vertexCount: number, span = POOL, depth = 2.4) {
    this.dx = span / N
    this.origin = POOL / 2 / this.dx
    this.heights.fill(-depth)
    this.add(vertices, vertexCount)
  }
  add(vertices: Float32Array, vertexCount: number) {
    for (let i = 0; i < vertexCount * 8; i += 24) {
      // Include basalt slabs and the stepped altar in the pool boundary.
      const material = vertices[i + 6]
      if (material !== 0 && material !== 4) continue
      const ax = vertices[i]! / this.dx + N / 2,
        ay = vertices[i + 1]!,
        az = vertices[i + 2]! / this.dx + this.origin
      const bx = vertices[i + 8]! / this.dx + N / 2,
        by = vertices[i + 9]!,
        bz = vertices[i + 10]! / this.dx + this.origin
      const cx = vertices[i + 16]! / this.dx + N / 2,
        cy = vertices[i + 17]!,
        cz = vertices[i + 18]! / this.dx + this.origin
      const minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        maxX = Math.min(N - 1, Math.max(ax, bx, cx))
      const minZ = Math.max(0, Math.ceil(Math.min(az, bz, cz))),
        maxZ = Math.min(N - 1, Math.max(az, bz, cz))
      const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
      if (Math.abs(det) < 1e-8) continue
      for (let z = minZ; z <= maxZ; z++)
        for (let x = minX; x <= maxX; x++) {
          const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det
          const v = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / det
          if (u < 0 || v < 0 || u + v > 1) continue
          const index = z * N + x
          this.heights[index] = Math.max(this.heights[index]!, ay + u * (by - ay) + v * (cy - ay))
        }
    }
  }
  at(x: number, z: number) {
    const i = Math.round(x / this.dx) + N / 2,
      j = Math.round(z / this.dx + this.origin)
    return i < 0 || j < 0 || i >= N || j >= N ? -2.4 : this.heights[i + j * N]!
  }
  normal(x: number, z: number) {
    return new Vector3(
      this.at(x - this.dx, z) - this.at(x + this.dx, z),
      2 * this.dx,
      this.at(x, z - this.dx) - this.at(x, z + this.dx),
    ).normalize()
  }
}
