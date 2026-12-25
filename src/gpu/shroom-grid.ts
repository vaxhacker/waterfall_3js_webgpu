/** Each index selects the same point on the surface at any distance.
 * floraVS decodes it on the finest lattice. Adjacent faces share the work
 * of growing a stem, bending the cap and finding its smooth normal. */
export const shroomGrids = {
  scene: [16, 20],
  grove: [48, 40],
  inspect: [240, 120],
} as const
export type ShroomGrid = keyof typeof shroomGrids

export function shroomIndices(grid: ShroomGrid) {
  const [sides, rows] = shroomGrids[grid], [around, height] = shroomGrids.inspect
  const x = around / sides, y = (around + 1) * (height / rows)
  const indices = new Uint32Array(sides * rows * 6)
  let i = 0
  for (let row = 0; row < rows; row++) {
    for (let side = 0; side < sides; side++) {
      const a = row * y + side * x
      indices[i++] = a
      indices[i++] = a + y
      indices[i++] = a + y + x
      indices[i++] = a
      indices[i++] = a + y + x
      indices[i++] = a + x
    }
  }
  return indices
}
