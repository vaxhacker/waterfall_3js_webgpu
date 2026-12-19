import { Vector3 } from 'three'
import { POOL } from './dynamics'

const N = 256
const DX = POOL / N

/** Orthographic raster of the riverbed, shared by object collisions and the GPU shoreline. */
export class Terrain {
  readonly heights = new Float32Array(N * N).fill(-2.4)
  constructor(vertices: Float32Array, vertexCount: number) {
    for (let i = 0; i < vertexCount * 8; i += 24) {
      if (vertices[i + 6] !== 0) continue
      const ax = vertices[i]! / DX + N / 2,
        ay = vertices[i + 1]!,
        az = vertices[i + 2]! / DX + N / 2
      const bx = vertices[i + 8]! / DX + N / 2,
        by = vertices[i + 9]!,
        bz = vertices[i + 10]! / DX + N / 2
      const cx = vertices[i + 16]! / DX + N / 2,
        cy = vertices[i + 17]!,
        cz = vertices[i + 18]! / DX + N / 2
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
    const i = Math.round(x / DX) + N / 2,
      j = Math.round(z / DX) + N / 2
    return i < 0 || j < 0 || i >= N || j >= N ? -2.4 : this.heights[i + j * N]!
  }
  normal(x: number, z: number) {
    return new Vector3(
      this.at(x - DX, z) - this.at(x + DX, z),
      2 * DX,
      this.at(x, z - DX) - this.at(x, z + DX),
    ).normalize()
  }
}
