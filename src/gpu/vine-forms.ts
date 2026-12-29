import { formFloats } from '@waterfallsim/studio/graphics/vine-layouts'

/** The shapes that every leaf, flower and piece of wood on the vines is bent
 * from. The plant is Thunbergia alata, the black-eyed Susan vine: arrow-shaped
 * leaves in pairs on winged stalks, and flowers with five blunt lobes around a
 * dark throat, held by two green bracts. */
export const vineParts = ['blade', 'stalk', 'petal', 'throat', 'bract', 'wood'] as const
export type VinePart = (typeof vineParts)[number]

type Pair = readonly [number, number]
// Half a leaf from the notch at its stalk, round the lobe and up to the tip, in blade lengths.
const plain: readonly Pair[] = [
  [0, 0],
  [0.07, -0.085],
  [0.17, -0.15],
  [0.28, -0.135],
  [0.37, -0.05],
  [0.405, 0.05],
  [0.4, 0.15],
  [0.375, 0.26],
  [0.34, 0.37],
  [0.28, 0.5],
  [0.205, 0.645],
  [0.125, 0.79],
  [0.055, 0.915],
  [0, 1],
]
const arrow: readonly Pair[] = [
  [0, 0],
  [0.09, -0.11],
  [0.22, -0.2],
  [0.36, -0.19],
  [0.5, -0.1],
  [0.445, 0.02],
  [0.375, 0.12],
  [0.41, 0.24],
  [0.325, 0.35],
  [0.31, 0.47],
  [0.2, 0.63],
  [0.125, 0.79],
  [0.05, 0.92],
  [0, 1],
]
const coarse = { rim: [0, 2, 4, 7, 10, 13], inner: [] },
  middling = { rim: [0, 1, 3, 4, 5, 7, 8, 10, 12, 13], inner: [0.6] }
const fine = { rim: plain.map((_, i) => i), inner: [0.35, 0.7] }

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
  }
  const made = (build: () => void) => {
    const first = faces.length
    build()
    return { first, count: faces.length - first }
  }
  const blade = ({ rim, inner }: { rim: readonly number[]; inner: readonly number[] }) => {
    // The midrib is one row of points that both halves share, so the leaf bends there without a gap.
    const rib = rim.map(k => Math.max(0, plain[k]![1])),
      ribs: number[] = []
    for (const [i, y] of rib.entries())
      ribs.push(y === rib[i - 1] ? ribs[i - 1]! : point('blade', 0, y, 0, y))
    for (const side of [-1, 1]) {
      let last = ribs
      for (const out of [...inner, 1]) {
        const row = rim.map((k, i) => {
          const [a, b] = [plain, arrow].map(form => [
            side * out * form[k]![0],
            rib[i]! + out * (form[k]![1] - rib[i]!),
          ])
          return out < 1 && (k === 0 || k === 13)
            ? ribs[i]!
            : point('blade', a![0]!, a![1]!, b![0]!, b![1]!, out)
        })
        strip(last, row)
        last = row
      }
    }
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
    if (deep) tube('throat', sides, deep)
    if (bracts) for (const i of [0, 1]) grid('bract', 2, bracts, i)
    if (stalk) grid('stalk', 1, stalk)
  }
  // Too small to show more than a fold, five rays and a line.
  const kite = () => {
    const [foot, tip] = [0, 1].map(y => point('blade', 0, y, 0, y))
    for (const side of [-1, 1])
      faces.push(
        foot!,
        point('blade', side * plain[5]![0], plain[5]![1], side * arrow[4]![0], arrow[4]![1], 1),
        tip!,
      )
  }
  const rays = () => {
    for (let i = 0; i < 5; i++)
      faces.push(
        ...[
          [0, 0],
          [1, 1],
          [-1, 1],
        ].map(([u, s]) => point('petal', u!, s!, i)),
      )
  }
  const ribbon = () => {
    const [a, b] = [0, 1].map(t => [-1, 1].map(side => point('wood', 0.5, t, side, side / 6)))
    strip(a!, b!)
  }
  const levels = [
    { leaf: made(kite), flower: made(rays), wood: made(ribbon) },
    {
      leaf: made(() => blade(coarse)),
      flower: made(() => flower(1, 1, 0, 0, 0, 0)),
      wood: made(() => tube('wood', 3, 1)),
    },
    {
      leaf: made(() => {
        blade(middling)
        grid('stalk', 1, 3)
      }),
      flower: made(() => flower(2, 3, 5, 1, 2, 3)),
      wood: made(() => tube('wood', 5, 2)),
    },
    {
      leaf: made(() => {
        blade(fine)
        grid('stalk', 1, 5)
      }),
      flower: made(() => flower(4, 6, 10, 4, 4, 6)),
      wood: made(() => tube('wood', 9, 5)),
    },
  ]
  return { points: Float32Array.from(points), faces: Uint32Array.from(faces), levels }
}
