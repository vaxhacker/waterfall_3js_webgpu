import type { Terrain } from '@waterfallsim/studio/scene/terrain'

type Bank = Pick<Terrain, 'heights' | 'spacing'>
const channels = 4
const diagonal = Math.SQRT1_2
// Directions of the eight strides below, expressed in world XZ.
const dx = [1, -1, 0, 0, diagonal, -diagonal, diagonal, -diagonal]
const dz = [0, 0, 1, -1, diagonal, diagonal, -diagonal, -diagonal]

// Terrain rasterizes the highest rock at each grid point. Integrate the
// cosine-weighted sky above eight horizons. For a horizon of slope m,
// the blocked fraction of a horizontal receiver's light is sin²(atan m).
// Keep the light independent of sky color, sun direction and camera LOD.
export function bakeBankLight(terrain: Bank) {
  const { heights, spacing } = terrain
  const side = Math.sqrt(heights.length)
  const pixels = new Uint8Array(channels * heights.length)
  // Pad with open sky so the five horizon taps can cross an edge
  // without sampling the next row or wrapping to the opposite bank.
  const pad = 16,
    row = side + 2 * pad
  const grid = new Float32Array(row * row).fill(-Infinity)
  for (let z = 0; z < side; z++) grid.set(heights.subarray(z * side, (z + 1) * side), (z + pad) * row + pad)
  const run2 = spacing * spacing
  const strides = [1, -1, row, -row, row + 1, row - 1, 1 - row, -1 - row]
  for (let z = 0, i = 0; z < side; z++) {
    for (let x = 0, k = (z + pad) * row + pad; x < side; x++, i++, k++) {
      const y = grid[k] ?? 0
      const eye = y + 0.04 // Clear small bumps on nearly level tessellation.
      let blocked = 0,
        east = 0,
        south = 0
      for (let j = 0; j < 8; j++) {
        const d = strides[j] ?? 0
        const rise = Math.max(
          0,
          (grid[k + d] ?? -Infinity) - eye,
          ((grid[k + 2 * d] ?? -Infinity) - eye) / 2,
          ((grid[k + 4 * d] ?? -Infinity) - eye) / 4,
          ((grid[k + 8 * d] ?? -Infinity) - eye) / 8,
          ((grid[k + 16 * d] ?? -Infinity) - eye) / 16,
        )
        const weight = (rise * rise) / (rise * rise + (j < 4 ? run2 : 2 * run2))
        blocked += weight
        east += weight * dx[j]!
        south += weight * dz[j]!
      }
      const offset = channels * i
      pixels[offset] = Math.round((255 * blocked) / 8)
      // Height in the second channel rejects unrelated surfaces above
      // or below the bank. The shader fades the projection at sharp drops.
      pixels[offset + 1] = Math.round(255 * Math.max(0, Math.min(1, (y + 8) / 32)))
      // First moment of the blocked sky. Opposing directions cancel.
      // Each component of the mean is bounded by (1 + sqrt(2)) / 8.
      // Reserve byte 128 for exactly neutral, including an open sky.
      pixels[offset + 2] = 128 + Math.round(32 * east)
      pixels[offset + 3] = 128 + Math.round(32 * south)
    }
  }
  return pixels
}

/** One map per renderer. The final terrain includes slides and placed rocks.
 * Moving the camera or the sun never requires a new bake. */
export class BankLightmap {
  private heights?: Float32Array
  private spacing = 0
  texture?: GPUTexture

  /** Return true only when the renderer must replace its texture binding. */
  update(device: GPUDevice, terrain: Bank) {
    const { heights, spacing } = terrain
    if (this.heights === heights && this.spacing === spacing) return false
    const side = Math.sqrt(heights.length)
    const replace = this.texture?.width !== side
    if (!this.texture || replace) {
      this.texture?.destroy()
      this.texture = device.createTexture({
        label: 'Bank sky obstruction, height and direction',
        size: [side, side],
        format: 'rgba8unorm',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
      })
    }
    device.queue.writeTexture(
      { texture: this.texture },
      bakeBankLight(terrain),
      { bytesPerRow: channels * side },
      [side, side],
    )
    this.heights = heights
    this.spacing = spacing
    return replace
  }
  destroy() {
    this.texture?.destroy()
    delete this.texture
    delete this.heights
  }
}
