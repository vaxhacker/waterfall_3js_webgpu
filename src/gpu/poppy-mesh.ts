// A poppy has no stored shape. Each vertex names a part, one element of that
// part and a position on the element's grid, and the shader bends it there.
const part = { petal: 0, stamen: 1, pod: 2, crown: 3, stem: 4, leaf: 5, sepal: 6, extra: 7 }
type Grid = readonly [part: number, elements: readonly number[], columns: number, rows: number]

const run = (n: number, from = 0) => Array.from({ length: n }, (_, i) => from + i)
/** Petals come in strips, so a fringed edge can part between them. Strip
 * fifteen is a whole petal. */
const strips = (petals: readonly number[]) => petals.flatMap(petal => run(14, 16 * petal))
const whole = (petals: readonly number[]) => petals.map(petal => 16 * petal + 15)
const outer = run(4),
  inner = run(12, 4)
const drops = run(16, 16),
  valves = run(14, 32),
  hairs = (n: number) => run(n, 64)

/** The order matters. A flower draws from its petals to its leaves, a pod
 * from the pod to the valves, so each is one range of indices. */
const segments = ['sepals', 'inner', 'flower', 'pod', 'green', 'beads', 'drops', 'valves'] as const
type Segment = (typeof segments)[number]
type Level = Partial<Record<Segment, readonly Grid[]>>

const levels: readonly Level[] = [
  {
    // far
    sepals: [[part.sepal, [0, 1], 4, 4]],
    inner: [[part.petal, whole(run(5, 4)), 3, 3]],
    flower: [[part.petal, whole(outer), 4, 4]],
    pod: [
      [part.pod, [0], 7, 9],
      [part.crown, [0], 10, 2],
    ],
    green: [
      [part.stem, [0], 3, 8],
      [part.leaf, [0, 1, 3, 5], 2, 4],
    ],
  },
  {
    // middle
    sepals: [[part.sepal, [0, 1], 8, 8]],
    inner: [[part.petal, strips(inner), 1, 5]],
    flower: [
      [part.petal, strips(outer), 1, 8],
      [part.stamen, run(26), 3, 4],
    ],
    pod: [
      [part.pod, [0], 16, 20],
      [part.crown, [0], 40, 4],
    ],
    green: [
      [part.stem, [0], 5, 15],
      [part.leaf, run(6), 4, 9],
    ],
    beads: [[part.extra, run(6), 2, 28]],
  },
  {
    // near
    sepals: [[part.sepal, [0, 1], 12, 12]],
    inner: [[part.petal, strips(inner), 1, 10]],
    flower: [
      [part.petal, strips(outer), 2, 14],
      [part.stamen, run(72), 3, 5],
    ],
    pod: [
      [part.pod, [0], 28, 30],
      [part.crown, [0], 78, 7],
    ],
    green: [
      [part.stem, [0], 7, 32],
      [part.leaf, run(7), 6, 16],
      [part.extra, hairs(50), 1, 1],
    ],
    beads: [[part.extra, run(6), 5, 72]],
    drops: [[part.extra, drops, 8, 6]],
    valves: [[part.extra, valves, 2, 3]],
  },
  {
    // specimen, only for the few stems that fill the frame
    sepals: [[part.sepal, [0, 1], 18, 18]],
    inner: [[part.petal, strips(inner), 2, 24]],
    flower: [
      [part.petal, strips(outer), 3, 30],
      [part.stamen, run(120), 6, 10],
    ],
    pod: [
      [part.pod, [0], 80, 70],
      [part.crown, [0], 150, 18],
    ],
    green: [
      [part.stem, [0], 14, 64],
      [part.leaf, run(7), 12, 44],
      [part.extra, hairs(120), 1, 2],
    ],
    beads: [[part.extra, run(6), 12, 180]],
    drops: [[part.extra, drops, 16, 12]],
    valves: [[part.extra, valves, 4, 6]],
  },
]

const pack = (kind: number, element: number, u: number, v: number) =>
  ((kind << 29) | (element << 21) | (Math.round(u * 2047) << 10) | Math.round(v * 1023)) >>> 0

export type Shape = 'bud' | 'flower' | 'full flower' | 'pod'
type Range = readonly [first: number, count: number]
interface MeshLevel {
  base: number
  ranges: Record<Shape | 'beads' | 'drops', readonly Range[]>
}

export function buildPoppies() {
  const vertices: number[] = [],
    indices: number[] = []
  const built = levels.map((level): MeshLevel => {
    const base = vertices.length,
      at = {} as Record<Segment, readonly [number, number]>
    for (const name of segments) {
      const start = indices.length
      for (const [kind, elements, columns, rows] of level[name] ?? [])
        for (const element of elements) {
          const corner = vertices.length - base,
            across = columns + 1
          for (let j = 0; j <= rows; j++)
            for (let i = 0; i <= columns; i++) vertices.push(pack(kind, element, i / columns, j / rows))
          for (let j = 0; j < rows; j++)
            for (let i = 0; i < columns; i++) {
              const a = corner + j * across + i,
                b = a + 1,
                c = a + across,
                d = c + 1
              indices.push(a, c, d, a, d, b)
            }
        }
      at[name] = [start, indices.length]
    }
    const span = (from: Segment, to: Segment): Range => [at[from][0], at[to][1] - at[from][0]]
    return {
      base,
      ranges: {
        bud: [span('sepals', 'sepals'), span('flower', 'flower'), span('green', 'green')],
        flower: [span('flower', 'green')],
        'full flower': [span('inner', 'green')],
        pod: [span('pod', 'green'), span('valves', 'valves')],
        beads: [span('beads', 'beads')],
        drops: [span('drops', 'drops')],
      },
    }
  })
  return { vertices: new Uint32Array(vertices), indices: new Uint16Array(indices), levels: built }
}
