/** Smooth value noise on a lattice that repeats, so a painted tile has no
 * seam. The same seed always paints the same rock. */
export function tileNoise(seed: number) {
  const table = new Float32Array(1024)
  let state = seed % 2147483647 || 1
  for (let i = 0; i < table.length; i++) {
    state = (state * 16807) % 2147483647
    table[i] = state / 2147483647
  }
  const at = (x: number, y: number) => table[(x * 157 + y * 311 + ((x * y) & 63) * 29) & 1023]!
  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
  /** One octave. x and y count lattice cells and repeat every px and py. */
  const single = (x: number, y: number, px: number, py: number) => {
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const u = ease(x - x0)
    const v = ease(y - y0)
    const xa = ((x0 % px) + px) % px
    const ya = ((y0 % py) + py) % py
    const xb = (xa + 1) % px
    const yb = (ya + 1) % py
    const top = at(xa, ya) + (at(xb, ya) - at(xa, ya)) * u
    const low = at(xa, yb) + (at(xb, yb) - at(xa, yb)) * u
    return top + (low - top) * v
  }
  /** Layered octaves in 0–1. u and v run 0–1 across the tile. */
  return (u: number, v: number, cellsX: number, cellsY = cellsX, octaves = 4) => {
    let sum = 0
    let gain = 0.5
    let total = 0
    let nx = cellsX
    let ny = cellsY
    for (let i = 0; i < octaves; i++) {
      sum += gain * single(u * nx, v * ny, nx, ny)
      total += gain
      gain *= 0.52
      nx *= 2
      ny *= 2
    }
    return sum / total
  }
}
export type Noise = ReturnType<typeof tileNoise>
