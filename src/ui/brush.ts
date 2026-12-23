/** Ink drawing for SVG: path data from a few points.
 *
 * Points are written `x,y` with spaces between them. A line passes smoothly
 * through them, and an asterisk after a point makes a corner. A brush stroke
 * also has its width at each point: `x,y,width`. */
interface Point {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly corner: boolean
}

/** Where a drawing goes: mirrored if need be, turned clockwise about its own
 * 0,0 by so many degrees, then moved. The points move and not the finished
 * picture, so the light still comes from the same side. */
export interface Place {
  readonly x: number
  readonly y: number
  readonly turn: number
  readonly mirror?: boolean
}
/** Where a point of a drawing is, once the drawing is in its place. */
export function placed({ x: right, y: down, turn, mirror }: Place, x: number, y: number) {
  const angle = turn * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle), across = mirror ? -x : x
  return { x: right + across * cos - y * sin, y: down + across * sin + y * cos }
}

const nowhere: Point = { x: 0, y: 0, width: 0, corner: true }
const read = (points: string, place?: Place): Point[] => points.trim().split(/\s+/).map((point) => {
  const [x = 0, y = 0, width = 0] = point.replace('*', '').split(',').map(Number)
  return { ...(place ? placed(place, x, y) : { x, y }), width, corner: point.endsWith('*') }
})
const pair = (x: number, y: number) => `${+x.toFixed(1)} ${+y.toFixed(1)}`

function outline(points: readonly Point[]) {
  const at = (i: number) => points.at(i % points.length) ?? nowhere
  const pieces = points.map((from, i) => {
    const to = at(i + 1), x = to.x - from.x, y = to.y - from.y
    if (from.corner && to.corner) return `L${pair(to.x, to.y)}`
    // A smooth point leans the way its neighbors lie, but not much further
    // than this piece is long. A short piece would tie itself in a knot.
    const lean = (point: Point, before: Point, after: Point) => {
      if (point.corner) return { x: x / 5, y: y / 5 }
      const across = (after.x - before.x) / 2, down = (after.y - before.y) / 2
      const share = Math.min(1, Math.hypot(x, y) * 1.15 / (Math.hypot(across, down) || 1)) / 3
      return { x: across * share, y: down * share }
    }
    const a = lean(from, at(i - 1), to), b = lean(to, from, at(i + 2))
    return `C${pair(from.x + a.x, from.y + a.y)} ${pair(to.x - b.x, to.y - b.y)} ${pair(to.x, to.y)}`
  })
  return `M${pair(at(0).x, at(0).y)}${pieces.join('')}Z`
}

/** A flat shape. */
export const shape = (points: string, place?: Place) => outline(read(points, place))

/** One brush stroke, thick and thin along its middle. */
export function brush(points: string, place?: Place) {
  const middle = read(points, place)
  // Halfway points keep a bend round between the few that are given.
  const line = middle.flatMap((from, i): Point[] => {
    const to = middle[i + 1]
    if (!to) return [from]
    const before = middle[i - 1] ?? from, after = middle[i + 2] ?? to
    const between = (key: 'x' | 'y') => from.corner || to.corner ? (from[key] + to[key]) / 2
      : (9 * (from[key] + to[key]) - before[key] - after[key]) / 16
    return [from, { x: between('x'), y: between('y'), width: (from.width + to.width) / 2, corner: false }]
  })
  const side = (sign: number) => line.map((point, i): Point => {
    const before = line[i - 1] ?? point, after = line[i + 1] ?? point
    const x = after.x - before.x, y = after.y - before.y
    const half = sign * point.width / 2 / (Math.hypot(x, y) || 1)
    return { ...point, x: point.x - y * half, y: point.y + x * half, corner: point === line[0] || point === line.at(-1) }
  })
  return outline([...side(1), ...side(-1).reverse()])
}
