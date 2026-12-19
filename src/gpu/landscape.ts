import type { Terrain } from '../sim/terrain'
import { detailed } from './field'
import { IcosahedronGeometry, Vector3 } from 'three'
import { station } from './station'
import { PIT } from '../sim/hearth'
import { regions, type Settings } from '../sim/settings'
import { LIP } from '../sim/dynamics'

interface Root {
  start: number
  end: number
  x: number
  y: number
  z: number
}
export function groundPlants(data: Float32Array, roots: Root[], terrain: Terrain) {
  for (const root of roots) {
    const y = terrain.at(root.x, root.z)
    const delta = (y > 0.04 ? y - 0.074 : -10) - root.y
    for (let i = root.start; i < root.end; i += 8) {
      const h = data[i + 1]! - root.y
      data[i + 1] = data[i + 1]! + delta
      if (Math.floor(data[i + 6]!) === 10) data[i + 4] = data[i + 4]! + delta
      data[i + 7] = data[i + 7]! * (0.35 + 0.65 * Math.min(1, Math.max(0, h * 2.2)))
    }
  }
}

type Vertex = [number, number, number]
const TAU = 2 * Math.PI
const up: Vertex = [0, 1, 0]
const power = (n: number, k: number) => Math.sign(n) * Math.abs(n) ** k

// The static scene is batched by visibility so the same vertices feed the
// sunlight, reflected-camera and main-camera passes.
export function landscape(s: Settings, preview = false, scratch?: Float32Array) {
  const block = s.look === 'Voxel' ? s.blockSize : 0
  const photo = detailed(s),
    ordinary = s.space === 'Gorge'
  const area = regions.indexOf(s.region)
  const roots: Root[] = []
  const dryFlat = area === 10 && s.flow === 0
  const open = area >= 6 || area === 1 || area === 3 || area === 4
  let seed = 736 + area * 16493
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  // Preview buffers are reused after synchronous GPU upload. Grow on demand
  // for densely planted or highly tessellated scenes.
  let data = scratch ?? new Float32Array((preview ? 4 : photo ? 24 : 32) * 1024 * 1024)
  let cursor = 0
  const templates = (preview ? [0, 1, 2, 3] : [1, 2, 4, 7]).map((d) =>
    new IcosahedronGeometry(1, d).getAttribute('position'),
  )
  const a = new Vector3(),
    b = new Vector3(),
    norm = new Vector3()
  let hempAnchor: Vertex = [0, 0, 0]
  function tri(v: Vertex, w: Vertex, u: Vertex, mat: number, shade: number, normal?: Vertex) {
    if (mat >= 10 && mat < 11) norm.fromArray(hempAnchor)
    else if (normal) norm.fromArray(normal)
    else {
      a.fromArray(w).sub(norm.fromArray(v))
      b.fromArray(u).sub(norm.fromArray(v))
      norm.crossVectors(a, b).normalize()
    }
    if (cursor + 24 > data.length) {
      const larger = new Float32Array(Math.max(24, data.length * 2))
      larger.set(data)
      data = larger
    }
    for (const vertex of [v, w, u]) {
      data[cursor++] = vertex[0]
      data[cursor++] = vertex[1]
      data[cursor++] = vertex[2]
      data[cursor++] = norm.x
      data[cursor++] = norm.y
      data[cursor++] = norm.z
      data[cursor++] = mat
      data[cursor++] = shade
    }
  }
  function rock(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    k = 0.55,
    mat = 0,
    tilt = (rand() - 0.5) * 0.6,
  ) {
    if (dryFlat && y > 1.4 && z < 0) return
    if (photo && mat === 4) return
    if (photo && mat === 5 && ordinary) return
    if (photo && mat === 0 && Math.abs(x) > 3.1 && z > -2 && z < 10.5 && y > 0.8 && y < 4 && rx < 2.1)
      return
    if (photo && mat === 0 && z > 2 && Math.abs(x) < 4.15 && y < 0.32 && y >= -0.12) return
    if (block && mat === 0) {
      const snap = (v: number) => block * Math.round(v / block)
      const x0 = snap(x - rx),
        x1 = Math.max(x0 + block, snap(x + rx)),
        z0 = snap(z - rz),
        z1 = Math.max(z0 + block, snap(z + rz))
      const lo = snap(y - ry),
        hi = Math.max(lo + block, snap(y + ry))
      const base: Vertex[] = [
        [x0, lo, z1],
        [x1, lo, z1],
        [x1, lo, z0],
        [x0, lo, z0],
      ]
      const roof = base.map(([u, , v]): Vertex => [u, hi, v])
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        tri(base[i]!, base[j]!, roof[j]!, 0, 0.78)
        tri(base[i]!, roof[j]!, roof[i]!, 0, 0.78)
      }
      tri(roof[0]!, roof[1]!, roof[2]!, 0, 1)
      tri(roof[0]!, roof[2]!, roof[3]!, 0, 1)
      return
    }
    const avg = Math.cbrt(rx * ry * rz)
    const pos = templates[avg < 0.19 ? 0 : avg < 0.6 || mat === 4 ? 1 : avg < 1.4 ? 2 : 3]!
    const s = rand() * 9,
      ca = Math.cos(tilt),
      sa = Math.sin(tilt)
    const shade = 0.56 + 0.72 * rand()
    const vertex = (i: number): Vertex => {
      const dx = pos.getX(i),
        dy = pos.getY(i),
        dz = pos.getZ(i)
      const noise =
        Math.sin(5 * dx + 3 * dy + s) * Math.cos(4 * dz + s) * 0.08 +
        0.05 * Math.sin(9 * dy + 8 * dz + 5 * dx + s) +
        0.025 * Math.cos(20 * dx - 12 * dy + s)
      const l = 1 + noise
      const X = rx * power(dx, k) * l,
        Y = ry * power(dy, k) * l,
        Z = rz * power(dz, k) * l
      return [x + ca * X + sa * Y, y + ca * Y - sa * X, z + Z + X * 0.09]
    }
    for (let i = 0; i < pos.count; i += 3) tri(vertex(i), vertex(i + 1), vertex(i + 2), mat, shade)
  }
  function pine(x: number, y: number, z: number, h: number, far: boolean) {
    const lean = h * (rand() - 0.5) * 0.14
    const w = (0.085 + rand() * 0.09) * h
    const shade = 0.5 + rand() * 0.85
    for (let i = 0; i < 4; i++) {
      const t = (i * Math.PI) / 2
      tri(
        [x + h * 0.018 * Math.cos(t), y, z + h * 0.018 * Math.sin(t)],
        [x + lean, y + h, z],
        [x - h * 0.018 * Math.sin(t), y, z + h * 0.018 * Math.cos(t)],
        2,
        shade,
        up,
      )
    }
    const branches = far ? 38 : 150
    for (let i = 0; i < branches; i++) {
      const f = 0.08 + (0.91 * i) / branches,
        t = i * 2.4 + rand(),
        ax = x + lean * f,
        ay = y + f * h
      const r = w * (1.1 - f) ** 0.74 * (0.5 + 0.65 * rand()),
        cos = Math.cos(t),
        sin = Math.sin(t)
      const tx = ax + r * cos,
        tz = z + r * sin,
        ty = ay - r * (0.06 + rand() * 0.63)
      const n: Vertex = [cos, 0.4, sin]
      tri([ax, ay + h * 0.05, z], [tx, ty, tz], [ax, ay - r * 0.45, z], 1, shade, n)
      const count = far ? 2 : 6
      for (let j = 0; j < count; j++) {
        const alpha = rand(),
          sign = j % 2 === 0 ? -1 : 1
        const dx = ax + cos * r * alpha,
          dz = z + sin * r * alpha,
          dy = ay + (ty - ay) * alpha
        const length = r * (0.28 + rand() * 0.31)
        tri(
          [dx, dy, dz],
          [
            dx + length * (cos + sin * sign),
            dy + length * (rand() - 0.65),
            dz + length * (sin - cos * sign),
          ],
          [dx + 0.3 * r * cos, dy - r * 0.21, dz + 0.3 * r * sin],
          1,
          shade * (0.7 + 0.5 * rand()),
          n,
        )
      }
    }
  }

  tri([-40, -s.depth, -40], [-40, -s.depth, 54], [40, -s.depth, 54], 0, 1, up)
  tri([-40, -s.depth, -40], [40, -s.depth, 54], [40, -s.depth, -40], 0, 1, up)
  // Close the simulation perimeter with sloping ground and a distant ridge.
  function ridge(angle: number, j: number): Vertex {
    const rx = s.basin * 0.5 * (0.73 + j * 0.064) + Math.max(0, j - 6) ** 1.34
    const x = Math.sin(angle) * rx,
      z = Math.cos(angle) * rx + (s.basin - 24) * 0.5
    const fold =
      Math.sin(0.43 * x + 0.19 * z) +
      Math.cos(0.52 * z - 0.17 * x) +
      Math.sin(0.25 * x + Math.cos(0.78 * z))
    const scree = 0.24 * Math.sin(2.56 * x + 0.92 * z) * Math.cos(z * 2.45)
    const ridges = 0.62 * Math.sin(0.16 * x + Math.cos(0.11 * z)) + 0.36 * Math.cos(0.26 * z + 0.2 * x)
    const rise = Math.max(0, j - 5)
    const y =
      j === 0
        ? -s.depth - 0.02
        : Math.min(1.2, (j - 2.35) * 0.88) + fold * 0.31 + scree + rise * (0.56 + ridges * 0.35)
    return [x, y, z]
  }
  for (let i = 0; i < 196; i++)
    for (let j = 0; j < 26; j++) {
      const a = (TAU * i) / 196,
        b = (TAU * (i + 1)) / 196
      const l = ridge(a, j),
        r = ridge(b, j),
        u = ridge(a, j + 1),
        v = ridge(b, j + 1)
      tri(l, u, v, 0, 0.8)
      tri(v, r, l, 0, 0.8)
    }
  // Fractured ledges and the river shelf.
  for (let i = 0; i < 10; i++) {
    const x = -6.4 + i * 1.17
    rock(x, 2.45, -5.7, 1.35, 3.26 + rand() * 0.38, 2.25, 0.31, 0, 0.04)
    rock(x, LIP - 0.75 - rand() * 0.23, -4.86, 1.05, 0.75, 1.62, 0.44, 0, 0.07)
  }
  for (let i = 0; i < 28; i++) {
    const x = rand() * 12 - 6.8
    const z = -2.95 - rand() * 0.65
    rock(x, rand() * 1.1 - 0.3, z, 0.55 + rand(), 0.55 + rand() * 1.25, 0.35 + rand() * 0.65)
  }
  const plants: Vertex[] = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 54; i++) {
      const z = rand() * 25 - 12
      const x = side * (6.4 + rand() * 4.5 + Math.sin(z * 0.56) * 1.1) - 0.6
      const h = (z < 0 ? 6.2 : 2.2) + rand() * 5 + Math.max(0, -z * 0.37)
      const slope = open ? Math.max(0.12, 0.45 - 0.04 * z) : area === 5 ? 0.6 : 1
      const peak =
        s.rockHeight * (area >= 6 ? 1.4 + 2.1 * rand() : area === 4 ? 2 + rand() * 12 : slope * h)
      const radius = s.rockWidth * (area === 4 ? 0.56 : 1 + rand() * 1.8)
      const lane = x * (open ? 1.2 : 1)
      rock(
        lane,
        peak / 2 - 1,
        z,
        radius,
        peak / 2 + 1,
        area === 4 ? 0.72 : 1.2 + rand(),
        area === 4 ? 0.28 : 0.42,
        0,
        (rand() - 0.5) * 0.28 + s.rockTilt * side * 0.45,
      )
      plants.push([lane, peak - 0.6, z])
    }
    for (let i = 0; i < 78; i++) {
      const z = rand() * 15 - 4
      const x = side * (4.8 + rand() * 2.4 + Math.sin(z * 0.67) * 0.8) - 0.55
      const r = rand() * 1.6 + 0.22
      const h = rand() * r * 1.35
      rock(x, h * 0.34 - 0.13, z, r, h, r * 0.86)
    }
    for (let i = 0; i < 95; i++) {
      const z = rand() * 12 - 2
      const x = side * (3 + rand() * 2 + Math.sin(z * 0.7)) - 0.6
      const r = rand() ** 3 * 0.56 + 0.06
      rock(x, -0.08, z, r, r * 0.72, r * 0.87, 0.69)
    }
  }
  for (let i = 0; i < 280; i++) {
    const r = 0.1 + rand() ** 2 * 0.58
    rock(rand() * 13 - 7, -s.depth + 0.24 + rand() * 0.44, rand() * 15 - 3, r, r * 0.85, r, 0.78)
  }
  // A lower buttress splits the curtain on the left.
  rock(-4.05, 1.05, -2.37, 1.38, 1.86, 1.1, 0.53)
  rock(2.15, 0.32, -1.72, 0.96, 1.07, 1.12, 0.62)
  rock(-3.8, 0.05, 6.7, 1.44, 0.76, 1.32)
  rock(3.35, 0.02, 5.95, 1.64, 0.91, 1.42)
  rock(-2.72, -0.1, 6.32, 0.65, 0.47, 0.65)
  rock(1.6, -0.09, 4.23, 0.73, 0.45, 0.54)

  for (let i = 0; i < 50; i++) {
    const t = (TAU * i) / 50,
      d = 32 + rand() * 24
    const h = 8 + rand() * 12 + Math.sin(t * 6) * 6
    rock(Math.cos(t) * d, h * 0.23, Math.sin(t) * d, 9, h * 0.8, 10, 0.83, 4)
  }
  for (let i = 0; i < 25; i++) {
    const r = rand() * 1.3 + 0.2
    rock(rand() * 25 - 12, 7 + rand() * 6, rand() * 18 - 12, r, r * 0.83, r, 0.6, 5)
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 60; j++) {
      const z = rand() * 9.2 - 7.5
      const x = side * (4.83 + rand() * 1.86) - 0.77
      const r = 0.35 + rand() * 1.14
      const y = rand() * (open ? 2.4 : 6.95)
      rock(x, y, z, r, 0.48 + rand(), r * 1.17, 0.5, 0, side * (rand() - 0.22))
      if (j % 3 === 0) plants.push([x, y + 0.55, z])
    }
  }
  rock(1.08, 4.86, -3.08, 0.65, 1.54, 0.54, 0.47)
  rock(-1.64, 6.22, -3.31, 0.37, 0.32, 0.54, 0.58)
  rock(-3.06, 3.1, -2.35, 0.82, 0.59, 1.12, 0.48)
  if (area === 2 || area === 3) {
    for (let i = 0; i < 95; i++) {
      const u = (i / 94) * Math.PI
      const h = area === 2 ? 7.6 * s.caveHeight : 8
      const z = area === 2 ? rand() * 7 - 0.7 : rand() * 2 - 2
      rock(
        -0.78 + Math.cos(u) * 6.8,
        Math.sin(u) * h + 1.35,
        z,
        0.8 + rand() * 1.8,
        0.68 + rand() * 1.35,
        1 + rand(),
        0.48,
        6,
      )
    }
    if (area === 2)
      for (let i = 0; i < 58; i++) {
        const x = rand() * 15 - 8,
          z = rand() * 9 + 1.9
        rock(x, 9.0 * s.caveHeight + rand(), z, 2.6, 1 + rand() * 1.4, 2.45, 0.5, 6)
        const length = 0.31 + rand() ** 3 * 1.8
        rock(x, 8.42 * s.caveHeight - length * 0.54, z, 0.17 + rand() * 0.33, length, 0.28, 0.85, 6, 0)
      }
  }
  // Outside the original channel extend the banks and close the far end.
  for (let z = 10.7; z < s.basin - 10; z += 1.36) {
    for (const side of [-1, 1]) {
      const width = 4.7 + 0.75 * Math.sin(z * 0.78)
      rock(side * width, -0.27, z, 1.45, 0.66 + rand() * 0.8, 1.62, 0.58)
      rock(side * (width + 2.2), 0.01, z, 2.6, 1.44 + rand() * 1.3, 2.55, 0.59)
    }
  }
  for (let i = -5; i <= 5; i++)
    rock(i * 1.25, -0.35, s.basin - 12.5 + rand(), 1.7, 1.16 + rand() * 0.82, 1.5, 0.59)
  if (s.altar) {
    // Stepped basalt dais in the shallows, with two carved uprights.
    const slab = (x: number, z: number, w: number, d: number, y: number, top: number) => {
      const base: Vertex[] = [
        [x - w, y, z + d],
        [x + w, y, z + d],
        [x + w, y, z - d],
        [x - w, y, z - d],
      ]
      const roof = base.map(([u, , v]): Vertex => [u, top, v])
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        tri(base[i]!, base[j]!, roof[j]!, 4, 0.67)
        tri(base[i]!, roof[j]!, roof[i]!, 4, 0.67)
      }
      tri(roof[0]!, roof[1]!, roof[2]!, 4, 0.92)
      tri(roof[0]!, roof[2]!, roof[3]!, 4, 0.92)
    }
    for (let i = 0; i < 3; i++) slab(-0.52, 3.14, 1.68 - i * 0.19, 1.28 - i * 0.18, -0.44, 0.1 + i * 0.14)
    slab(-0.52, 3.14, 1.08, 0.6, 0.38, 1.38)
    slab(-0.52, 3.14, 1.27, 0.78, 1.38, 1.56)
    for (const side of [-1, 1]) {
      slab(-0.52 + side * 1.32, 2.67, 0.134, 0.146, 0.24, 1.97)
      slab(-0.52 + side * 1.32, 2.67, 0.178, 0.197, 1.93, 2.05)
    }
  }
  const groveSeed = seed
  if (s.fire) {
    rock(PIT.x, -0.24, PIT.z, 1.12, 0.69, 1, 0.38, 0, 0)
    for (let i = 0; i < 13; i++) {
      const a = (TAU * i) / 13
      rock(PIT.x + Math.cos(a) * 0.65, 0.49, PIT.z + Math.sin(a) * 0.65, 0.23, 0.17, 0.2, 0.68)
    }
  }
  seed = groveSeed
  if (s.region === 'Power station') station(s, tri)
  if (s.region === 'Pyramids') {
    // Nested limestone courses, with an eroded lip on the outer rows.
    for (const [cx, z, size] of [
      [-6.8, -17, 13.7],
      [8.4, -13, 10.6],
      [1.9, -30, 17.5],
    ] as const) {
      const height = size * s.monumentHeight
      const x = cx * s.monumentSpacing
      const step = height / s.tiers
      const point = (level: number, corner: number, lift: number): Vertex => {
        const r = 0.78 * size * (1 - level / s.tiers)
        const a = Math.PI * 0.25 + corner * Math.PI * 0.5 + 0.32
        return [x + Math.SQRT2 * r * Math.cos(a), level * step + lift, z + Math.SQRT2 * r * Math.sin(a)]
      }
      for (let i = 0; i < s.tiers; i++)
        for (let face = 0; face < 4; face++) {
          const a = point(i, face, 0),
            b = point(i, face + 1, 0),
            c = point(i, face, step),
            d = point(i, face + 1, step)
          const e = point(i + 1, face, 0),
            f = point(i + 1, face + 1, 0)
          const shade = 0.88 + 0.14 * rand()
          tri(a, c, d, 6, shade)
          tri(a, d, b, 6, shade)
          tri(c, e, f, 6, shade)
          tri(c, f, d, 6, shade)
        }
    }
  }
  // Weathered drums, flutes, capitals and displaced lintels.
  if (area === 6) {
    function drum(x: number, y: number, z: number, rad: number, h: number, sides = 40, offset = 0) {
      function edge(k: number, top: number): Vertex {
        const t = (TAU * k) / sides + offset
        const r = rad * (1 - 0.045 * top) * (sides > 8 && k % 2 ? 0.935 : 1)
        return [x + r * Math.sin(t), y + top * h, z + r * Math.cos(t)]
      }
      for (let i = 0; i < sides; i++) {
        const l = edge(i, 0),
          r = edge(i + 1, 0),
          c = edge(i, 1),
          d = edge(i + 1, 1)
        const tone = 0.81 + rand() * 0.19
        tri(l, r, c, 6, tone)
        tri(c, r, d, 6, tone)
        tri([x, y + h, z], c, d, 6, tone, up)
        tri([x, y, z], r, l, 6, tone, [0, -1, 0])
      }
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const x = side * 3.84 - 0.68,
          z = 5.2 - j * 2.3
        const levels = j === 0 ? (side > 0 ? 2 : 4) : j === 1 ? 6 : 8
        drum(x, -0.4, z, 1.43, 1.19, 4, Math.PI * 0.25)
        drum(x, 0.79, z, 0.92, 0.16, 4, Math.PI * 0.25)
        drum(x, 0.95, z, 0.6, 0.21)
        for (let k = 0; k < levels; k++)
          drum(x + rand() * 0.058, 1.16 + k * 0.77, z, 0.51 - k * 0.016, 0.754)
        const y = 1.16 + 0.77 * levels
        drum(x, y, z, 0.59, 0.18)
        drum(x, y + 0.18, z, 0.96, 0.29, 4, Math.PI * 0.25)
        if (j > 1) rock(x, y + 0.73, z, 0.64, 0.28, 1.2, 0.145, 6, 0)
      }
      for (let j = 0; j < 5; j++)
        rock(side * (2.36 + j * 0.39) - 0.64, j * 0.18 - 0.12, 2.5, 0.32, 0.26, 1.94, 0.15, 6, 0)
    }
    for (let j = 0; j < 15; j++)
      rock(
        -0.68 + 3.94 * Math.cos((j * Math.PI) / 14),
        6.58 + 2.47 * Math.sin((j * Math.PI) / 14),
        -4.2,
        0.54,
        0.54,
        0.56,
        0.19,
        6,
        (j * Math.PI) / 14,
      )
  }
  const solidCount = cursor / 8
  if (!photo) {
    for (let i = 0; i < 115; i++) {
      const x = rand() * 39 - 19,
        z = -11 - rand() * 15
      pine(x, 4.7, z, rand() * 8 + 2, true)
    }
    for (const [x, y, z] of plants) pine(x, y, z, rand() * 5 + 1.4, z < -4 || Math.abs(x) > 8)
    for (let i = 0; i < 42; i++) {
      const x = rand() * 16 - 8
      pine(x, 5.4, -5.6 - rand() * 4, rand() * 3.8 + 1.1, false)
    }
    function fern(x: number, y: number, z: number, r: number) {
      for (let i = 0; i < 18; i++) {
        const t = i * 2.4,
          dx = Math.cos(t) * r,
          dz = Math.sin(t) * r,
          h = rand() * r * 0.65 + r * 0.32
        const shade = 0.64 + rand() * 0.7
        const curve = (f: number, side = 0): Vertex => [
          x + dx * f + dz * side,
          y + f * h * (2.6 - 2.1 * f),
          z + dz * f - dx * side,
        ]
        for (let j = 0; j < 9; j++) {
          const f = j * 0.11,
            w = 0.13 * (1 - f ** 2)
          tri(curve(f), curve(f + 0.15, w), curve(f + 0.14), 3, shade, up)
          tri(curve(f), curve(f + 0.15, -w), curve(f + 0.14), 3, shade, up)
        }
      }
    }
    for (let i = 0; i < 130; i++) {
      const x = (rand() < 0.5 ? -1 : 1) * (3.91 + rand()) - 0.77
      fern(x, rand() * 6.48, rand() * 4 - 3.6, rand() * 0.45 + 0.23)
    }
    for (let i = 0; i < 350; i++) {
      const side = rand() < 0.5 ? -1 : 1,
        z = rand() * 13 - 3
      fern(
        side * (4.1 + rand() * 2 + Math.sin(z * 0.67) * 0.6) - 0.4,
        rand() * 0.85 - 0.15,
        z,
        rand() * 0.7 + 0.25,
      )
    }
    fern(-3.55, 0.62, 6.66, 0.83)
    fern(3.16, 0.73, 5.85, 1.1)
  }
  // Fractional material IDs set the density threshold for a whole plant.
  // Hemp vertices store their root in the normal slot to scale around the soil.
  function blade(
    root: Vertex,
    angle: number,
    length: number,
    rise: number,
    width: number,
    mat: number,
    shade: number,
    droop = 0.2,
    segments = 3,
  ) {
    const c = Math.cos(angle),
      d = Math.sin(angle)
    const point = (t: number, side: number): Vertex => [
      root[0] + length * c * t - d * width * side,
      root[1] + rise * t + droop * t * (1 - t),
      root[2] + length * d * t + c * width * side,
    ]
    const n: Vertex = [c * 0.45, 0.85, d * 0.45]
    for (let j = 0; j < segments; j++) {
      const t = j / segments,
        u = (j + 1) / segments
      const a = j === 0 ? 0.12 : Math.sin(t * Math.PI) ** 0.74 * (j % 2 ? 1 : 0.75)
      const b = j === segments - 1 ? 0 : Math.sin(u * Math.PI) ** 0.74 * ((j + 1) % 2 ? 1 : 0.75)
      tri(point(t, -a), point(t, a), point(u, b), mat, shade, n)
      if (b > 0) tri(point(t, -a), point(u, b), point(u, -b), mat, shade, n)
    }
  }
  function stem(x: number, y: number, z: number, h: number, w: number, mat: number) {
    const t: Vertex = [x, y + h, z]
    tri([x - w, y, z], [x + w, y, z], t, mat, 0.8, [0, 0, 1])
    tri([x, y, z - w], [x, y, z + w], t, mat, 0.8, [1, 0, 0])
  }
  for (let i = 0; i < (photo ? 145 : 220); i++) {
    const side = i % 2 === 0 ? -1 : 1
    const z = rand() * 11.6 - 3.3,
      x = side * (3.76 + rand() * 1.35 + Math.sin(z * 0.65) * 0.53) - 0.57
    if (s.fire && Math.hypot(PIT.x - x, PIT.z - z) < 1.65) continue
    const y = rand() * 0.62 - 0.06
    const shade = 0.45 + rand(),
      chance = rand() * 0.95
    for (let j = 0; j < 23; j++) {
      const h = 0.38 + rand() * 0.87,
        u = rand() * TAU
      const start = cursor
      const root: Vertex = [x + rand() * 0.4, y, z + rand() * 0.4]
      blade(root, u, 0.095 + rand() * 0.23, h, 0.009 + rand() * 0.011, 8 + chance, shade, 0.42)
      if (j % 8 === 0) {
        const r: Vertex = [root[0] + 0.17 * Math.cos(u), y + h, root[2] + 0.17 * Math.sin(u)]
        blade(root, u, 0.17, h, 0.009, 8 + chance, shade)
        for (let n = 0; n < 7; n++) {
          const off = u + rand() * 2
          const len = 0.12 + rand() * 0.15
          const rise = 0.14 + rand() * 0.27
          if (photo) {
            // Fine paired awns follow a bowed central stalk.
            const t = n / 7
            const anchor: Vertex = [
              r[0] + 0.1 * t * Math.cos(u),
              r[1] + t * 0.245,
              r[2] + 0.1 * t * Math.sin(u),
            ]
            blade(anchor, u, 0.019, 0.04, 0.0038, 9 + chance, shade, 0.01, 2)
            for (const side of [-1, 1])
              blade(
                anchor,
                off + side * 1.6,
                len * 0.29 * (1 - t * 0.52),
                rise * 0.32,
                0.004,
                9 + chance,
                shade * (1 - 0.29 * t),
                0.042,
                3,
              )
          } else blade(r, off, len, rise, 0.014, 9 + chance, shade, 0.17, 2)
        }
      }
      if (photo) {
        const x = data[start]!,
          z = data[start + 2]!
        roots.push({
          x: x * (1 + (s.opening - 1) * Math.min(1, Math.max(0, (z - s.bankStart) / 6))),
          y,
          z,
          start,
          end: cursor,
        })
      }
    }
    if (!photo && i % 3 === 0) {
      const h = 0.58 + rand() * 1.2
      hempAnchor = [x, y, z]
      stem(x, y, z, h, 0.024, 10 + chance)
      for (let j = 0; j < 22; j++) {
        const t = j / 22,
          u = j * 2.4
        const r: Vertex = [x, y + h * (0.27 + t * 0.73), z]
        const reach = (1 - t) * 0.32
        blade(r, u, reach, 0.075, 0.009, 10 + chance, 0.65, 0.05)
        const base: Vertex = [x + reach * Math.cos(u), r[1] + 0.075, z + reach * Math.sin(u)]
        for (let k = -3; k <= 3; k++) {
          const len = (1 - Math.abs(k) * 0.17) * (0.21 + rand() * 0.19)
          blade(
            base,
            u + k * 0.47,
            len,
            -len * 0.23,
            0.027,
            10 + chance,
            shade * (0.77 + rand() * 0.56),
            0.26,
            7,
          )
        }
      }
    }
    if (!photo && i % 2 === 0) {
      const h = 0.8 + rand() * 1.48
      stem(x, y, z, h, 0.035, 7 + chance)
      for (let j = 0; j < 80; j++) {
        const a = rand() * TAU,
          f = rand()
        const r: Vertex = [
          x + Math.cos(a) * f * 0.64,
          y + h - rand() * h * 0.68,
          z + Math.sin(a) * f * 0.64,
        ]
        blade(r, a + rand(), 0.12 + rand() * 0.25, rand() * 0.25 - 0.08, 0.06, 7 + chance, shade, 0.31)
      }
    }
  }
  if (!photo || area === 5) {
    // Two crossed, tapered faces per branch keep the silhouette from any azimuth.
    function branch(from: Vertex, to: Vertex, radius: number, mat: number) {
      for (const offset of [
        [radius, 0, 0],
        [0, radius * 0.65, radius],
      ] as Vertex[]) {
        const edge = (p: Vertex, w: number): Vertex => [
          p[0] + offset[0] * w,
          p[1] + offset[1] * w,
          p[2] + offset[2] * w,
        ]
        tri(edge(from, -1), edge(from, 1), edge(to, 0.37), mat, 0.8)
        tri(edge(from, -1), edge(to, 0.37), edge(to, -0.37), mat, 0.8)
      }
    }
    // Maple sprays frame the falls and catch backlight. Bamboo uses segmented stems.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 20; i++) {
        const z = rand() * 7 - 4.2,
          x = side * (3.71 + rand() * 1.58) - 0.73,
          y = rand() * 4.65 + 2.13
        if (area === 5) {
          stem(x, 0, z, y + 4, 0.086, 11.01)
          for (let j = 0; j < 13; j++) {
            const r: Vertex = [x, j * 0.67, z]
            for (let l = 0; l < 8; l++)
              blade(r, rand() * TAU, rand() * 0.7, rand() * 0.45, 0.054, 11.01, 0.81, 0.66)
          }
        }
        if (photo) continue
        const k = 7 + rand() * 0.94
        const bark = k + 5
        const fork: Vertex = [x + side * 0.55, y - 0.73, z - 0.36]
        const crown: Vertex = [x, y - 0.18, z]
        branch([x + side * 1.24, 0, z - 1.1], fork, 0.087, bark)
        branch(fork, crown, 0.044, bark)
        for (let j = 0; j < 12; j++) {
          const a = j * 2.4
          const end: Vertex = [
            x + 1.04 * Math.cos(a),
            y - 0.31 + Math.sin(j * 1.7) * 0.14,
            z + 1.14 * Math.sin(a),
          ]
          branch(crown, end, 0.021, bark)
          for (let m = 1; m < 4; m++) {
            const f = m * 0.24
            branch(
              [x + (end[0] - x) * f, y - 0.2, z + (end[2] - z) * f],
              [
                x + Math.cos(a + 0.28) * (f + 0.22),
                y + 0.28 - f * 0.53,
                z + Math.sin(a + 0.28) * (f + 0.22),
              ],
              0.007,
              bark,
            )
          }
        }
        for (let j = 0; j < 260; j++) {
          const u = rand() * TAU,
            f = Math.sqrt(rand())
          const r: Vertex = [
            x + Math.cos(u) * f * 1.15,
            y + rand() * 0.51 - f * 0.66,
            z + Math.sin(u) * f * 1.33,
          ]
          blade(
            r,
            u + rand(),
            0.114 + rand() * 0.17,
            rand() * 0.21 - 0.17,
            0.068,
            k,
            0.47 + rand() * 0.81,
            0.17,
            2,
          )
        }
      }
    }
  }
  // Widen the foreground gradually, keeping the fire pit fixed in world space.
  for (let i = (2 + 196 * 26 * 2) * 24; i < cursor; i += 8) {
    const x = data[i]!,
      z = data[i + 2]!
    if (Math.abs(x) > 35 || (s.fire && Math.hypot(x - PIT.x, z - PIT.z) < 1.5)) continue
    const spread = 1 + (s.opening - 1) * Math.min(1, Math.max(0, (z - s.bankStart) / 6))
    data[i] = x * spread
    if (Math.floor(data[i + 6]!) === 10) data[i + 3] = data[i + 3]! * spread
  }
  // The viewer can inspect the long, serrated fan leaves at the pool edge.
  if (photo) {
    for (let i = 0; i < (preview ? 11 : 38); i++) {
      const sign = i % 2 === 0 ? -1 : 1
      const z = i < 4 ? 6.32 + i * 0.27 : rand() * 9 - 2
      const x = i < 4 ? (sign < 0 ? -3.92 : 2.85) + 0.25 * rand() : sign * (3.27 + rand() * 0.92) - 0.51
      if (s.fire && Math.hypot(x - PIT.x, z - PIT.z) < 2) continue
      const y = i < 4 ? 0.43 : 0.04 + rand() * 0.51
      const mat = 10 + (i < 4 ? i * 0.11 + 0.02 : rand())
      const h = i < 4 ? 1.55 + rand() * 0.35 : 0.92 + rand() * 0.89
      const start = cursor
      hempAnchor = [x, y, z]
      stem(x, y, z, h, 0.015, mat)
      const offset = rand() * TAU
      for (let j = 0; j < (preview ? 16 : 28); j++) {
        const t = j / 28,
          u = offset + j * 2.4
        const r: Vertex = [x, y + h * (0.19 + t * 0.81), z]
        const reach = 0.13 + (1 - t) * 0.31
        const lift = 0.05 + rand() * 0.14
        blade(r, u, reach, lift, 0.005, mat, 0.6, 0.06)
        const base: Vertex = [x + reach * Math.cos(u), r[1] + lift, z + reach * Math.sin(u)]
        const len = (0.25 + rand() * 0.22) * (1.3 - 0.48 * t)
        for (let k = -3; k <= 3; k++) {
          const scale = 1 - Math.abs(k) * 0.192
          blade(
            base,
            u + k * 0.41,
            len * scale,
            len * scale * (t * 0.54 - 0.47),
            0.025 * scale,
            mat,
            0.54 + rand() * 0.53,
            0.34,
            preview ? 4 : 12,
          )
        }
      }
      roots.push({ x, y, z, start, end: cursor })
    }
  }
  return { vertices: data.subarray(0, cursor), solidCount, roots }
}
