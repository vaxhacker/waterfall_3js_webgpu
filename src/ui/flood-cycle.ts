import { flood, floodLimit, prescribedFlood } from '../sim/flood-memory'
import { worksRunning } from '../sim/headworks-design'
import type { Settings } from '../sim/settings'

export const floodKeys = ['floodEnabled', ...Object.keys(flood.controls)] as (keyof typeof flood.defaults | 'floodEnabled')[]
export type FloodKey = keyof typeof flood.defaults
/** The four that shape the water. HEADWORKS takes them over. */
export const waterline: readonly FloodKey[] = ['floodBase', 'floodPulse', 'floodPeriod', 'floodHold']

/** Times of one flood in seconds, from the first rise. */
export function floodTimes(s: Settings) {
  const hold = s.floodPeriod * s.floodHold / 100, moving = s.floodPeriod - hold
  const crest = .32 * moving, turn = crest + hold
  return { crest, turn, low: turn + .48 * moving, end: s.floodPeriod }
}

/** What the water is doing now, in a word or two. */
export function floodState(s: Settings, time: number) {
  if (s.hardFloor) return 'Hard floor'
  if (worksRunning(s)) return 'HEADWORKS'
  if (!s.floodEnabled) return 'Off'
  if (!s.floodPulse) return 'Steady'
  const at = time - Math.floor(time / s.floodPeriod) * s.floodPeriod, { crest, turn, low } = floodTimes(s)
  return at < crest ? 'Flooding' : at < turn ? 'High water' : at < low ? 'Draining' : 'Drying'
}

/** Whether the flood cycle itself sets the water. */
export const cycling = (s: Settings) => s.floodEnabled && !s.hardFloor && !worksRunning(s)

/** One flood and how wet it leaves the rock halfway up, sampled for a strip
 * that is `width` wide and `height` tall. Longer cycles are drawn wider, and
 * the next flood begins after the first. */
export function floodShape(source: Settings, width: number, height: number, samples = 160) {
  const s = { ...source, floodEnabled: true, hardFloor: false }
  const [, low, high] = flood.controls.floodPeriod
  const share = .5 + .42 * Math.log(s.floodPeriod / low) / Math.log(high / low), span = s.floodPeriod / share
  const top = floodLimit({ ...s, worksEnabled: false }), half = (s.floodBase + top) / 2, surge = top - s.floodBase
  // Time only. The picture shows how high the water goes.
  const x = (t: number) => t / span * width, y = (level: number) => height * (.86 - (surge ? .78 * (level - s.floodBase) / surge : 0))
  const level = (t: number) => prescribedFlood(s, t)
  const line = Array.from({ length: samples + 1 }, (_, i) => i / samples * span)
  // Run two floods first, so the strip starts as wet as the last one left it.
  let wet = 0
  const step = span / samples, damp: number[] = []
  for (let t = -2 * s.floodPeriod; t <= span + step / 2; t += step) {
    wet = level(t) > half ? 1 - (1 - wet) * 2 ** (-step / s.floodSoak) : wet * 2 ** (-step / s.floodDry)
    if (t > -step / 2) damp.push(wet)
  }
  return {
    x, y, share, top: y(top), base: y(s.floodBase), level,
    line: line.map(t => `${x(t).toFixed(1)},${y(level(t)).toFixed(1)}`),
    damp: s.floodPulse ? damp : damp.map(() => 0),
  }
}
