import type { Point } from '@waterfallsim/studio/ui/reference/brush'

// The Robinson projection, from its published table: the length of each
// parallel and its distance from the equator, every five degrees.
const lengths = [1, 0.9986, 0.9954, 0.99, 0.9822, 0.973, 0.96, 0.9427, 0.9216, 0.8962, 0.8679, 0.835, 0.7986, 0.7597, 0.7186, 0.6732, 0.6213, 0.5722, 0.5322] as const
const rises = [0, 0.062, 0.124, 0.186, 0.248, 0.31, 0.372, 0.434, 0.4958, 0.5571, 0.6176, 0.6769, 0.7346, 0.7903, 0.8435, 0.8936, 0.9394, 0.9761, 1] as const
const across = 0.8487
const up = 1.3523
/** Size of the whole map, in radii of the globe. */
export const mapWidth = 2 * Math.PI * across
export const mapHeight = 2 * up

const read = (table: readonly number[], at: number) => {
  const i = Math.min(table.length - 2, Math.floor(at))
  return table[i]! + (table[i + 1]! - table[i]!) * (at - i)
}
/** Degrees to a point on the map. The middle is 0, 0 and south is down. */
export function project(lon: number, lat: number): Point {
  const at = Math.min(18, Math.abs(lat) / 5)
  return [across * read(lengths, at) * (lon * Math.PI) / 180, -Math.sign(lat) * up * read(rises, at)]
}
