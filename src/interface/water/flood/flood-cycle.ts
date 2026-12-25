import { flood, floodLimit, prescribedFlood } from '../../../simulation/water/flood/flood-memory'
import { worksRunning } from '../../../simulation/water/headworks/headworks-design'
import type { Settings } from '../../../simulation/settings/settings'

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

/** One flood across the whole width of a strip, and how wet it leaves the
 * rock halfway up. Drying starts when the water leaves that rock and lasts
 * until a tenth of the wetness is left, or until the next flood covers it. */
export function floodShape(source: Settings, width: number, height: number, samples = 160) {
  const s = { ...source, floodEnabled: true, hardFloor: false }, period = s.floodPeriod
  const top = floodLimit({ ...s, worksEnabled: false }), half = (s.floodBase + top) / 2, surge = top - s.floodBase
  // Time only. The picture shows how high the water goes.
  const x = (t: number) => t / period * width, y = (level: number) => height * (.86 - (surge ? .78 * (level - s.floodBase) / surge : 0))
  const level = (t: number) => prescribedFlood(s, t)
  const { turn, low } = floodTimes(s), leaves = (turn + low) / 2
  const dried = Math.min(period, leaves + s.floodDry * Math.log2(10))
  let wet = 0
  const step = period / samples, damp: number[] = [], line: string[] = []
  for (let i = -2 * samples; i <= samples; i++) {
    const t = i * step
    wet = level(t) > half ? 1 - (1 - wet) * 2 ** (-step / s.floodSoak) : wet * 2 ** (-step / s.floodDry)
    if (i < 0) continue
    damp.push(surge && t >= turn ? wet : 0)
    line.push(`${x(t).toFixed(1)},${y(level(Math.min(t, period - 1e-6))).toFixed(1)}`)
  }
  return { x, y, top: y(top), level, line, damp, leaves, dried }
}
