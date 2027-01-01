import type { Box3 } from 'three'

/** One finer level of a plant or boulder. Share each edge between both
 * triangles and bow its midpoint towards the two tangent planes. Keep
 * split texture seams straight and remain inside the visibility bounds. */
export function refineSurface(
  scans: { vertices: Float32Array; indices: Uint32Array | Uint16Array },
  mesh: { count: number; base: number; start: number; length: number },
  box: Box3,
  twice = false,
): { vertices: Float32Array<ArrayBuffer>; indices: Uint32Array<ArrayBuffer> } {
  const { count, base, start, length } = mesh
  const v = new Float32Array((count + length) * 8)
  v.set(scans.vertices.subarray(base * 8, (base + count) * 8))
  const indices = new Uint32Array(length * 4)
  const points = new Map<number, number>(),
    seams = new Uint8Array(count)
  for (let i = 0; i < count; i++) {
    // Match split seams down to the resolution of field.bin.
    const k = 8 * i
    const key =
      (Math.round(v[k]! * 8192) * 65536 + Math.round(v[k + 1]! * 8192)) * 65536 + Math.round(v[k + 2]! * 8192)
    const other = points.get(key)
    if (other === undefined) points.set(key, i)
    else seams[i] = seams[other] = 1
  }
  const edges = new Map<number, number>()
  let used = count
  const mid = (a: number, b: number) => {
    const key = Math.min(a, b) * count + Math.max(a, b)
    const prior = edges.get(key)
    if (prior !== undefined) return prior
    const index = used++,
      i = 8 * a,
      j = 8 * b,
      k = 8 * index
    edges.set(key, index)
    for (let d = 0; d < 8; d++) v[k + d] = (v[i + d]! + v[j + d]!) * 0.5
    const size = Math.hypot(v[k + 3]!, v[k + 4]!, v[k + 5]!)
    let bend = 0
    for (let d = 0; d < 3; d++) {
      bend += (v[j + d]! - v[i + d]!) * (v[j + d + 3]! - v[i + d + 3]!)
      v[k + d + 3] = size > 0.001 ? v[k + d + 3]! / size : v[i + d + 3]!
    }
    if (!seams[a] && !seams[b] && size > 0.8) {
      for (let d = 0; d < 3; d++) {
        const p = v[k + d]! + v[k + d + 3]! * Math.max(-0.006, Math.min(0.006, bend / 8))
        v[k + d] = Math.max(box.min.getComponent(d), Math.min(box.max.getComponent(d), p))
      }
    }
    return index
  }
  for (let i = 0; i < length; i += 3) {
    const a = scans.indices[start + i]! - base,
      b = scans.indices[start + i + 1]! - base,
      c = scans.indices[start + i + 2]! - base
    const x = mid(a, b),
      y = mid(b, c),
      z = mid(c, a)
    indices.set([a, x, z, x, b, y, z, y, c, x, y, z], i * 4)
  }
  const refined = { vertices: v.subarray(0, used * 8), indices }
  if (twice) return refineSurface(refined, { count: used, base: 0, start: 0, length: indices.length }, box)
  return refined
}
