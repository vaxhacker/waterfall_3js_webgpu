import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { redwoodsGrow } from '@waterfallsim/studio/scene/redwoods'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import { automated } from '@waterfallsim/studio/scene/moss-growth'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const palmKinds = ['Coconut', 'Royal', 'Fan', 'Date', 'Clump', 'Jungle'] as const
export type PalmKind = (typeof palmKinds)[number]
export const palmPlaces = ['Along the banks', 'In groves', 'Over the water', 'Framing the falls', 'Far shore', 'On the cliff'] as const
export type PalmPlace = (typeof palmPlaces)[number]

/** Everything here starts neutral, so a scene keeps the palms it has until one is moved. */
export const palmDials = defineDials({
  palmShare: [0, 'Second share', 0, 100, 1, '%',
    'Set how many of the palms are the second palm.'],
  palmUnder: [0, 'Undergrowth', 0, 100, 1, '%',
    'Grow big-leaved plants around the feet of the palms.'],
  palmSkirt: [0, 'Old fronds', 0, 1, .01, '×',
    'Keep dead brown fronds hanging against the trunk.'],
  palmFruit: [0, 'Fruit', 0, 12, 1, '',
    'Hang coconuts, dates or berries under each crown, whichever its kind bears.'],
  palmShade: [0, 'Leaf shade', 0, 1, .01, '×',
    'Let the crowns cast shade, with sun coming through between the leaflets.'],
  palmSnow: [0, 'Snow on palms', 0, 1, .01, '×',
    'Settle snow on the fronds and let its weight pull them down.'],
  palmWind: [0, 'Palm wind', 0, 100, 1, '%',
    'Blow gusts through the grove. Zero keeps the light sway, 25 is a trade wind and 100 a storm.'],
  palmSide: [0, 'Palm side', -1, 1, .05, '',
    'Move the palms toward the left or the right bank. At zero they stand on both.'],
  palmDistance: [0, 'Palm distance', -1, 1, .05, '',
    'Move the palms down to the edge of the water or farther back. At zero they stand where their place puts them.'],
  palmSpread: [1, 'Palm spread', .4, 2, .05, '×',
    'Stand the palms close together or far apart.'],
  palmSeed: [0, 'Palm arrangement', 0, 15, 1, '',
    'Stand the same palms in another order.'],
})
/** Moving a palm is moving ground: automation would make the trees jump. */
export const palmTerrain = ['palmSide', 'palmDistance', 'palmSpread', 'palmSeed'] as const
export const palmSettings = settingGroup({
  lock: 'Plants',
  dials: palmDials,
  choices: {
    palmKind: ['Coconut', 'Kind of palm', palmKinds, 'Choose the palm that grows here. Every other palm setting works on every kind.'],
    palmOther: ['Fan', 'Second palm', palmKinds, 'Choose the palm mixed in by Second share. At 0% none of it grows.'],
    palmPlace: ['Along the banks', 'Where palms stand', palmPlaces,
      'Choose where the palms stand: along both banks, in groves, leaning out over the water, on either side of the picture, at the foot of the falls, or up on the cliff.'],
  },
  ground: palmTerrain,
  words: 'palm trees fronds coconut royal date jungle beach island tropical plants',
})
export const palmDefaults = palmSettings.defaults
/** At a second share of zero only the first kind grows. */
export const palmChoices = palmSettings.starts

const newDials = Object.keys(palmDials.controls) as (keyof typeof palmDials.controls)[]
/** Whether the palms still stand where they stood before they could be placed. */
export const palmsUnmoved = (s: Settings) => s.palmPlace === palmChoices.palmPlace && palmTerrain.every((key) => s[key] === palmDials.defaults[key])
/** The palms a scene had before these settings are drawn as they always were.
 * The first setting that is moved hands them over to the grove. One that is
 * automated counts as moved, or the palms would change whenever it passes 0.
 * Among redwoods they are in the grove too, because only there they step out of a trunk. */
export const palmGrove = (s: Settings) => s.palms >= 1 &&
  (redwoodsGrow(s) || s.palmKind !== palmChoices.palmKind || !palmsUnmoved(s) || newDials.some((key) => s[key] !== palmDials.defaults[key] || automated(s, key)))

/** Whether the shade of the crowns moves over the ground. */
export const palmsMove = (s: Settings) => palmGrove(s) && s.palmShade > 0 && s.palmTempo > 0 && (s.palmWind > 0 || s.sway * s.palmSway > 0)
