// Bake the same lofts as plates 04 and 03 at field resolution. No photos,
// browser, external assets or native geometry tools are needed.
import { writeFileSync } from 'node:fs'
import { build, norm } from './model.mjs'
import { poses } from './poses.mjs'

// Blend light across the intersecting lofts just as the plate renderer does.
// In 3D we can use a fixed neighbourhood in metres on either side of a seam.
function smooth(points) {
  const body = points.filter(p => p.blend)
  for (const vertex of body) {
    const [x,y,z] = vertex.p
    const total = vertex.normal.slice()
    for (const { p, normal } of body) {
      const dx = p[0] - x, dy = p[1] - y, dz = p[2] - z
      const weight = 1 - (dx * dx + dy * dy + dz * dz) / .037
      if (weight <= 0) continue
      for (let j = 0; j < 3; j++) total[j] += weight ** 2 * normal[j]
    }
    vertex.n = norm(total)
  }
}

function pack(pose) {
  const standing = pose.key === 'stand'
  const turn = standing ? -7 : 12
  const { surfaces, strands } = build({ ...pose, turn, detail: .51 })
  const points = [], indices = []
  for (const { name, verts, faces } of surfaces) {
    if (name === 'glint') continue
    const base = points.length
    const part = ['eye', 'iris', 'pupil', 'nostril'].includes(name) ? 2 :
      name === 'hoof' || name === 'earInside' ? 3 : 0
    // Sink the small almond into the faceted skull along its own lateral
    // axis. A close-up eye is fitted to a much denser surface.
    if (part === 2) {
      const angle = turn * Math.PI / 180, sin = Math.sin(angle), cos = Math.cos(angle)
      const side = Math.sign(verts[0].p[2] * cos - (verts[0].p[0] - (pose.head[0] - 500) / 330) * sin)
      for (const { p } of verts) {
        const inset = side * (name === 'nostril' ? .004 : .011)
        p[0] += inset * sin
        p[2] -= inset * cos
      }
    }
    for (const { p, n, c, uv } of verts) {
      const blend = ['neck','barrel','shoulder','haunch'].includes(name) && p[1] > .76
      const muzzle = name === 'head' ? Math.min(1, Math.max(0, (uv[0] - 77) / 42)) : 0
      const value = c[0] * (1 - .54 * muzzle)
      points.push({ p, n, part, blend, normal: n, value })
    }
    for (const face of faces) for (const i of face) indices.push(base + i)
  }
  smooth(points)
  // Tapered locks. Use alternate strands as ribbons in different planes.
  for (const [i, { kind, p }] of strands.entries()) {
    if (i % 3 || !['mane', 'tail', 'forelock'].includes(kind)) continue
    const base = points.length
    for (let k = 0; k <= 7; k++) {
      const [x, y, z] = p[Math.round(k / 7 * (p.length - 1))]
      const w = (kind === 'forelock' ? .011 : .022) * (1 - k / 7)
      const a = i * 1.618, u = Math.cos(a), v = Math.sin(a)
      const n = [v, .15, -u]
      for (const side of [-1, 1]) {
        points.push({ p: [x + w * side * u, y, z + w * side * v], n, part: 1, value: 125 + i % 83 })
      }
      if (k) {
        const j = base + 2 * k
        indices.push(j - 2, j, j - 1, j, j + 1, j - 1)
      }
    }
  }
  if (points.length >= 65536) throw Error('Horse index overflow')
  // Vertex = xyz in tenths of a millimetre, snorm8 normal, part, value.
  const bytes = Buffer.alloc(8 + points.length * 11 + indices.length * 2)
  let at = bytes.writeUInt32LE(points.length)
  at = bytes.writeUInt32LE(indices.length, at)
  for (const { p, n, part, value } of points) {
    for (const f of p) at = bytes.writeInt16LE(Math.round(f * 10000), at)
    for (const f of n) at = bytes.writeInt8(Math.round(f * 127), at)
    bytes[at++] = part
    bytes[at++] = Math.min(255, Math.round(value))
  }
  for (const i of indices) at = bytes.writeUInt16LE(i, at)
  return bytes
}

export const fieldHorses = () => Buffer.concat([pack(poses[3]), pack(poses[2])])
if (import.meta.main ?? process.argv[1]?.endsWith('field.mjs')) writeFileSync('packages/waterfall-core/src/materials/horses.bin', fieldHorses())
