import type { Terrain } from '../../../simulation/land/terrain/terrain'

// Terrain rasterizes the highest rock at each grid point. Integrate the
// cosine-weighted sky above eight horizons. For a horizon of slope m,
// the blocked fraction of a horizontal receiver's light is sin²(atan m).
// Keep the light independent of sky color, sun direction and camera LOD.
export function bakeBankLight(terrain: Pick<Terrain, 'heights' | 'spacing'>) {
  const { heights, spacing } = terrain
  const side = Math.sqrt(heights.length)
  const pixels = new Uint8Array(2 * heights.length)
  // Pad with open sky so the five horizon taps can cross an edge
  // without sampling the next row or wrapping to the opposite bank.
  const pad = 16, row = side + 2 * pad
  const grid = new Float32Array(row * row).fill(-Infinity)
  for (let z = 0; z < side; z++)
    grid.set(heights.subarray(z * side, (z + 1) * side), (z + pad) * row + pad)
  const run2 = spacing * spacing
  const strides = [1, -1, row, -row, row + 1, row - 1, 1 - row, -1 - row]
  for (let z = 0, i = 0; z < side; z++) {
    for (let x = 0, k = (z + pad) * row + pad; x < side; x++, i++, k++) {
      const y = grid[k] ?? 0
      const eye = y + .04 // Clear small bumps on nearly level tessellation.
      let blocked = 0
      for (let j = 0; j < 8; j++) {
        const d = strides[j] ?? 0
        const rise = Math.max(0,
          (grid[k + d] ?? -Infinity) - eye,
          ((grid[k + 2 * d] ?? -Infinity) - eye) / 2,
          ((grid[k + 4 * d] ?? -Infinity) - eye) / 4,
          ((grid[k + 8 * d] ?? -Infinity) - eye) / 8,
          ((grid[k + 16 * d] ?? -Infinity) - eye) / 16)
        blocked += rise * rise / (rise * rise + (j < 4 ? run2 : 2 * run2))
      }
      pixels[2 * i] = Math.round(255 * blocked / 8)
      // Height in the second channel rejects unrelated surfaces above
      // or below the bank. The shader fades the projection at sharp drops.
      pixels[2 * i + 1] = Math.round(255 * Math.max(0, Math.min(1, (y + 8) / 32)))
    }
  }
  return pixels
}
