import type { Box3 } from 'three'
import type { Scans } from '@waterfallsim/studio/graphics/field'

// Low's small secondary views don't resolve all the triangles in the five
// rock scans. Reuse the original vertex buffer, material coordinates and
// transforms. Never move the primary surface, foliage or collision mesh.
export function reflectionRocks(scans: Scans, boxes: Map<number, Box3>) {
  const { vertices: v, indices, meshes } = scans
  const side = 24
  const grid = new Int32Array(side ** 3)
  const count = v.length / 8
  const next = new Int32Array(count)
  const redirect = new Uint16Array(count)
  const seam = new Uint8Array(count)
  const output = new Uint16Array(indices.length)
  const ranges = new Map<number, { start: number; length: number }>()
  let used = 0
  for (const mesh of meshes.slice(0, 5)) {
    const { base, start, length } = mesh
    const end = base + mesh.count
    const { min, max } = boxes.get(start)!
    const scale = (side - 0.01) / Math.max(max.x - min.x, max.y - min.y, max.z - min.z)
    grid.fill(-1)
    // The scans split vertices at UV seams. Keep both sides fixed or
    // rounding independently could open a crack. Coordinates decode from
    // signed 16-bit integers, so the three-component key fits exactly.
    const seen = new Map<number, number>()
    for (let i = base; i < end; i++) {
      const k = i * 8
      const key = ((v[k]! * 65536 + v[k + 1]!) * 65536 + v[k + 2]!) * 8192
      const previous = seen.get(key)
      if (previous === undefined) seen.set(key, i)
      else seam[i] = seam[previous] = 1
    }
    for (let i = base; i < end; i++) {
      if (seam[i]) {
        redirect[i] = i
        continue
      }
      const k = i * 8
      const x = Math.floor((v[k]! - min.x) * scale)
      const y = Math.floor((v[k + 1]! - min.y) * scale)
      const z = Math.floor((v[k + 2]! - min.z) * scale)
      const cell = x + side * (y + side * z)
      // Keep separate representatives for sharp edges and UV islands.
      let j = grid[cell]!
      for (; j !== -1; j = next[j]!) {
        const h = j * 8
        if (v[k + 3]! * v[h + 3]! + v[k + 4]! * v[h + 4]! + v[k + 5]! * v[h + 5]! < 0.86) continue
        if (Math.abs(v[k + 6]! - v[h + 6]!) > 0.08 || Math.abs(v[k + 7]! - v[h + 7]!) > 0.08) continue
        break
      }
      if (j === -1) {
        next[i] = grid[cell]!
        grid[cell] = i
        j = i
      }
      redirect[i] = j
    }
    const first = used
    for (let i = start; i < start + length; i += 3) {
      const a = redirect[indices[i]!]!,
        b = redirect[indices[i + 1]!]!,
        c = redirect[indices[i + 2]!]!
      if (a === b || b === c || c === a) continue
      output[used++] = a
      output[used++] = b
      output[used++] = c
    }
    ranges.set(start, { start: first, length: used - first })
  }
  // writeBuffer requires a multiple of four bytes, including the last mesh.
  return { ranges, data: output.subarray(0, used + (used % 2)) }
}
