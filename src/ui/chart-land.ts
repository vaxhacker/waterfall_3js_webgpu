import { lip } from '@waterfallsim/studio/scene/pool-flow'
import { type Box, noise, type PoolView } from '@waterfallsim/studio/ui/flow-lines'

/** Which side of the chart is land, and how many pixels of it. */
export interface Shore { side: 'right' | 'bottom', wide: number }
const step = 9, past = 24
const join = (points: readonly (readonly [number, number])[]) => points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')
const rough = (at: number, seed: number) => 1.1 * (noise(at * .031, seed) - .5) + .45 * (noise(at * .11, seed + 7) - .5) + .16 * (noise(at * .37, seed + 3) - .5)

/** How far the rock beside the falls reaches into the pool, in metres from the lip. */
const cliff = (x: number, half: number) => {
  const away = Math.max(0, Math.abs(x - lip.x) - half)
  return .06 + .3 * away ** 1.2 / (1 + .16 * away) + Math.min(1, away) * .62 * rough(34 * x + 400, 2.5)
}

/** The coast of the chart: the rock on both sides of the falls, which moves
 * with the view, and the shore along one side of the picture, which does not. */
export function chartLand({ width, height }: Box, { left, top, scale }: PoolView, { side, wide }: Shore, half: number) {
  const down = (z: number) => (z - top) * scale, across = (x: number) => (x - left) * scale
  const reach = half + .1, west = across(lip.x - reach), east = across(lip.x + reach), roof = Math.min(-past, down(lip.z) - 400)
  const edge = (from: number, to: number) => {
    const count = Math.max(1, Math.ceil((to - from) / step))
    return Array.from({ length: count + 1 }, (_, i) => {
      const x = from + (to - from) * i / count
      return [x, down(lip.z + cliff(left + x / scale, reach))] as const
    })
  }
  // The river comes down between two rough banks.
  const bank = (x: number, way: number) => Array.from({ length: 12 }, (_, i) => {
    const up = i / 11 * Math.min(400, down(lip.z) + past)
    return [x + way * (.05 * up + 9 * rough(up * 1.7 + 60 * way, 9)), down(lip.z) - up] as const
  })
  const cliffs = west > -past ? edge(-past, west) : [], rocks = east < width + past ? edge(Math.max(-past, east), width + past) : []
  // Every piece runs the same way round, so that they stay whole where they meet.
  const parts = [
    cliffs.length ? `M${-past} ${roof}H${west.toFixed(1)}L${join(bank(west, -1).reverse())}L${join([...cliffs].reverse())}Z` : '',
    rocks.length ? `M${width + past} ${roof}L${join([...rocks].reverse())}L${join(bank(east, 1))}V${roof}Z` : '',
  ]
  const long = side === 'right' ? height : width, coast = Array.from({ length: Math.ceil((long + 2 * past) / step) + 1 }, (_, i) => {
    const at = i * step - past, inland = wide - 26 * rough(at, 4.5)
    return side === 'right' ? [width - inland, at] as const : [at, height - inland] as const
  })
  parts.push(side === 'right' ? `M${width + past} ${-past}V${height + past}L${join(coast.reverse())}Z` : `M${-past} ${height + past}L${join(coast)}V${height + past}Z`)
  // Short strokes on the rock, as charts draw a cliff.
  const strokes = [...cliffs, ...rocks].filter(([x, y], i) => i % 2 === 0 && y > -past && (side !== 'right' || x < width - wide - 8))
    .map(([x, y], i) => `M${x.toFixed(1)} ${(y - 2).toFixed(1)}l${(3 * (noise(i * 1.7, 3) - .5)).toFixed(1)} ${(-6 - 5 * noise(i * 2.3, 8)).toFixed(1)}`).join('')
  return { land: parts.join(''), strokes }
}

/** Metres that a scale names, at least so many pixels apart. */
export function scaleMarks(from: number, length: number, scale: number, room = 90) {
  const every = [1, 2, 5, 10, 20].find((metres) => metres * scale >= room) ?? 50, first = Math.ceil((from + 14 / scale) / every)
  return Array.from({ length: Math.max(0, Math.floor((from + (length - 14) / scale) / every) - first + 1) }, (_, i) => (first + i) * every)
}
