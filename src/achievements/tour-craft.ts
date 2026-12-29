import { once } from '@waterfallsim/studio/scene/once'
import { tours, type Cue, type Tour } from '@waterfallsim/studio/scene/tours'
import { tourTiming } from '@waterfallsim/studio/scene/tour-timing'
import { transitionDuration } from '@waterfallsim/studio/scene/transition'
import type { Feat } from '@waterfallsim/studio/achievements/catalog'

/** A long tour needs stops, not one very long hold. */
const longestHold = 15

/** Whether two stops hold the same. Saving puts the fields of a stop in another
 * order, also those inside its camera move and settings. */
const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  const one = a as Record<string, unknown>, other = b as Record<string, unknown>
  return [...Object.keys(one), ...Object.keys(other)].every((key) => same(one[key], other[key]))
}

/** The built-in stops by scene and timing. A stop builds thousands of settings
 * when they are first read and keeps them, so read only those that may match. */
const timing = ({ scene, hold, mode, out, in: incoming }: Cue) => JSON.stringify([scene, hold, mode, out, incoming])
const shippedStops = once(() => {
  const stops = new Map<string, Cue[]>()
  for (const cue of tours.flatMap(({ cues }) => cues)) {
    const key = timing(cue)
    stops.set(key, [...(stops.get(key) ?? []), cue])
  }
  return stops
})
const isShipped = (cue: Cue) =>
  !!shippedStops().get(timing(cue))?.some((stop) => same(stop, cue))

/** What a person put into a tour. Stops copied from a built-in tour do not
 * count until something about them changes. */
export function tourCraft(tour: Tour): Partial<Record<Feat, number>> {
  const { cues, loop } = tour
  const own = cues.filter((cue) => !isShipped(cue))
  const brisk = own.filter(({ hold }) => hold <= longestHold)
  const transitions = new Set(own.map(({ mode }) => mode)).size
  // The ruler shows hundredths. A loop also plays the last exit back to
  // the start. Presenter waits and early attacks take it off that clock.
  const minuteLoop = loop && own.length === cues.length && transitions >= 4 &&
    new Set(own.map(({ scene }) => scene)).size >= 8 && !cues.some(cue => cue.wait || cue.accentWindow) &&
    Math.round(tourTiming(tour).total * 100) === 6000
  return {
    cues: own.length,
    moves: own.filter(({ shot }) => shot).length,
    transitions,
    minuteLoop: Number(minuteLoop),
    tourMinutes: brisk.reduce((sum, cue) => sum + cue.hold + transitionDuration(cue), 0) / 60,
  }
}
