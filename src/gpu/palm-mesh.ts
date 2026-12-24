/** Triangle lists for the parts of a palm. There are no points to store: the
 * shader (palm-grove.wgsl) works out where each number of a list lies. */
export const palmParts = ['trunk', 'frond', 'nut', 'bunch', 'plant'] as const
export type PalmPart = (typeof palmParts)[number]

/** Sides and rows of a trunk from far to near. One more row closes the top. */
export const trunkGrids = [[8, 12], [14, 34], [20, 168]] as const
/** Points of the midrib, and where the leaflets begin. */
const ribRings = 9, ribSides = 5, leaflets = 48
const strands = 28, beads = 10, strandPoints = 64, firstStrand = 36
/** Strands of fruit in a far bunch and in a near one. */
const strandCounts = [12, strands] as const

export interface Range { first: number; count: number }

export function buildPalms(pairs: number) {
  const list: number[] = []
  /** Quads between neighbouring rows of points. */
  const grid = (base: number, across: number, rows: number) => {
    for (let row = 0; row + 1 < rows; row++) for (let i = 0; i + 1 < across; i++) {
      const a = base + row * across + i, b = a + across
      list.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  const range = (build: () => void): Range => {
    const first = list.length
    build()
    return { first, count: list.length - first }
  }
  const trunks = trunkGrids.map(([sides, rows]) => range(() => grid(0, sides + 1, rows + 2)))
  // A frond of fewer leaflets is the start of the same list.
  const fronds = [[0, 1, 3], [0, 1, 2, 3]].map((rows) => range(() => {
    grid(0, ribSides, ribRings)
    for (let i = 0; i < 2 * pairs; i++) for (let row = 0; row + 1 < rows.length; row++) {
      const a = leaflets + 8 * i + 2 * rows[row]!, b = leaflets + 8 * i + 2 * rows[row + 1]!
      list.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }))
  const nut = range(() => grid(0, 9, 7))
  const bunches = strandCounts.map((count) => range(() => {
    grid(0, 5, 7)
    for (let i = 0; i < count; i++) {
      const strand = firstStrand + strandPoints * i
      grid(strand, 2, 2)
      for (let j = 0; j < beads; j++) {
        const bead = strand + 4 + 6 * j
        for (let side = 0; side < 8; side++) list.push(bead + (side & 1), bead + 2 + (side >> 1 & 1), bead + 4 + (side >> 2))
      }
    }
  }))
  const plant = range(() => { grid(0, 5, 5); grid(25, 7, 9) })
  const ribCount = 6 * (ribRings - 1) * (ribSides - 1)
  return {
    indices: new Uint16Array(list),
    trunks, nut, bunches, plant,
    /** The faces of a frond with this many pairs. */
    frond: (count: number, fine: boolean): Range =>
      ({ first: fronds[+fine]!.first, count: ribCount + 2 * Math.min(pairs, count) * (fine ? 18 : 12) }),
  }
}

/** One number for each thing drawn: part, detail and which palm it belongs to. */
export const groveLayout: GPUVertexBufferLayout = {
  arrayStride: 4, stepMode: 'instance', attributes: [{ shaderLocation: 0, offset: 0, format: 'uint32' }],
}
