import { IcosahedronGeometry, Vector3 } from 'three'
import { LIP } from '../sim/dynamics'

type Vertex = [number, number, number]
const TAU = 2 * Math.PI
const up: Vertex = [0, 1, 0]
const power = (n: number, k: number) => Math.sign(n) * Math.abs(n) ** k

// The static scene is batched by visibility so the same vertices feed the
// sunlight, reflected-camera and main-camera passes.
export function landscape() {
  let seed = 736
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const data = new Float32Array(16 * 1024 * 1024)
  let cursor = 0
  const templates = [1, 2, 4, 7].map((d) => new IcosahedronGeometry(1, d).getAttribute('position'))
  const a = new Vector3(),
    b = new Vector3(),
    norm = new Vector3()
  function tri(v: Vertex, w: Vertex, u: Vertex, mat: number, shade: number, normal?: Vertex) {
    if (normal) norm.fromArray(normal)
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
      rock(x, h / 2 - 1, z, 1 + rand() * 1.8, h / 2 + 1, 1.2 + rand(), 0.37, 0, (rand() - 0.5) * 0.36)
      plants.push([x, h - 0.6, z])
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
      const y = rand() * 6.95
      rock(x, y, z, r, 0.48 + rand(), r * 1.17, 0.5, 0, side * (rand() - 0.22))
      if (j % 3 === 0) plants.push([x, y + 0.55, z])
    }
  }
  rock(1.08, 4.86, -3.08, 0.65, 1.54, 0.54, 0.47)
  rock(-1.64, 6.22, -3.31, 0.37, 0.32, 0.54, 0.58)
  rock(-3.06, 3.1, -2.35, 0.82, 0.59, 1.12, 0.48)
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
  if (cursor > data.length) throw new RangeError('Landscape exceeds vertex budget')
  return { vertices: data.subarray(0, cursor), solidCount }
}
