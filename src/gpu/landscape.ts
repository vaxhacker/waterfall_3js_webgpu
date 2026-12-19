import { IcosahedronGeometry, Vector3 } from 'three'
import { PIT } from '../sim/hearth'
import { regions, type Settings } from '../sim/settings'
import { LIP } from '../sim/dynamics'

type Vertex = [number, number, number]
const TAU = 2 * Math.PI
const up: Vertex = [0, 1, 0]
const power = (n: number, k: number) => Math.sign(n) * Math.abs(n) ** k

// The static scene is batched by visibility so the same vertices feed the
// sunlight, reflected-camera and main-camera passes.
export function landscape(s: Settings) {
  const area = regions.indexOf(s.region)
  const open = area === 1 || area === 3 || area === 4
  let seed = 736 + area * 16493
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const data = new Float32Array(27 * 1024 * 1024)
  let cursor = 0
  const templates = [1, 2, 4, 7].map((d) => new IcosahedronGeometry(1, d).getAttribute('position'))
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

  tri([-40, -2.4, -40], [-40, -2.4, 40], [40, -2.4, 40], 0, 1, up)
  tri([-40, -2.4, -40], [40, -2.4, 40], [40, -2.4, -40], 0, 1, up)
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
      const peak = area === 4 ? 2 + rand() * 12 : slope * h
      const radius = area === 4 ? 0.56 : 1 + rand() * 1.8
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
        (rand() - 0.5) * 0.28,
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
    rock(rand() * 13 - 7, -2.16 + rand() * 0.44, rand() * 15 - 3, r, r * 0.85, r, 0.78)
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
      const h = area === 2 ? 6.5 : 8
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
        rock(x, 8.2 + rand(), z, 2.6, 1 + rand() * 1.4, 2.45, 0.5, 6)
        rock(x, 6.3 + rand() * 1.4, z, 0.24 + rand() * 0.4, 0.5 + rand() * 1.4, 0.3, 0.72, 6)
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
  const solidCount = cursor / 8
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
  for (let i = 0; i < 220; i++) {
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
      const root: Vertex = [x + rand() * 0.4, y, z + rand() * 0.4]
      blade(root, u, 0.095 + rand() * 0.23, h, 0.009 + rand() * 0.011, 8 + chance, shade, 0.42)
      if (j % 8 === 0) {
        const r: Vertex = [root[0] + 0.17 * Math.cos(u), y + h, root[2] + 0.17 * Math.sin(u)]
        blade(root, u, 0.17, h, 0.009, 8 + chance, shade)
        for (let n = 0; n < 7; n++)
          blade(
            r,
            u + rand() * 2,
            0.12 + rand() * 0.15,
            0.14 + rand() * 0.27,
            0.014,
            9 + chance,
            shade,
            0.17,
            2,
          )
      }
    }
    if (i % 3 === 0) {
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
    if (i % 2 === 0) {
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
            [x + Math.cos(a + 0.28) * (f + 0.22), y + 0.28 - f * 0.53, z + Math.sin(a + 0.28) * (f + 0.22)],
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
  if (cursor > data.length) throw new RangeError('Landscape exceeds vertex budget')
  return { vertices: data.subarray(0, cursor), solidCount }
}
