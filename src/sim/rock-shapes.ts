import { boulderShapes, boulderSurface, type BoulderShape } from './boulder-shapes'
import { stoneShapes } from './stone'

/** The six skipping stones, then two made to stand in falls. Saved rocks hold
 * a place in this list, so only ever add to its end. */
// Prototype: the five boulders, a low and a tall cut of each, after the old eight.
export const rockShapes = [...stoneShapes, 'Ledge', 'Dome', ...boulderShapes.map(s => `low ${s}` as const), ...boulderShapes.map(s => `tall ${s}` as const)] as const
export type RockShape = (typeof rockShapes)[number]
/** Above and below the waterline, in halves of its width. */
export const cuts = { low: [1.3, .6], tall: [2.75, .6] } as const

/** Half width, height and depth. Every rock is as wide as its size. */
export const rockForms: Record<RockShape, readonly [number, number, number]> = {
  Pebble: [1, .42, .85], Disc: [1, .17, 1], Oval: [1, .3, .5], Wedge: [1, .4, .95],
  Tile: [1, .27, 1], Cobble: [1, .84, .92], Ledge: [1, .27, .62], Dome: [1, .7, .9],
  ...Object.fromEntries((['low', 'tall'] as const).flatMap(cut => boulderShapes.map(s => [`${cut} ${s}`, [1, (cuts[cut][0] + cuts[cut][1]) / 2, .92]]))) as unknown as Record<`${'low' | 'tall'} ${BoulderShape}`, readonly [number, number, number]>,
}
export const rockHints: Record<RockShape, string> = {
  Pebble: 'A smooth river stone. Water rounds its shoulders.',
  Disc: 'Broad and thin. A flat lid that throws water wide.',
  Oval: 'Long and low, like a worn step.',
  Wedge: 'A tapered block. Tilt it up to part the falls.',
  Tile: 'A square slab with sharp shoulders.',
  Cobble: 'Round and heavy. The biggest splash.',
  Ledge: 'A long shelf. Water sheets off its front edge.',
  Dome: 'Flat below, round above. Water opens into a bell.',
} as Record<RockShape, string>

type Point = [number, number, number]
interface Mesh { vertices: Float32Array; indices: Uint16Array }
const cells = 20

// Faces split off by floods, the same ones every time.
function chips(seed: number) {
  let n = seed
  const random = () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return n / 4294967296
  }
  return Array.from({ length: 22 }, () => {
    const y = 2 * random() - 1, a = 2 * Math.PI * random(), r = Math.sqrt(1 - y * y)
    return [r * Math.cos(a), y, r * Math.sin(a), .72 + .2 * random()] as const
  })
}

/** A ball worn along those faces, then drawn out into the shape. */
function surface(shape: RockShape) {
  const flats = chips(911 + 137 * rockShapes.indexOf(shape)), form = rockForms[shape]
  const square = shape === 'Tile' ? .55 : shape === 'Ledge' ? .5 : 1
  return (n: Point): Point => {
    // Blend the nearest faces, so edges are worn and not cut with a knife.
    let sum = 0
    for (const [a, b, c, far] of flats) {
      const along = Math.max(0, n[0] * a + n[1] * b + n[2] * c) / far
      sum += along ** 26
    }
    const rough = .022 * Math.sin(5.1 * n[0] + 3 * n[2] + 1) * Math.sin(6.3 * n[1] + 2.1) + .011 * Math.sin(13 * n[0] + 4) * Math.sin(11 * n[1] + 9 * n[2])
    const r = (1 + sum) ** (-1 / 26) + rough
    let [x, y, z] = n.map(v => Math.sign(v) * Math.abs(v * r) ** square) as Point
    if (shape === 'Wedge') {
      z *= .85 - .4 * x
      y *= .85 - .5 * x
    }
    if (shape === 'Dome') y = y > 0 ? y * 1.35 - .35 : -.35 + .14 * y
    return [x * form[0], y * form[1], z * form[2]]
  }
}

const cross = (a: Point, b: Point): Point =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Point): Point => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

function build(shape: RockShape): Mesh {
  const [cut, name] = shape.split(' ') as ['low' | 'tall', BoulderShape | undefined], tall = name ? rockForms[shape][1] : 1
  const at = name ? boulderSurface(name, cuts[cut][0], cuts[cut][1], cut === 'tall' ? 1 : 0) : surface(shape), side = cells + 1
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
      uvs.push([.37 * face + .42 * u, .23 * face + .42 * v * (axis === 1 ? 1 : tall)])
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
