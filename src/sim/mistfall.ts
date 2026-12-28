import { defineDials } from './dials'
import { settingGroup } from './setting-group'

/** A cloud supplied above the brink, independently of the water and impact spray. */
export const mistfallDials = defineDials({
  mistfall: [0, 'Mistfall density', 0, 2, .01, '×',
    'Spill a bank of fog over the lip. The cloud keeps falling even at zero flow. Crosswind carries it sideways.'],
  mistfallSpeed: [1, 'Mistfall speed', .2, 2.5, .01, '×',
    'Set how quickly the folds roll over the lip and down the face. Slower mist drifts farther in the wind.'],
  mistfallWidth: [1, 'Mistfall width', .2, 2, .01, '×',
    'Cover a fraction of the lip or let the cloud spill past both ends.'],
  mistfallSpread: [2.8, 'Mistfall reach', 0, 6, .1, 'm',
    'Set how far the cold air spreads across the pool or floor before it clears.'],
})

export const mistfallSettings = settingGroup({
  lock: 'Falls & river',
  dials: mistfallDials,
  words: 'mistfall falling mist fog cloud bank cascade brink crest',
})

export const mistAlone = { ...mistfallDials.defaults, mistfall: 1.35, flow: 0 }
