/** x and y in drawing units. */
export type Point = readonly [number, number]
export type Surface = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
type Stop = string | readonly [number, string]
type Ink = string | CanvasGradient

export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (t: number, lo = 0, hi = 1) => t < lo ? lo : t > hi ? hi : t
export const ease = (t: number) => { const u = clamp(t); return u * u * (3 - 2 * u) }
export const between = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)]

/** The same numbers every time, so a repainted plate keeps every leaf. */
export function dice(start: number) {
  let seed = start
  const rnd = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  return {
    rnd,
    rand: (a: number, b: number) => a + (b - a) * rnd(),
    choose: <T>(list: readonly T[]) => list[Math.floor(rnd() * list.length)] as T,
    reseed: (n: number) => { seed = n },
  }
}

const table = (({ rnd }) => Float32Array.from({ length: 4096 }, () => rnd() * 2 - 1))(dice(76))
export function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), k = i + j * 97
  let u = x - i, v = y - j
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  const at = (n: number) => table[n & 4095] as number
  return mix(mix(at(k), at(k + 1), u), mix(at(k + 97), at(k + 98), u), v)
}
/** Four octaves, for ragged edges. */
export const wash = (x: number, y: number) =>
  noise(x, y) * .54 + noise(x * 2.37, y * 2.37) * .24 + noise(x * 5.51, y * 5.51) * .14 + noise(x * 12, y * 12) * .08

/** The strokes an illustrated plate is made of, on one canvas. */
export function brush(c: Surface, seed = 1) {
  const grad = (g: CanvasGradient, stops: readonly Stop[]) => {
    for (const [i, s] of stops.entries()) {
      if (typeof s === 'string') g.addColorStop(i / (stops.length - 1), s)
      else g.addColorStop(s[0], s[1])
    }
    return g
  }
  const lin = (x: number, y: number, X: number, Y: number, ...stops: Stop[]) => grad(c.createLinearGradient(x, y, X, Y), stops)
  const rad = (x: number, y: number, r: number, ...stops: Stop[]) => grad(c.createRadialGradient(x, y, 0, x, y, r), stops)
  const paint = (fill: Ink | null, stroke?: Ink, w = .6) => {
    if (fill) { c.fillStyle = fill; c.fill() }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke() }
  }
  const track = (points: readonly Point[], close = false) => {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    if (close) c.closePath()
  }
  const shape = (points: readonly Point[], fill: Ink, stroke?: Ink, w?: number) => { track(points, true); paint(fill, stroke, w) }
  const line = (points: readonly Point[], ink: Ink, w: number) => { track(points); paint(null, ink, w) }
  const segment = (x: number, y: number, X: number, Y: number, ink: Ink, w: number) => {
    c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); paint(null, ink, w)
  }
  const dot = (x: number, y: number, r: number, fill: Ink, ry = r, turn = 0, stroke?: Ink, w?: number) => {
    if (r <= 0 || ry <= 0) return
    c.beginPath(); c.ellipse(x, y, r, ry, turn, 0, 2 * Math.PI); paint(fill, stroke, w)
  }
  const soft = (x: number, y: number, rx: number, ry: number, color: string, turn = 0) => {
    c.save(); c.translate(x, y); c.rotate(turn); c.scale(1, ry / rx)
    c.fillStyle = rad(0, 0, rx, color, color.slice(0, 7) + '00')
    c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore()
  }
  /** Ends with `c.restore()`. */
  const clip = (points: readonly Point[]) => { c.save(); track(points, true); c.clip() }
  return { c, ...dice(seed), lin, rad, paint, track, shape, line, segment, dot, soft, clip }
}
export type Brush = ReturnType<typeof brush>
