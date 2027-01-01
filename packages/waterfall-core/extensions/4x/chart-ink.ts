export type Context = CanvasRenderingContext2D
export type Point = { x: number; y: number }
export type ShipMark = Point & { id: number }
export type Projection = Point & { scale: number; plane?: Point }
export type Box = Point & { halfWidth: number; halfHeight: number }
export type LabelHit = Box & { system: number }
export const light = {
  Amber: '#ff9636',
  Pulsar: '#70fbfc',
  Binary: '#fff594',
  Gold: '#ffbb51',
  Red: '#ff704d',
  Blue: '#4bbaff',
  White: '#c1bcff',
}

// Custom flag colours can be nearly black. Preserve the hue on the map
// but lift the ink on a dark background so the name remains legible.
export function captionColor(color: string) {
  const value = Number.parseInt(color.slice(1), 16)
  const r = value >> 16,
    g = (value >> 8) & 255,
    b = value & 255
  const lift = Math.max(0, 160 - (0.21 * r + 0.72 * g + 0.07 * b))
  return 'rgb(' + (r + lift) + ' ' + (g + lift) + ' ' + (b + lift) + ')'
}

export function elide(text: string, limit: number) {
  return text.length > limit
    ? Array.from(text)
        .slice(0, limit - 1)
        .join('') + '…'
    : text
}
