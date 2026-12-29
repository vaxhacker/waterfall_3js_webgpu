import type { Slab } from '@waterfallsim/studio/scene/monolith'
import type { Settings } from '@waterfallsim/studio/scene/settings'

import { sculpt, type Sculpture } from '@waterfallsim/studio/graphics/altar-sculpt'
import { chacmool } from '@waterfallsim/studio/graphics/altar-chacmool'
import { grove } from '@waterfallsim/studio/graphics/altar-grove'
import { coven } from '@waterfallsim/studio/graphics/altar-coven'
import { yemaya } from '@waterfallsim/studio/graphics/altar-yemaya'

const offerings: Partial<Record<Settings['altarForm'], (kit: Sculpture) => void>> = {
  'Chac Mool': chacmool,
  'Sacred grove': grove,
  'Moon chalice': coven,
  Sopera: yemaya,
}

export type AltarVertex = [number, number, number]
type Vertex = AltarVertex
export type AltarFace = (
  a: Vertex,
  b: Vertex,
  c: Vertex,
  material: number,
  shade: number,
  na?: Vertex,
  nb?: Vertex,
  nc?: Vertex,
) => void
type Course = [y: number, halfWidth: number, halfDepth: number, tone: number]

// Both the pool and the studio use these solids. A tone above 0.845 picks
// out the edges that take gold leaf. Keep the engraving plane at Z = 3.74.
export function altarMesh(s: Pick<Settings, 'altarForm' | 'depth'> & Slab, tri: AltarFace) {
  const cx = -0.52,
    cz = 3.14
  function quad(a: Vertex, b: Vertex, c: Vertex, d: Vertex, tone: number) {
    tri(a, b, c, 4, tone)
    tri(a, c, d, 4, tone)
  }

  // Sweep one continuous moulding from foot to cap. A horizontal return
  // between two courses costs no more than a bevel, with no hidden slabs.
  function moulding(x: number, z: number, cut: number, courses: Course[]) {
    let previous: Vertex[] = []
    for (const [index, [y, w, d, tone]] of courses.entries()) {
      const k = Math.min(cut, w * 0.52, d * 0.52)
      const rim: Vertex[] = k
        ? [
            [x - w + k, y, z + d],
            [x + w - k, y, z + d],
            [x + w, y, z + d - k],
            [x + w, y, z - d + k],
            [x + w - k, y, z - d],
            [x - w + k, y, z - d],
            [x - w, y, z - d + k],
            [x - w, y, z + d - k],
          ]
        : [
            [x - w, y, z + d],
            [x + w, y, z + d],
            [x + w, y, z - d],
            [x - w, y, z - d],
          ]
      for (const [i, a] of rim.entries()) {
        const j = (i + 1) % rim.length
        const b = rim[j],
          u = previous[i],
          v = previous[j]
        if (!b) continue
        if (u && v) quad(u, v, b, a, tone)
        else tri([x, y, z], b, a, 4, tone)
        if (index === courses.length - 1) tri([x, y, z], a, b, 4, 0.8)
      }
      previous = rim
    }
  }

  function facets(a: Vertex, b: Vertex, c: Vertex, d: Vertex, peak: Vertex, tone: number) {
    tri(a, b, peak, 4, tone)
    tri(b, c, peak, 4, tone)
    tri(c, d, peak, 4, tone)
    tri(d, a, peak, 4, tone)
  }

  // Carved lozenges with a narrow raised fillet around a second, deeper cut.
  function lozenge(x: number, y: number, z: number, w: number, h: number, rise: number, side = 0) {
    const at = (u: number, v: number, t: number): Vertex =>
      side ? [x + side * t * rise, y + v * h, z - side * u * w] : [x + u * w, y + v * h, z + t * rise]
    const top = at(0, 1, 0),
      left = at(-1, 0, 0),
      foot = at(0, -1, 0),
      right = at(1, 0, 0)
    const a = at(0, 0.74, 0.55),
      b = at(-0.74, 0, 0.55),
      c = at(0, -0.74, 0.55),
      d = at(0.74, 0, 0.55)
    quad(top, left, b, a, 0.99)
    quad(left, foot, c, b, 0.99)
    quad(foot, right, d, c, 0.99)
    quad(right, top, a, d, 0.99)
    facets(a, b, c, d, at(0, 0, 1), 0.73)
  }

  function lance(post: number, foot: number, z: number, w: number, h: number) {
    const course = (v: number, scale: number, tone: number): Course => [
      foot + v * h,
      w * scale,
      w * scale,
      tone,
    ]
    moulding(post, z, w * 0.52, [
      course(0, 0.85, 0.55),
      course(0.076, 0.85, 0.6),
      course(0.12, 0.72, 0.94),
      course(0.318, 0.56, 0.74),
      course(0.393, 0.88, 0.55),
      course(0.44, 0.88, 0.94),
      course(0.496, 0.57, 0.81),
      course(0.544, 0.57, 0.55),
      course(0.663, 0.79, 0.97),
      course(0.736, 0.69, 0.78),
      course(0.91, 0.29, 0.72),
      course(1, 0.025, 1),
    ])
    lozenge(post, foot + 0.22 * h, z + w * 0.54, w * 0.367, h * 0.18, w * 0.62)
    // Four flared petals around the throat of each lance.
    for (let i = 0; i < 4; i++) {
      const sin = Math.sin((i * Math.PI) / 2),
        cos = Math.cos((i * Math.PI) / 2)
      const petal = (r: number, u: number, v: number): Vertex => [
        post + w * (r * sin + u * cos),
        foot + v * h,
        z + w * (r * cos - u * sin),
      ]
      const a = petal(0.55, 0, 0.33),
        b = petal(0.869, 0.299, 0.5)
      const c = petal(1.14, 0, 0.699),
        d = petal(0.869, -0.299, 0.5)
      facets(a, b, c, d, petal(1.085, 0, 0.51), 0.95)
      facets(a, d, c, b, petal(0.542, 0, 0.51), 0.74)
    }
  }

  if (s.altarForm === 'Monolith') {
    const a = (s.slabYaw * Math.PI) / 180,
      c = Math.cos(a),
      t = Math.sin(a)
    const turn = ([x, y, z]: Vertex): Vertex => [
      cx + (x - cx) * c - (z - cz) * t,
      y,
      cz + (x - cx) * t + (z - cz) * c,
    ]
    const w = s.slabWidth / 2,
      d = s.slabDepth / 2,
      b = s.slabBevel
    const low = 0.24 + s.slabLift,
      high = low + s.slabHeight
    const kit = sculpt((p, q, r, m, shade) => tri(turn(p), turn(q), turn(r), m, shade))
    const cut = Math.min(b, d * 0.35)
    kit.pier(0, 0, cut, [
      [low, w - cut, d - cut, 0.94],
      [low + cut, w, d, 0.9],
      [high - cut, w, d, 0.65],
      [high, w - cut, d - cut, 0.94],
    ])
    return
  }
  const offering = offerings[s.altarForm]
  // Black sabbath uses the same stone table with nothing on the coping.
  if (offering || s.altarForm === 'Black star') {
    // Three rough-cut courses. The unbroken front is wide enough for the
    // original engraving at full scale. Raise the foot clear of the bank.
    const broad = s.altarForm === 'Chac Mool'
    const gate = s.altarForm === 'Sacred grove'
    const width = broad ? 1.29 : gate ? 1.18 : 1.04
    const w = width - 0.12
    const kit = sculpt(tri)
    kit.pier(0, 0, 0.115, [
      [-s.depth - 0.2, 1.34, 0.94, 0.5],
      [0.332, 1.34, 0.94, 0.55],
      [0.375, 1.294, 0.9, 0.8],
    ])
    kit.pier(0, 0, 0.068, [
      [0.37, w - 0.05, 0.53, 0.47],
      [0.389, w - 0.05, 0.53, 0.49],
      [0.408, w, 0.6, 0.66],
      [1.33, w, 0.6, 0.74],
      [1.36, w - 0.05, 0.54, 0.59],
      [1.41, w - 0.05, 0.54, 0.39],
    ])
    kit.pier(0, 0, 0.082, [
      [1.39, width - 0.05, 0.673, 0.46],
      [1.421, width, 0.72, 0.57],
      [1.52, width, 0.72, 0.72],
      [1.56, width - 0.043, 0.68, 0.91],
    ])
    return offering?.(kit)
  }

  // The two lit bands sit on the vertical faces at y = 0.35 and 1.424.
  moulding(cx, cz, 0.12, [
    [-s.depth - 0.2, 1.34, 0.94, 0.55],
    [0.226, 1.34, 0.94, 0.65],
    [0.28, 1.29, 0.89, 0.88],
    [0.28, 1.21, 0.81, 0.77],
    [0.368, 1.21, 0.81, 0.61],
    [0.41, 1.165, 0.765, 0.96],
    [0.41, 1.03, 0.6, 0.77],
    [1.33, 1.03, 0.6, 0.69],
    [1.36, 1.11, 0.66, 0.53],
    [1.4, 1.11, 0.66, 0.91],
    [1.4, 1.22, 0.74, 0.48],
    [1.505, 1.22, 0.74, 0.67],
    [1.56, 1.165, 0.685, 0.99],
  ])
  const stepped = s.altarForm === 'Stepped'
  const spires = s.altarForm === 'Twin spires'
  const arch = s.altarForm === 'Moon arch'
  for (const side of [-1, 1]) {
    const panel = cx + side * 0.694
    lozenge(panel, 0.87, 3.737, 0.151, 0.344, 0.105)
    lozenge(cx + side * 1.027, 0.87, cz, 0.395, 0.404, 0.1, side)
    // Four cut leaves frame the long diamond without touching the seal.
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const at = (x: number, y: number, z = 0): Vertex => [panel + u * x, 0.87 + v * y, 3.737 + z]
        const a = at(0.018, 0.392),
          b = at(0.188, 0.307),
          c = at(0.192, 0.045),
          d = at(0.107, 0.24)
        facets(a, u * v > 0 ? d : b, c, u * v > 0 ? b : d, at(0.145, 0.298, 0.064), 0.81)
      }
    const x = cx + side * 1.106
    if (stepped) {
      moulding(x, 2.59, 0, [
        [0.27, 0.187, 0.187, 0.6],
        [0.458, 0.187, 0.187, 0.66],
        [0.53, 0.125, 0.125, 0.95],
        [1.712, 0.125, 0.125, 0.71],
        [1.802, 0.186, 0.186, 0.5],
        [1.883, 0.186, 0.186, 0.91],
        [1.911, 0.136, 0.136, 0.76],
        [1.965, 0.136, 0.136, 0.61],
        [2.05, 0.064, 0.064, 0.99],
      ])
      continue
    }
    // Slender pilasters under the overhang and the two piers behind it.
    moulding(cx + side * 0.94, 3.715, 0.043, [
      [0.41, 0.084, 0.117, 0.61],
      [0.502, 0.084, 0.117, 0.93],
      [0.567, 0.051, 0.078, 0.76],
      [1.166, 0.051, 0.078, 0.72],
      [1.242, 0.084, 0.117, 0.55],
      [1.405, 0.084, 0.117, 0.98],
    ])
    moulding(x, 2.56, 0.083, [
      [0.26, 0.241, 0.246, 0.53],
      [0.468, 0.241, 0.246, 0.63],
      [0.545, 0.188, 0.193, 0.96],
      [0.627, 0.188, 0.193, 0.64],
      [0.662, 0.15, 0.168, 0.93],
      [1.584, 0.15, 0.168, 0.76],
      [1.695, 0.234, 0.223, 0.53],
      [1.755, 0.234, 0.223, 0.96],
      [1.79, 0.22, 0.216, 0.81],
    ])
    if (spires) {
      // Mount the smaller pair forward on the table.
      lance(x, 1.782, 2.56, 0.216, 1.368)
      lance(cx + side * 0.61, 1.543, 2.704, 0.161, 0.874)
    } else if (!arch) {
      moulding(x, 2.56, 0.088, [
        [1.785, 0.161, 0.165, 0.57],
        [1.841, 0.161, 0.165, 0.68],
        [1.9, 0.134, 0.143, 0.91],
        [2.462, 0.134, 0.143, 0.71],
        [2.574, 0.231, 0.207, 0.55],
        [2.671, 0.231, 0.207, 0.97],
      ])
      lozenge(x, 2.18, 2.684, 0.079, 0.284, 0.074)
    }
  }
  if (stepped || spires) return

  // Each radial block shares its rear edges with its neighbours. Set the
  // face in from all four sides to cut actual V joints across the arch.
  const center = arch ? 1.782 : 2.119
  const inner = arch ? 0.925 : 0.291,
    outer = arch ? 1.268 : 0.465
  const count = arch ? 19 : 24
  const step = (Math.PI * (arch ? 1 : 2)) / count
  const radial = (a: number, r: number, z: number): Vertex => [
    cx + Math.cos(a) * r,
    center + Math.sin(a) * r,
    z,
  ]
  for (let i = 0; i < count; i++) {
    const u = step * (arch ? i : i + 0.5),
      v = u + step
    const a = radial(u, inner, 2.71),
      b = radial(u, outer, 2.71)
    const c = radial(v, outer, 2.71),
      d = radial(v, inner, 2.71)
    const e = radial(u, inner, 2.391),
      f = radial(u, outer, 2.391)
    const g = radial(v, outer, 2.391),
      h = radial(v, inner, 2.391)
    quad(e, h, g, f, 0.7)
    quad(f, g, c, b, 0.8)
    quad(h, e, a, d, 0.54)
    const bevel = arch ? 0.038 : 0.024
    const left = u + step * 0.094,
      right = v - step * 0.094
    const p = radial(left, inner + bevel, 2.748),
      q = radial(left, outer - bevel, 2.748)
    const r = radial(right, outer - bevel, 2.748),
      t = radial(right, inner + bevel, 2.748)
    quad(a, b, q, p, 0.62)
    quad(b, c, r, q, 0.99)
    quad(c, d, t, r, 0.62)
    quad(d, a, p, t, 0.93)
    if (i % 2) facets(p, q, r, t, radial((u + v) / 2, (inner + outer) / 2, 2.817), 0.81)
    else quad(p, q, r, t, 0.71)
    if (arch) {
      // One unbroken bead across the dressed outer corners.
      const bead = (a: number) => radial(a, outer - 0.018, 2.778)
      quad(radial(u, outer - 0.048, 2.701), bead(u), bead(v), radial(v, outer - 0.048, 2.701), 0.91)
      quad(bead(u), radial(u, outer, 2.705), radial(v, outer, 2.705), bead(v), 0.94)
    }
  }
  if (!arch) {
    // The two pole rays key the open sun wheel into the lintel and table.
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8
      const length = i % 2 ? 0.593 : 0.848 - 0.221 * Math.sin(angle) ** 2
      const a = radial(angle, 0.331, 2.56),
        b = radial(angle - 0.148, 0.492, 2.56)
      const c = radial(angle, length, 2.56),
        d = radial(angle + 0.148, 0.492, 2.56)
      facets(a, b, c, d, radial(angle, 0.472, 2.859), 0.96)
      facets(a, d, c, b, radial(angle, 0.472, 2.323), 0.78)
    }
    moulding(cx, 2.56, 0.067, [
      [2.654, 1.284, 0.204, 0.55],
      [2.706, 1.368, 0.253, 0.5],
      [2.806, 1.368, 0.253, 0.68],
      [2.863, 1.304, 0.189, 0.96],
      [2.863, 0.815, 0.18, 0.78],
      [3.01, 0.405, 0.152, 0.69],
      [3.046, 0.371, 0.124, 0.97],
    ])
    for (let i = -6; i <= 6; i++) {
      const x = cx + i * 0.196
      if (i % 2) lozenge(x, 2.755, 2.81, 0.123, 0.049, 0.048)
      else
        facets(
          [x, 2.791, 2.81],
          [x - 0.062, 2.755, 2.81],
          [x, 2.719, 2.81],
          [x + 0.062, 2.755, 2.81],
          [x, 2.755, 2.847],
          0.91,
        )
    }
    // Radiating cuts follow the splay of the shallow pediment.
    for (let i = -4; i <= 4; i++) {
      const a: Vertex = [cx + i * 0.131, 2.867, 2.736]
      const b: Vertex = [cx + i * 0.105 + 0.047, 2.942, 2.72]
      const c: Vertex = [cx + i * 0.078, 3.008, 2.706]
      const d: Vertex = [cx + i * 0.105 - 0.047, 2.942, 2.72]
      facets(a, b, c, d, [cx + i * 0.105, 2.938, 2.767], i % 2 ? 0.91 : 0.79)
    }
    return
  }

  moulding(cx, 2.56, 0.048, [
    [2.643, 0.106, 0.239, 0.6],
    [3.034, 0.156, 0.239, 0.72],
    [3.074, 0.19, 0.264, 0.55],
    [3.133, 0.139, 0.207, 0.97],
  ])
  lozenge(cx, 2.854, 2.786, 0.094, 0.193, 0.088)

  // The crescent meets the soffit at both horns. Loft a raised arris
  // between two arcs of different radii, then return around the back.
  function moon(t: number) {
    const arc = (angle: number, radius: number, y: number): Vertex => [
      cx + radius * Math.sin(t * angle),
      y - radius * Math.cos(t * angle),
      2.624,
    ]
    const a = arc(2.348, 0.48, 2.356),
      b = arc(1.953, 0.328, 2.563)
    const ridge: Vertex = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 2.753 - 0.09 * t * t]
    const hollow: Vertex = [b[0], b[1], 2.464],
      back: Vertex = [a[0], a[1], 2.464]
    return { a, ridge, b, hollow, back }
  }
  let prev = moon(-1)
  for (let i = 1; i <= 24; i++) {
    const next = moon(i / 12 - 1)
    quad(prev.a, next.a, next.ridge, prev.ridge, 0.97)
    quad(prev.ridge, next.ridge, next.b, prev.b, 0.77)
    quad(prev.b, next.b, next.hollow, prev.hollow, 0.82)
    quad(prev.hollow, next.hollow, next.back, prev.back, 0.7)
    quad(prev.back, next.back, next.a, prev.a, 0.57)
    prev = next
  }
  // A pierced gap between the two horns frames a star hung from the key.
  const ray = (i: number): Vertex => {
    const angle = (i * Math.PI) / 8
    const r = i % 2 ? 0.059 : i % 4 ? 0.126 : 0.217
    return [cx + Math.cos(angle) * r, 2.466 + Math.sin(angle) * r, 2.561]
  }
  for (let i = 0; i < 16; i++) {
    tri(ray(i), ray(i + 1), [cx, 2.466, 2.728], 4, 0.99)
    tri(ray(i + 1), ray(i), [cx, 2.466, 2.422], 4, 0.82)
  }
}
