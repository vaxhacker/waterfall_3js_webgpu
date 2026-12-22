import { clamp } from './relief'

/** An 8 × 8 ordered threshold, the pattern a display with few colors used to
 * fake the ones in between. */
const order = (() => {
  let grid = [[0]]
  for (let size = 1; size < 8; size *= 2) {
    grid = Array.from({ length: size * 2 }, (_, y) => Array.from({ length: size * 2 }, (_, x) => {
      const corner = [[0, 2], [3, 1]][y < size ? 0 : 1]![x < size ? 0 : 1]!
      return 4 * grid[y % size]![x % size]! + corner
    }))
  }
  return grid.map((row) => row.map((value) => (value + 0.5) / 64))
})()

export type Tone = (u: number, v: number, rgb: number[]) => void

/** Fill a canvas from a color function, rounded to a few levels a channel. */
export function paintDither(canvas: HTMLCanvasElement, width: number, height: number, levels: number, tone: Tone) {
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  const c = canvas.getContext('2d')
  if (!c) return
  const image = c.createImageData(canvas.width, canvas.height)
  const rgb = [0, 0, 0]
  const top = levels - 1
  for (let y = 0, i = 0; y < canvas.height; y++) {
    const row = order[y & 7]!
    for (let x = 0; x < canvas.width; x++, i += 4) {
      tone(x / canvas.width, y / canvas.height, rgb)
      for (let k = 0; k < 3; k++) image.data[i + k] = (Math.floor(clamp(rgb[k]! / 255) * top + row[x & 7]!) / top) * 255
      image.data[i + 3] = 255
    }
  }
  c.putImageData(image, 0, 0)
}
