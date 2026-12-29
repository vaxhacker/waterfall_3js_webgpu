import { lip } from '@waterfallsim/studio/scene/pool-flow'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Box, PoolView } from '@waterfallsim/studio/ui/flow-lines'

/** Pixels around the ring of the whirlpool that its handles take. */
const hands = 76
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(Math.max(low, high), value))

/** What the chart shows: the falls at the top and the water before them. It
 * moves and widens only as far as the whirlpool needs. */
export function poolView({ width, height }: Box, { whirlX, whirlZ, whirlRadius }: Pick<Settings, 'whirlX' | 'whirlZ' | 'whirlRadius'>): PoolView {
  const roof = Math.min(74, height * .12), edge = 24
  const usual = Math.min(width / 11.4, (height - roof) / 10.6)
  // The largest whirlpool still fits, with its handles.
  const scale = Math.min(usual, Math.max(8, (Math.min(width, height) - 2 * edge - 2 * hands) / 2 / Math.max(.5, whirlRadius)))
  const reach = whirlRadius + hands / scale, room = edge / scale
  return {
    left: clamp(lip.x + .4 - width / 2 / scale, whirlX + reach - width / scale + room, whirlX - reach - room),
    top: clamp(lip.z - roof / scale, whirlZ + reach - height / scale + room, whirlZ - reach - room),
    scale,
  }
}
const far = (a: PoolView, b: PoolView) => Math.max(Math.abs(a.left - b.left) * b.scale, Math.abs(a.top - b.top) * b.scale, 300 * Math.abs(a.scale / b.scale - 1))
/** A step from one view towards another. The last one arrives. */
export function nearer(from: PoolView, to: PoolView, seconds: number): PoolView {
  if (far(from, to) < .4) return to
  const part = 1 - Math.exp(-9 * seconds), go = (a: number, b: number) => a + part * (b - a)
  return { left: go(from.left, to.left), top: go(from.top, to.top), scale: go(from.scale, to.scale) }
}
