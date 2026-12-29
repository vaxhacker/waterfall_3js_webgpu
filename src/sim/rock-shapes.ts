import { boulderShapes, boulderSurface, type BoulderShape } from '@waterfallsim/studio/scene/boulder-shapes'

/** Each boulder in two cuts. Its place picks the one that fits. */
export const rockShapes = [...boulderShapes.map(s => `low ${s}` as const), ...boulderShapes.map(s => `tall ${s}` as const)] as const
export type RockShape = (typeof rockShapes)[number]
/** Above and below the waterline, in halves of its width. */
const cuts = { low: [1.3, .6], tall: [2.75, .6] } as const

type Point = [number, number, number]
interface Mesh { vertices: Float32Array; indices: Uint16Array }
const cells = 20

const cross = (a: Point, b: Point): Point =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Point): Point => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

function build(shape: RockShape): Mesh {
  const [cut, name] = shape.split(' ') as ['low' | 'tall', BoulderShape], [up, down] = cuts[cut]
  const at = boulderSurface(name, up, down, cut === 'tall' ? 1 : 0), side = cells + 1
  const points: Point[] = [], normals: Point[] = [], uvs: [number, number][] = []
  const indices = new Uint16Array(6 * cells * cells * 6)
  let k = 0
  for (let face = 0; face < 6; face++) {
    const sign = face % 2 ? 1 : -1, axis = face >> 1
    const direction = (u: number, v: number): Point => {
      // Even angles, so the cells near a corner are no smaller.
      const a = Math.tan(u * Math.PI / 4), b = Math.tan(v * Math.PI / 4)
      const p: Point = axis === 0 ? [sign, a, -b * sign] : axis === 1 ? [a, sign, -b * sign] : [a * sign, b, sign]
      return unit(p)
    }
    const base = points.length
    for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
      const u = 2 * i / cells - 1, v = 2 * j / cells - 1, e = .02
      const p = at(direction(u, v)), l = at(direction(u - e, v)), r = at(direction(u + e, v)), d = at(direction(u, v - e)), t = at(direction(u, v + e))
      let n = unit(cross([r[0] - l[0], r[1] - l[1], r[2] - l[2]], [t[0] - d[0], t[1] - d[1], t[2] - d[2]]))
      if (n[0] * p[0] + n[1] * p[1] + n[2] * p[2] < 0) n = [-n[0], -n[1], -n[2]]
      points.push(p)
      normals.push(n)
      uvs.push([.37 * face + .42 * u, .23 * face + .42 * v * (axis === 1 ? 1 : (up + down) / 2)])
    }
    // Wind every triangle the same way round, seen from outside.
    const middle = base + side * (cells / 2) + cells / 2, o = points[middle]!, p = points[middle + 1]!, q = points[middle + side]!
    const out = cross([p[0] - o[0], p[1] - o[1], p[2] - o[2]], [q[0] - o[0], q[1] - o[1], q[2] - o[2]])
    const [x, y] = out[0] * o[0] + out[1] * o[1] + out[2] * o[2] > 0 ? [1, side] : [side, 1]
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
      const a = base + j * side + i
      for (const n of [a, a + x, a + y, a + x, a + x + y, a + y]) indices[k++] = n
    }
  }
  // Exactly as wide as its size, and turned about its middle.
  const low: Point = [Infinity, Infinity, Infinity], high: Point = [-Infinity, -Infinity, -Infinity]
  for (const p of points) for (const i of [0, 1, 2] as const) {
    low[i] = Math.min(low[i], p[i])
    high[i] = Math.max(high[i], p[i])
  }
  const scale = 2 / (high[0] - low[0])
  const vertices = new Float32Array(points.length * 8)
  points.forEach((p, i) => {
    const middle = p.map((v, n) => (v - (low[n as 0]! + high[n as 0]!) / 2) * scale)
    vertices.set([...middle, ...normals[i]!, ...uvs[i]!], i * 8)
  })
  return { vertices, indices }
}

const made = new Map<RockShape, Mesh>()
/** Eight floats a vertex, as the banks' scanned stones have: position,
 * normal, texture. Made the first time a shape is used. */
export function rockMesh(shape: RockShape) {
  let mesh = made.get(shape)
  if (!mesh) {
    mesh = build(shape)
    made.set(shape, mesh)
  }
  return mesh
}
