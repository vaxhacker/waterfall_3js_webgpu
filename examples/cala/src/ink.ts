import { penDials } from '@calastudio/sdk/parameters'

export const glazeKeys = Object.freeze(['Field', 'Band', 'Accent', 'Leaf'] as const)
export type Glaze = (typeof glazeKeys)[number]
export type Tip = readonly [x: number, y: number]
export type Stroke = Readonly<{ ink: Glaze; size: number; repeat: boolean; points: readonly number[] }>
export const strokeLimit = 24
export const pointLimit = 48
export { penDials } from '@calastudio/sdk/parameters'

const integer = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max
const invalid = (): never => {
  throw new TypeError('Invalid hand-painted mark.')
}
export function readStroke(value: unknown): Stroke {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Reflect.ownKeys(value).length !== 4)
    return invalid()
  const field = (key: string): unknown => Object.getOwnPropertyDescriptor(value, key)?.value
  const ink = field('ink'),
    size = field('size'),
    repeat = field('repeat'),
    points = field('points')
  if (
    !glazeKeys.includes(ink as Glaze) ||
    !integer(size, penDials.controls.size[1], penDials.controls.size[2]) ||
    typeof repeat !== 'boolean' ||
    !Array.isArray(points) ||
    points.length < 2 ||
    points.length > 2 * pointLimit ||
    points.length % 2
  )
    return invalid()
  const checked = Array.from(points, (v: unknown) => (integer(v, 0, 100) ? v : invalid()))
  return Object.freeze({ ink: ink as Glaze, size, repeat, points: Object.freeze(checked) })
}
export function readStrokes(input: unknown): readonly Stroke[] {
  if (!Array.isArray(input) || input.length > strokeLimit) return invalid()
  return Object.freeze(Array.from(input, readStroke))
}
export function sameStrokes(a: readonly Stroke[], b: readonly Stroke[]) {
  return (
    a === b ||
    (a.length === b.length &&
      a.every((stroke, i) => {
        const other = b[i]!
        return (
          stroke === other ||
          (stroke.ink === other.ink &&
            stroke.size === other.size &&
            stroke.repeat === other.repeat &&
            stroke.points.length === other.points.length &&
            stroke.points.every((p, n) => p === other.points[n]))
        )
      }))
  )
}

/** Append a pointer sample, preserving endpoints and the most significant bends.
 * Removing the point with the smallest triangle keeps even long gestures bounded. */
export function trail(points: readonly number[], tip: Tip) {
  const [x, y] = tip
  if (!integer(x, 0, 100) || !integer(y, 0, 100)) return invalid()
  if (points.at(-2) === x && points.at(-1) === y) return points
  const out = [...points, x, y]
  if (out.length <= 2 * pointLimit) return out
  let at = 2,
    least = Infinity
  for (let i = 2; i < out.length - 2; i += 2) {
    const dx = out[i + 2]! - out[i - 2]!,
      dy = out[i + 3]! - out[i - 1]!
    const area = Math.abs((out[i]! - out[i - 2]!) * dy - (out[i + 1]! - out[i - 1]!) * dx)
    const significance = area + (dx * dx + dy * dy) * 0.001
    if (significance < least) {
      least = significance
      at = i
    }
  }
  out.splice(at, 2)
  return out
}
/** Rounded caps turn a zero-length path into a dot. Fourfold marks are one
 * compound path around the tile centre and one undoable action. */
export function strokePath(stroke: Stroke) {
  const paths: string[] = []
  const curve = Array.from({ length: stroke.points.length / 2 }, (_, i): [number, number] => [
    stroke.points[i * 2]!,
    stroke.points[i * 2 + 1]!,
  ])
  for (let n = 0; n < (stroke.repeat ? 4 : 1); n++) {
    let path = `M${curve[0]!.join(' ')}`
    for (let i = 1; i < curve.length - 1; i++) {
      const [x, y] = curve[i]!,
        [u, v] = curve[i + 1]!
      path += `Q${x} ${y} ${(x + u) / 2} ${(y + v) / 2}`
    }
    paths.push(`${path}L${curve[curve.length - 1]!.join(' ')}`)
    for (const point of curve) {
      const [x, y] = point
      point[0] = 100 - y
      point[1] = x
    }
  }
  return paths.join('')
}
