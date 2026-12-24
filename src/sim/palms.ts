import { defineDials } from './dials'
import type { Settings } from './settings'

export const palmKinds = ['Coconut', 'Royal', 'Fan', 'Date', 'Clump', 'Jungle'] as const
export type PalmKind = (typeof palmKinds)[number]
export const palmPlaces = ['Banks', 'Groves', 'Over the water', 'Frame'] as const
export type PalmPlace = (typeof palmPlaces)[number]

/** At a second share of zero only the first kind grows. */
export const palmChoices = {
  palmKind: 'Coconut' as PalmKind,
  palmOther: 'Fan' as PalmKind,
  palmPlace: 'Banks' as PalmPlace,
}

/** Everything here starts at nothing, so a scene keeps the palms it has until one is raised. */
export const palmDials = defineDials({
  palmShare: [0, 'Second kind', 0, 100, 1, '%',
    'Set how many of the palms are the second kind.'],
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
})
export const palmDefaults = { ...palmDials.defaults, ...palmChoices }

const newDials = Object.keys(palmDials.controls) as (keyof typeof palmDials.controls)[]
/** The palms a scene had before these settings are drawn as they always were.
 * The first setting that is moved hands them over to the grove. One that is
 * automated counts as moved, or the palms would change whenever it passes 0. */
export const palmGrove = (s: Settings) => s.palms >= 1 &&
  (s.palmKind !== 'Coconut' || s.palmPlace !== 'Banks' || newDials.some((key) => s[key] > 0 || s.routes[key]))

/** Whether the shade of the crowns moves over the ground. */
export const palmsMove = (s: Settings) => palmGrove(s) && s.palmShade > 0 && s.palmTempo > 0 && (s.palmWind > 0 || s.sway * s.palmSway > 0)
