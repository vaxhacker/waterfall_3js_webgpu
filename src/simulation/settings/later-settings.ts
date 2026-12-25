/**
 * Settings that came after scenes were being shared, with the values that
 * older links and files get for them.
 */
import { analog } from '../effects/analog-design'
import { dyeEddyDefaults } from '../water/dye/dye'
import { insertDefaults } from '../sound/mixer/insert-design'
import { mixerDefaults } from '../sound/mixer/mixer'
import { sceneryDefaults } from '../land/terrain/scenery'
import { scriptureRhythm } from '../instruments/scripture/scripture-design'
import { scriptureWordsDefaults } from '../instruments/scripture/scripture-words'
import { groupDefaults } from './setting-groups'
import { wf2080 } from '../instruments/wf2080/wf2080-design'

type StripKey = keyof typeof mixerDefaults | keyof typeof insertDefaults | keyof typeof analog.defaults
/** One strip's own faders, sends, saturation and effects, as they start. */
function strip<const Id extends string>(id: Id) {
  const groups = ['Mix', 'Fx', 'Tone'] as const
  const own = Object.entries({ ...mixerDefaults, ...insertDefaults, ...analog.defaults })
    .filter(([key]) => groups.some(group => key.startsWith(`audio${group}${id}`)))
  return Object.fromEntries(own) as Record<Extract<StripKey, `audio${typeof groups[number]}${Id}${string}`>, number>
}

const { bloomReach, sunRelief, contactShade, localContrast } = sceneryDefaults
/** The depth and glow of 1.8.0. Three scenes that are older use them. */
export const depthDefaults = { bloomReach, sunRelief, contactShade, localContrast }

/** Settings added after scenes were already being shared. Links, files and
 * tours leave one out only when it is off, whatever their scene uses today. */
export const laterDefaults = {
  ...groupDefaults,
  ...wf2080.defaults,
  ...dyeEddyDefaults,
  ...strip('Wf2080'),
  ...scriptureRhythm.defaults,
  ...scriptureWordsDefaults,
  ...depthDefaults,
}
