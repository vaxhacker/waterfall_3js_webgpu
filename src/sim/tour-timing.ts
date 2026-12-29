import { minHold } from '@waterfallsim/studio/scene/slides'
import { fadeTimes, type Cue, type Tour, type TourPlayer } from '@waterfallsim/studio/scene/tours'
import { transitionDuration } from '@waterfallsim/studio/scene/transition'

/** Nominal pass through the player. A presenter can wait and an attack can
 * advance a hold early. Neither changes the stored times on the ruler. */
export function tourTiming(tour: Tour) {
  const { cues, loop } = tour
  let total = 0
  const intervals = cues.map((cue, index) => {
    const start = total
    const exit = start + cue.hold
    const next = index + 1 < cues.length ? index + 1 : loop ? 0 : undefined
    const duration = next === undefined ? 0 : transitionDuration(cue)
    total = exit + duration
    return { cue, index, start, exit, duration, end: total, next, fades: fadeTimes(tour, index) }
  })
  return { total, intervals, waits: cues.some(c => c.wait) }
}
export type TourTiming = ReturnType<typeof tourTiming>
export type Interval = TourTiming['intervals'][number]

/** Half-open intervals. On the far right edge keep the last cue selected,
 * including an instantaneous final stop. */
export function atTime({ intervals }: TourTiming, seconds: number) {
  const item = intervals.find(part => seconds < part.end) ?? intervals.at(-1)
  if (!item) throw Error('A tour needs at least one scene.')
  return item
}

/** Where the player stands inside its cue. On the way in, its progress
 * belongs to the entrance and the first cue has not started. */
export const liveOffset = (player: Pick<TourPlayer, 'entering' | 'progress'>, item: Interval) =>
  player.entering ? 0 : limit(player.progress, 0, 1) * (item.end - item.start)

export const limit = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export const hundredths = (n: number) => Number(n.toFixed(2))
export const trimHold = (cue: Cue, seconds: number) => limit(hundredths(seconds), minHold(cue), 180)

// Moving the handoff changes the two sides of a join in opposite directions.
// Keep the exact total, even for imported or musically timed fractions.
export function splitJoin(cue: Cue, at: number) {
  const total = cue.in + cue.out
  const out = limit(hundredths(at), Math.max(0, total - 10), Math.min(10, total))
  const remaining = limit(total - out, 0, 10)
  // Suppress decimal subtraction noise without rounding musical fractions.
  const nearest = hundredths(remaining)
  return { out, in: Math.abs(nearest - remaining) < 1e-12 ? nearest : remaining }
}
