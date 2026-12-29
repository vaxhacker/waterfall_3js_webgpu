import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Finish, Point, Triangle } from '@waterfallsim/studio/graphics/architecture'
import { unit } from '@waterfallsim/studio/graphics/machine-kit'

const tau = 2 * Math.PI
export const bell = (u: number) => Math.exp(-u * u)
export const bevel = (x: number, power: number) => Math.sign(x) * Math.abs(x) ** power
export function smooth(low: number, high: number, value: number) {
  const u = Math.min(1, Math.max(0, (value - low) / (high - low)))
  return u * u * (3 - 2 * u)
}

export type Carving = (x: number, y: number, z: number, finish?: number) => Vertex

export const bone = 220

// Local coordinates are centred between the upper teeth, with +Z
// pointing over the pool. Use the same transform for the drip outlets.
export function carving(s: Settings): Carving {
  const size = s.maskScale
  const w = size * s.maskWidth
  const h = size * (0.74 + 0.26 * s.maskCrane)
  return (x, y, z, finish = bone) => ({
    p: [s.maskX + w * x, s.maskY + h * y, s.maskZ + size * z],
    n: [0, 0, 0],
    finish,
  })
}

interface Vertex {
  p: Point
  n: Point
  finish: number
}

/** Join the two poles of a closed ring surface. Compute both tangents on
 * the displaced surface so a carved socket or a crooked fang casts and
 * receives light with the same silhouette in the pool and on the bank. */
export function loft(
  tri: Triangle<Finish>,
  count: number,
  rows: number,
  ring: (t: number) => (u: number) => Vertex,
  mode: 'vertical' | 'face' | 'shaft' = 'vertical',
) {
  const angles = Array.from({ length: count }, (_, i) => {
    const a = (tau * i) / count
    return mode === 'face' ? a - 0.62 * Math.sin(a) : a
  })
  const points = Array.from({ length: rows + 1 }, (_, j) => {
    const sample = ring(j / rows)
    if (j > 0 && j < rows) return angles.map(sample)
    const pole = sample(0)
    pole.n[1] = j === 0 ? -1 : 1
    return Array<Vertex>(count).fill(pole)
  })
  function vertexAt(row: number, index: number) {
    const vertex = points[row]?.[index]
    if (!vertex) throw new RangeError('Spillway vertex outside the sampled rings')
    return vertex
  }
  for (let j = 1; j < rows; j++) {
    for (let i = 0; i < count; i++) {
      const v = vertexAt(j, i)
      const a = vertexAt(j, (i + count - 1) % count).p,
        b = vertexAt(j, (i + 1) % count).p
      const c = vertexAt(j - 1, i).p,
        d = vertexAt(j + 1, i).p
      const x = b[0] - a[0],
        y = b[1] - a[1],
        z = b[2] - a[2]
      const dx = d[0] - c[0],
        dy = d[1] - c[1],
        dz = d[2] - c[2]
      const nx = y * dz - z * dy,
        ny = z * dx - x * dz,
        nz = x * dy - y * dx
      const norm = Math.sqrt(nx * nx + ny * ny + nz * nz)
      v.n[0] = nx / norm
      v.n[1] = ny / norm
      v.n[2] = nz / norm
    }
  }
  if (mode === 'shaft') {
    // A bent shaft can end at any angle. Use the ring one step in
    // to estimate the outward normal at each pole in world space.
    for (const j of [0, rows]) {
      const pole = vertexAt(j, 0)
      const rim = j ? rows - 1 : 1
      const n: Point = [0, 0, 0]
      for (let i = 0; i < count; i++) {
        const { p } = vertexAt(rim, i)
        n[0] += pole.p[0] - p[0]
        n[1] += pole.p[1] - p[1]
        n[2] += pole.p[2] - p[2]
      }
      pole.n = unit(n)
    }
  }
  function chord(a: Vertex, b: Vertex) {
    return (a.p[0] - b.p[0]) ** 2 + (a.p[1] - b.p[1]) ** 2 + (a.p[2] - b.p[2]) ** 2
  }
  function facet(a: Vertex, b: Vertex, c: Vertex) {
    const finish: Finish =
      a.finish === b.finish && a.finish === c.finish ? a.finish : [a.finish, b.finish, c.finish]
    tri(a.p, b.p, c.p, 5.125, finish, a.n, b.n, c.n)
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < count; i++) {
      const right = (i + 1) % count
      const a = vertexAt(j, i),
        b = vertexAt(j, right),
        c = vertexAt(j + 1, right),
        d = vertexAt(j + 1, i)
      // Follow the shorter diagonal around an undercut so both
      // triangles stay close to the actual surface at preview density.
      if (j === 0) facet(b, c, d)
      else if (j === rows - 1) facet(a, b, d)
      else if (chord(a, c) < chord(b, d)) {
        facet(a, b, c)
        facet(a, c, d)
      } else {
        facet(a, b, d)
        facet(b, c, d)
      }
    }
  }
}
