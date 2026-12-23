import { tours, type Cue, type Tour } from '../sim/tours'
import { tourTiming } from '../sim/tour-timing'
import { transitionDuration } from '../sim/transition'
import type { Feat } from './catalog'

/** A long tour needs stops, not one very long hold. */
const longestHold = 15

const signature = (cue: Cue) => JSON.stringify(Object.entries(cue).filter(([, value]) => value !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)))
let shipped: ReadonlySet<string> | undefined

/** What a person put into a tour. Stops copied from a built-in tour do not
 * count until something about them changes. */
export function tourCraft(tour: Tour): Partial<Record<Feat, number>> {
  const { cues, loop } = tour
  shipped ??= new Set(tours.flatMap((tour) => tour.cues.map(signature)))
  const known = shipped
  const own = cues.filter((cue) => !known.has(signature(cue)))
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
