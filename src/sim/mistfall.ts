import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

/** A cloud supplied above the brink, independently of the water and impact spray. */
export const mistfallDials = defineDials({
  mistfall: [0, 'Mistfall density', 0, 2, .01, '×',
    'Spill a bank of fog over the lip. The cloud keeps falling even at zero flow. In Natural mode crosswind carries it sideways.'],
  mistfallSpeed: [1, 'Mistfall speed', .2, 2.5, .01, '×',
    'Set how quickly the folds roll over the lip and down the face. In Natural mode slower mist drifts farther.'],
  mistfallWidth: [1, 'Mistfall width', .2, 2, .01, '×',
    'Cover a fraction of the lip or let the cloud spill past both ends.'],
  mistfallSpread: [2.8, 'Mistfall reach', 0, 6, .1, 'm',
    'Set how far the cold air spreads across the pool or floor before it clears.'],
  mistfallSource: [0, 'Mistfall source', -1, 1, .01, '',
    'Move the centre of the cloud along the lip. −1 starts at the left end, 0 in the middle and 1 at the right end.'],
  mistfallAim: [0, 'Mistfall landing', -4, 4, .01, 'm',
    'Place the landing left or right of the source in Directed mode. Zero drops straight down.'],
  mistfallThrow: [1.35, 'Mistfall throw', .5, 3, .01, 'm',
    'Set how far the mist rolls out from the cliff before turning across the pool.'],
  mistfallHeading: [0, 'Mistfall heading', -75, 75, 1, '°',
    'Steer the low fog after it lands. Negative angles turn left and positive angles turn right.'],
  mistfallDirected: [0, 'Directed mistfall', 0, 1, 1, '',
    'Choose Natural (0) to follow the scene wind or Directed (1) to hold the landing when speed or wind changes.'],
  mistfallCurl: [1, 'Mistfall curl', 0, 2, .01, '×',
    'Shape the folds, from a smooth curtain to tangled eddies. The landing stays in place.'],
  mistfallBankLeft: [0, 'Left bank mist', 0, 2, .01, '×',
    'Raise low mist along the left edge of the river, or the pool shore when there is no upstream river.'],
  mistfallBankRight: [0, 'Right bank mist', 0, 2, .01, '×',
    'Raise low mist along the right edge. Both sides work independently of the falling curtain.'],
  mistfallBankWidth: [1.2, 'Bank mist width', .35, 3, .01, 'm',
    'Spread mist away from each bank towards the middle of the channel.'],
  mistfallBankHeight: [.85, 'Bank mist height', .25, 2.5, .01, 'm',
    'Keep the fog low over the water or let it billow above the banks.'],
})

export const mistfallSettings = settingGroup({
  lock: 'Falls & river',
  dials: mistfallDials,
  words: 'Farbank mistfall falling mist fog cloud bank cascade brink crest landing direction',
})
