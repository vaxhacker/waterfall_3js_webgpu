/** Each index selects the same point on the surface at any distance.
 * floraVS decodes it on the finest lattice. Adjacent faces share the work
 * of growing a stem, bending the cap and finding its smooth normal. */
const rings = (step: number) => Array.from({ length: 120 / step + 1 }, (_, i) => i * step)
const grove = rings(3)
// Keep both sides of the thin veil, the rolled margin and the end of the
// bell even on Low. A uniform coarse grid turns the veil into a diamond.
const bank = grove.filter(y => y % 6 === 0 || y === 33 || y === 39 || y === 69 || y === 117)
export const shroomGrids = {
  low: [16, bank],
  high: [24, bank],
  ultra: [30, grove.filter(y => y % 6 === 0 || y > 30)],
  grove: [48, grove],
  inspect: [240, rings(1)],
} as const
export type ShroomGrid = keyof typeof shroomGrids

export function shroomIndices(grid: ShroomGrid) {
  const [sides, rows] = shroomGrids[grid],
    [around] = shroomGrids.inspect
  const x = around / sides
  const indices = new Uint32Array(sides * (rows.length - 1) * 6)
  let i = 0,
    start = 0
  for (const row of rows) {
    if (!row) continue
    const end = row * (around + 1)
    for (let side = 0; side < sides; side++) {
      const a = start + side * x,
        b = end + side * x
      indices[i++] = a
      indices[i++] = b
      indices[i++] = b + x
      indices[i++] = a
      indices[i++] = b + x
      indices[i++] = a + x
    }
    start = end
  }
  return indices
}
