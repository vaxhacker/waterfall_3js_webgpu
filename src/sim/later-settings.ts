import { analog } from './analog-design'
import { dyeEddyDefaults } from './dye'
import { deer, deerChoices } from './deer'
import { iceCone } from './ice-cone'
import { insertDefaults } from './insert-design'
import { mixerDefaults } from './mixer'
import { scriptureRhythm } from './scripture-design'
import { scriptureWordsDefaults } from './scripture-words'
import { groupDefaults } from './setting-groups'
import { lakeCliff } from './lake-cliff'
import { mossDefaults } from './moss'
import { placedDeerDefaults } from './placed-deer'
import { placedTreesDefaults } from './placed-trees'
import { xmas, xmasChoices } from './christmas'
import { redwoodChoices, redwoods } from './redwoods'
import { rockSlide } from './rock-slide'
import { waterStain } from './water-stain'
import { wf2080 } from './wf2080-design'

type StripKey = keyof typeof mixerDefaults | keyof typeof insertDefaults | keyof typeof analog.defaults
/** One strip's own faders, sends, saturation and effects, as they start. */
function strip<const Id extends string>(id: Id) {
  const groups = ['Mix', 'Fx', 'Tone'] as const
  const own = Object.entries({ ...mixerDefaults, ...insertDefaults, ...analog.defaults })
    .filter(([key]) => groups.some(group => key.startsWith(`audio${group}${id}`)))
  return Object.fromEntries(own) as Record<Extract<StripKey, `audio${typeof groups[number]}${Id}${string}`>, number>
}

/** Settings added after scenes were already being shared. Links, files and
 * tours leave one out only when it is off, whatever their scene uses today. */
export const laterDefaults = {
  ...groupDefaults,
  ...wf2080.defaults,
  ...dyeEddyDefaults,
  ...strip('Wf2080'),
  ...scriptureRhythm.defaults,
  ...scriptureWordsDefaults,
  ...mossDefaults,
  ...placedDeerDefaults,
  ...deer.defaults,
  ...deerChoices,
  ...rockSlide.defaults,
  ...lakeCliff.defaults,
  ...waterStain.defaults,
  ...iceCone.defaults,
  ...redwoods.defaults,
  ...redwoodChoices,
  ...placedTreesDefaults,
  ...xmas.defaults,
  ...xmasChoices,
}
