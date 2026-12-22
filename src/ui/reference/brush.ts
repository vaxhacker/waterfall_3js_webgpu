export type Ink = CanvasRenderingContext2D
export type Point = readonly [x: number, y: number]
export type Stops = readonly (readonly [at: number, color: string])[]

export function shape(points: readonly Point[]) {
  const path = new Path2D()
  points.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y))
  path.closePath()
  return path
}
export function line(points: readonly Point[]) {
  const path = new Path2D()
  points.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y))
  return path
}

export function fade(c: Ink, [x0, y0]: Point, [x1, y1]: Point, stops: Stops) {
  const gradient = c.createLinearGradient(x0, y0, x1, y1)
  for (const [at, color] of stops) gradient.addColorStop(at, color)
  return gradient
}

/** Fill a shape with a repeating tile. The offset pins the tile to the
 * ground, so rock stays put while its outline moves. */
export function texture(c: Ink, path: Path2D, tile: CanvasImageSource, scale: number, x = 0, y = 0, skew = 0) {
  const pattern = c.createPattern(tile, 'repeat')
  if (!pattern) return
  pattern.setTransform(new DOMMatrix([scale, 0, skew, scale, x, y]))
  c.fillStyle = pattern
  c.fill(path)
}

/** A hard light edge and a hard dark edge, as if the shape were cut out. */
export function bevel(c: Ink, path: Path2D, light: string, dark: string, width = 1.5) {
  c.save()
  c.clip(path)
  c.lineWidth = width * 2
  c.lineJoin = 'round'
  c.save()
  c.translate(-width * 0.6, -width * 0.6)
  c.strokeStyle = dark
  c.stroke(path)
  c.restore()
  c.translate(width * 0.6, width * 0.6)
  c.strokeStyle = light
  c.stroke(path)
  c.restore()
}

/** A drop shadow with a real offset. It is painted before the shape. */
export function shadow(c: Ink, path: Path2D, color: string, blur: number, x: number, y: number) {
  c.save()
  c.shadowColor = color
  c.shadowBlur = blur
  c.shadowOffsetX = x
  c.shadowOffsetY = y
  c.fillStyle = '#000'
  c.fill(path)
  c.restore()
}

export function dot(c: Ink, x: number, y: number, radius: number) {
  c.beginPath()
  c.arc(x, y, radius, 0, 2 * Math.PI)
  c.fill()
}

/** Repeatable random numbers for things that must not jump on repaint. */
export function dice(seed: number) {
  let state = seed % 2147483647 || 1
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}
