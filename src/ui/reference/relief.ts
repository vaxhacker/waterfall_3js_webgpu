export interface Grain {
  /** Height, about 0–1. The painter lights it from the upper left. */
  h: number
  r: number
  g: number
  b: number
}
export type Surface = (u: number, v: number, out: Grain) => void

export const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (low: number, high: number, x: number) => {
  const t = clamp((x - low) / (high - low))
  return t * t * (3 - 2 * t)
}

/** Light a height field once and keep the picture. Opposite edges meet, so
 * the tile can fill any shape as a repeating pattern. */
export function paintRelief(size: number, depth: number, surface: Surface, gloss = 0) {
  const heights = new Float32Array(size * size)
  const colors = new Float32Array(size * size * 3)
  const grain: Grain = { h: 0, r: 0, g: 0, b: 0 }
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i++) {
      surface(x / size, y / size, grain)
      heights[i] = grain.h
      colors[i * 3] = grain.r
      colors[i * 3 + 1] = grain.g
      colors[i * 3 + 2] = grain.b
    }
  }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')
  if (!c) return canvas
  const image = c.createImageData(size, size)
  for (let y = 0, i = 0; y < size; y++) {
    const up = ((y + size - 1) % size) * size
    const down = ((y + 1) % size) * size
    for (let x = 0; x < size; x++, i++) {
      const dx = (heights[y * size + ((x + 1) % size)]! - heights[y * size + ((x + size - 1) % size)]!) * depth
      const dy = (heights[down + x]! - heights[up + x]!) * depth
      const length = Math.hypot(dx, dy, 1)
      // A lamp up and to the left, a little toward the reader.
      const lit = (dx * 0.5 + dy * 0.62 + 0.6) / length
      const shine = gloss * Math.max(0, lit) ** 24
      const light = 0.42 + 0.95 * Math.max(0, lit)
      for (let k = 0; k < 3; k++) image.data[i * 4 + k] = colors[i * 3 + k]! * light + 255 * shine
      image.data[i * 4 + 3] = 255
    }
  }
  c.putImageData(image, 0, 0)
  return canvas
}

/** Scattered cells on a repeating tile: distance to the nearest center, the
 * gap to the second nearest, and a stable number for the nearest cell. */
export function cells(seed: number, across: number, down = across) {
  const points: { x: number; y: number; id: number }[] = []
  let state = seed % 2147483647 || 1
  const next = () => (state = (state * 16807) % 2147483647) / 2147483647
  for (let y = 0; y < down; y++)
    for (let x = 0; x < across; x++) points.push({ x: x + 0.12 + 0.76 * next(), y: y + 0.12 + 0.76 * next(), id: next() })
  const found = { near: 0, gap: 0, id: 0, dx: 0, dy: 0 }
  return (u: number, v: number) => {
    const x = u * across
    const y = v * down
    let first = 9
    let second = 9
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const cx = Math.floor(x) + i
        const cy = Math.floor(y) + j
        const p = points[((cy % down) + down) % down * across + (((cx % across) + across) % across)]!
        const dx = p.x - (((cx % across) + across) % across) + cx - x
        const dy = p.y - (((cy % down) + down) % down) + cy - y
        const d = Math.hypot(dx, dy)
        if (d < first) {
          second = first
          first = d
          found.id = p.id
          found.dx = dx
          found.dy = dy
        } else if (d < second) second = d
      }
    }
    found.near = first
    found.gap = second - first
    return found
  }
}
