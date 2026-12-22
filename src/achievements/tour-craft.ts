import { tours, type Cue, type Tour } from '../sim/tours'
import { transitionDuration } from '../sim/transition'
import type { Feat } from './catalog'

/** A long tour needs stops, not one very long hold. */
const longestHold = 15

const signature = (cue: Cue) => JSON.stringify(Object.entries(cue).filter(([, value]) => value !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)))
let shipped: ReadonlySet<string> | undefined

/** What a person put into a tour. Stops copied from a built-in tour do not
 * count until something about them changes. */
export function tourCraft({ cues }: Tour): Partial<Record<Feat, number>> {
  shipped ??= new Set(tours.flatMap((tour) => tour.cues.map(signature)))
  const known = shipped
  const own = cues.filter((cue) => !known.has(signature(cue)))
  const brisk = own.filter(({ hold }) => hold <= longestHold)
  return {
    cues: own.length,
    moves: own.filter(({ shot }) => shot).length,
    transitions: new Set(own.map(({ mode }) => mode)).size,
    tourMinutes: brisk.reduce((sum, cue) => sum + cue.hold + transitionDuration(cue), 0) / 60,
  }
}
