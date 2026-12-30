import { isFall, low, sayFigure, type Entry } from '@waterfallsim/studio/encyclopedia/entry'
import { cases } from '@waterfallsim/studio/encyclopedia/models/waterfall'
import { leapOf } from '@waterfallsim/studio/encyclopedia/worked'

/** Use only a supported single drop. A published river total can span
 * several curtains, seasons or even different drops. Never silently pair
 * it with a width measured elsewhere. */
export function exampleFor(entry: Entry) {
  if (entry.id === 'niagara') return cases.horseshoe
  if (entry.id === 'kegon') return undefined // A ledge interrupts the reported height.
  if (isFall(entry)) {
    const drop = entry.drop && /plunge/i.test(entry.kind) ? entry.drop : leapOf(entry)
    if (drop === undefined) return
    return {
      label: `${entry.title} (height only)`,
      note: `Only the height comes from this article. ${typeof drop === 'number' ? 'Use the single drop of' : 'Use the low end of'} ${sayFigure(drop, 'm')}. Width, flow, pool and spray are examples. Assume an ideal level lip.`,
      // Keep a conversion from feet free of floating-point noise in the editable field.
      survey: { ...cases.channel.survey, height: Number(low(drop).toPrecision(12)) },
    }
  }
  switch (entry.id) {
    case 'air-fraction': return {
      label: 'A curtain full of air',
      note: 'The free overfall at 60% air on entry. Compare the thickness of the water alone with the width of the visible band in a side view.',
      survey: { ...cases.channel.survey, air: 60 },
    }
    case 'checking-models': case 'spray': case 'surges': case 'thinning-sheet': case 'ribbons': case 'white-water': return cases.lab
    case 'launch-angle': case 'impact': case 'behind-the-fall': return cases.shelf
    case 'plunge-pool': case 'hydropower': return cases.horseshoe
    case 'falling': case 'discharge': case 'cross-sections': case 'brink': return cases.channel
    default: return
  }
}
