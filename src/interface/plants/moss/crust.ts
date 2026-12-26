import { seeded } from '../../../simulation/scenes/random'

type Point = readonly [x: number, y: number]
/** One plate of a crust: its middle, its outline as an SVG path, and two numbers from 0 to 1 that never change. */
export interface Plate { x: number, y: number, path: string, tone: number, chance: number }
interface CrustShape {
  /** The usual distance between two plates. */
  size: number
  seed: string
  /** Width of the crack between plates. */
  crack?: number
}

const text = ([x, y]: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`
const toward = (a: Point, b: Point, by: number): Point => [a[0] + (b[0] - a[0]) * by, a[1] + (b[1] - a[1]) * by]

/** Cuts off the part of an outline that is nearer to another plate, and half a crack more. */
function cut(outline: readonly Point[], from: Point, to: Point, crack: number) {
  const dx = to[0] - from[0], dy = to[1] - from[1], length = Math.hypot(dx, dy)
  const limit = length / 2 - crack / 2, beyond = ([x, y]: Point) => ((x - from[0]) * dx + (y - from[1]) * dy) / length - limit
  return outline.flatMap((point, i) => {
    const next = outline[(i + 1) % outline.length] ?? point, here = beyond(point), there = beyond(next)
    const kept: Point[] = here <= 0 ? [point] : []
    if (here * there < 0) kept.push(toward(point, next, here / (here - there)))
    return kept
  })
}
/** The outline with its corners worn round. */
function worn(outline: readonly Point[]) {
  const corners = outline.map((corner, i) => {
    const before = outline.at(i - 1) ?? corner, after = outline[(i + 1) % outline.length] ?? corner
    return `${i ? 'L' : 'M'}${text(toward(corner, before, .28))}Q${text(corner)} ${text(toward(corner, after, .28))}`
  })
  return `${corners.join('')}Z`
}

/** The plates of a lichen crust over a rectangle, split by fine cracks. The
 * same seed always gives the same crust. */
export function crust(width: number, height: number, { size, seed, crack = size * .14 }: CrustShape): Plate[] {
  const random = seeded(seed), columns = Math.ceil(width / size) + 4, rows = Math.ceil(height / size) + 4
  const middles = Array.from({ length: columns * rows }, (_, i): Point => {
    const row = Math.floor(i / columns), column = i % columns, stray = () => (random() - .5) * .92
    return [(column - 1.5 + row % 2 / 2 + stray()) * size, (row - 1.5 + stray()) * size]
  })
  const plates: Plate[] = []
  for (let row = 1; row < rows - 1; row++) for (let column = 1; column < columns - 1; column++) {
    const middle = middles[row * columns + column]
    if (!middle) continue
    const [x, y] = middle, far = 2 * size
    let outline: readonly Point[] = [[x - far, y - far], [x + far, y - far], [x + far, y + far], [x - far, y + far]]
    for (let r = Math.max(0, row - 2); r <= Math.min(rows - 1, row + 2); r++)
      for (let c = Math.max(0, column - 2); c <= Math.min(columns - 1, column + 2); c++) {
        const other = middles[r * columns + c]
        if (other && other !== middle) outline = cut(outline, middle, other, crack)
      }
    const tone = random(), chance = random()
    if (outline.length > 2) plates.push({ x, y, path: worn(outline), tone, chance })
  }
  return plates
}
