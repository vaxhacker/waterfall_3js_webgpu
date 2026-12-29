import { formFloats } from '@waterfallsim/studio/graphics/vine-layouts'

/** The shapes that every leaf, flower and piece of wood on the vines is bent
 * from. The plant is Thunbergia alata, the black-eyed Susan vine: arrow-shaped
 * leaves in pairs on winged stalks, and flowers with five blunt lobes around a
 * dark throat, held by two green bracts. */
export const vineParts = ['blade', 'stalk', 'petal', 'throat', 'bract', 'wood'] as const
export type VinePart = (typeof vineParts)[number]

type Pair = readonly [number, number]
// From the shoulder beside the stalk, along the margin to the tip.
// The same landmarks interpolate between broad heart and arrow shapes.
// A few shallow teeth break up the long sweep toward the tip.
const plain: readonly Pair[] = [
  [0.054, -0.063],
  [0.13, -0.106],
  [0.224, -0.108],
  [0.315, -0.074],
  [0.383, -0.008],
  [0.417, 0.09],
  [0.423, 0.205],
  [0.386, 0.31],
  [0.389, 0.34],
  [0.318, 0.47],
  [0.258, 0.568],
  [0.26, 0.588],
  [0.146, 0.758],
  [0.068, 0.87],
  [0, 1],
]
const arrow: readonly Pair[] = [
  [0.094, -0.077],
  [0.206, -0.137],
  [0.324, -0.169],
  [0.455, -0.187],
  [0.439, -0.075],
  [0.398, 0.063],
  [0.405, 0.191],
  [0.351, 0.292],
  [0.369, 0.327],
  [0.293, 0.463],
  [0.225, 0.551],
  [0.237, 0.584],
  [0.107, 0.758],
  [0.044, 0.87],
  [0, 1],
]
const coarse = { rim: [2, 5, 8, 11, 14], inner: [] }
const middling = { rim: [1, 3, 5, 6, 8, 9, 11, 13, 14], inner: [0.57] }
const fine = { rim: plain.map((_, i) => i), inner: [0.32, 0.69] }

/** Triangles of one level of detail, and where each shape lies among them. */
export function buildForms() {
  const points: number[] = [],
    faces: number[] = []
  const point = (part: VinePart, a: number, b: number, c = 0, d = 0, out = 0) => {
    points.push(a, b, c, d, out, vineParts.indexOf(part))
    return points.length / formFloats - 1
  }
  /** Fill the strip between two rows, which may share points. */
  const strip = (a: readonly number[], b: readonly number[]) => {
    for (let i = 0; i + 1 < a.length; i++)
      for (const face of [
        [a[i]!, a[i + 1]!, b[i]!],
        [b[i]!, a[i + 1]!, b[i + 1]!],
      ])
        if (new Set(face).size === 3) faces.push(...face)
  }
  const grid = (part: VinePart, across: number, along: number, index = 0) => {
    const rows = Array.from({ length: along + 1 }, (_, j) =>
      Array.from({ length: across + 1 }, (__, i) => point(part, (2 * i) / across - 1, j / along, index)),
    )
    for (let j = 0; j < along; j++) strip(rows[j]!, rows[j + 1]!)
  }
  const tube = (part: VinePart, sides: number, along: number) => {
    const rows = Array.from({ length: along + 1 }, (_, j) =>
      Array.from({ length: sides + 1 }, (__, i) => {
        const turn = (2 * Math.PI * (i % sides)) / sides
        return point(part, Math.cos(turn), j / along, Math.sin(turn), i / sides)
      }),
    )
    for (let j = 0; j < along; j++) strip(rows[j]!, rows[j + 1]!)
    // Looking into a flower should never reveal the wall or the stem behind it.
    if (part === 'throat') {
      const eye = point(part, 0, 0)
      for (let i = 0; i < sides; i++) faces.push(eye, rows[0]![i]!, rows[0]![i + 1]!)
    }
  }
  const made = (build: () => void) => {
    const first = faces.length
    build()
    return { first, count: faces.length - first }
  }
  const blade = ({ rim, inner }: { rim: readonly number[]; inner: readonly number[] }, stalk: number) => {
    // Both halves share a midrib. The rays around each shoulder start at
    // its foot. Only the tip coincides with a point on the margin.
    const rib = rim.map(k => Math.max(0, plain[k]![1])),
      ribs: number[] = []
    for (const [i, y] of rib.entries())
      ribs.push(y === rib[i - 1] ? ribs[i - 1]! : point('blade', 0, y, 0, y, y === 1 ? 1 : 0))
    for (const side of [-1, 1]) {
      let last = ribs
      for (const out of [...inner, 1]) {
        const row = rim.map((k, i) => {
          if (i === rim.length - 1) return ribs[i]!
          const [a, b] = [plain, arrow].map(form => [
            side * out * form[k]![0],
            rib[i]! + out * (form[k]![1] - rib[i]!),
          ])
          return point('blade', a![0]!, a![1]!, b![0]!, b![1]!, out)
        })
        strip(last, row)
        last = row
      }
    }
    grid('stalk', 1, stalk)
  }
  const flower = (
    across: number,
    along: number,
    sides: number,
    deep: number,
    bracts: number,
    stalk: number,
  ) => {
    for (let i = 0; i < 5; i++) grid('petal', across, along, i)
    tube('throat', sides, deep)
    if (bracts) for (const i of [0, 1]) grid('bract', 2, bracts, i)
    grid('stalk', 1, stalk)
  }
  // Even at a few pixels across the stalk bridges a visible gap to the stem.
  const kite = () => {
    const foot = point('blade', 0, 0),
      tip = point('blade', 0, 1, 0, 1, 1)
    for (const side of [-1, 1]) {
      const shoulder = point('blade', side * 0.38, -0.035, side * 0.455, -0.12, 1)
      const edge = point('blade', side * 0.36, 0.38, side * 0.34, 0.37, 1)
      faces.push(foot, edge, shoulder, foot, tip, edge)
    }
    grid('stalk', 1, 1)
  }
  // A flower a few pixels wide only needs a solid cup on its stalk.
  // The last coordinate selects the cup in vineBloom, avoiding the
  // individual petal folds for the most numerous distant flowers.
  const cup = () => {
    const foot = point('petal', 0, 0, 0, 1)
    const rim = Array.from({ length: 8 }, (_, i) =>
      point('petal', Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4), 1, 1),
    )
    for (const [i, next] of rim.entries()) faces.push(foot, next, rim[(i + 1) % rim.length]!)
    grid('stalk', 1, 1)
  }
  const ribbon = () => {
    const [a, b] = [0, 1].map(t => [-1, 1].map(side => point('wood', 0.5, t, side, side / 6)))
    strip(a!, b!)
  }
  const levels = [
    { leaf: made(kite), flower: made(cup), wood: made(ribbon) },
    {
      leaf: made(() => blade(coarse, 1)),
      flower: made(() => flower(2, 2, 5, 1, 0, 1)),
      wood: made(() => tube('wood', 3, 1)),
    },
    {
      leaf: made(() => blade(middling, 3)),
      flower: made(() => flower(4, 3, 10, 1, 2, 3)),
      wood: made(() => tube('wood', 5, 2)),
    },
    {
      leaf: made(() => blade(fine, 5)),
      flower: made(() => flower(8, 4, 15, 2, 4, 6)),
      wood: made(() => tube('wood', 9, 5)),
    },
  ]
  return { points: Float32Array.from(points), faces: Uint32Array.from(faces), levels }
}
