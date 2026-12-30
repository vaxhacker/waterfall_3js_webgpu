import { gzipSync } from 'node:zlib'

// In each mesh, adjacent positions, normals and indices often change by
// small amounts. Group the low and high bytes of each component separately
// so runs of zero or minus one high bytes compress well. Preserve padding.
export function packScans(bytes) {
  const input = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const planes = new Uint8Array(bytes)
  let at = 0
  function block(count, stride) {
    for (let field = 0; field < stride; field++) {
      let previous = 0
      const start = at + field * count * 2
      for (let i = 0; i < count; i++) {
        const value = input.getUint16(at + 2 * (i * stride + field), true)
        const delta = value - previous
        planes[start + i] = delta
        planes[start + count + i] = delta >>> 8
        previous = value
      }
    }
    at += count * stride * 2
  }
  while (at < bytes.length) {
    const vertices = input.getUint32(at, true)
    const indices = input.getUint32(at + 4, true)
    at += 8
    block(vertices, 8)
    block(indices, 1)
    at += at % 4
  }
  if (at !== bytes.length) throw Error('Invalid scan length')
  return gzipSync(planes, { level: 9 })
}
