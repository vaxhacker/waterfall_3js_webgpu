import { deer, deerKinds, type DeerKind } from '@waterfallsim/studio/scene/deer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { sliderGroups } from '@waterfallsim/studio/ui/slider-groups'

export const hushKeys = [
  'deer', 'deerKind', 'deerAlert', 'deerMovement', 'deerAntlers', 'deerVelvet', 'deerSize', 'deerWinter',
  'deerColor', 'deerSpots', 'deerFur', 'deerWet',
] as const satisfies readonly Field[]
export const { watching, antlers, coat } = sliderGroups(
  'hush', hushKeys, ['watching', 'antlers', 'coat'],
  ['deer', 'deerKind'],
)

export const kindNames: Record<DeerKind, string> = { 'White-tailed deer': 'White-tailed', 'Red deer': 'Red', 'Fallow deer': 'Fallow' }
export { deerKinds }

/** Why a slider would change nothing right now. Automation can bring a
 * setting back from zero, so it counts as raised. */
export function hushIdle(key: Field, s: Settings) {
  if (key === 'deerAlert' && !s.deerMovement && !s.routes.deerMovement) return 'Raise Movement first. At 0 they stand completely still.'
  if (key === 'deerVelvet' && !s.deerAntlers && !s.routes.deerAntlers) return 'Raise Antler age first.'
}

/** Ready-made looks. Each sets everything but where the deer stand, so none leaves traces of the one before. */
const look = (patch: Partial<Settings>): Partial<Settings> => ({ ...deer.defaults, deerKind: 'White-tailed deer', deerSize: 1.25, ...patch })
export const hushLooks = {
  'Buck in the mist': look({ deerAntlers: .8, deerAlert: .62, deerMovement: .4, deerWinter: .8, deerColor: .1 }),
  'Doe at dawn': look({ deerAntlers: .7, deerAlert: .5, deerWinter: .15 }),
  'Fawns in spots': look({ deerSpots: 1.3, deerAlert: .7, deerMovement: .7, deerColor: -.15 }),
  'Drinking at dusk': look({ deerAntlers: .55, deerAlert: .3, deerWinter: .35, deerWet: .15 }),
  'First snow': look({ deerAntlers: .9, deerWinter: 1, deerFur: 1.5, deerColor: .2, deerMovement: .3 }),
  'Velvet summer': look({ deerAntlers: .75, deerVelvet: 1, deerColor: -.1, deerFur: .8 }),
  'Red stag': look({ deerKind: 'Red deer', deerSize: 1, deerAntlers: 1, deerFur: 1.3, deerWinter: .3 }),
  'Fallow herd': look({ deerKind: 'Fallow deer', deerSize: 1.25, deerAntlers: .95, deerSpots: 1.2 }),
} satisfies Record<string, Partial<Settings>>
/** The arrangement that comes with each look to a scene without deer, and the next best where that does not fit. */
export const hushHerds: Readonly<Record<keyof typeof hushLooks, readonly string[]>> = {
  'Buck in the mist': ['Both banks'], 'Doe at dawn': ['Family', 'With a fawn', 'Resting'], 'Fawns in spots': ['With a fawn', 'Family'],
  'Drinking at dusk': ['Drinking', 'Both banks'], 'First snow': ['Resting', 'Family'], 'Velvet summer': ['Alone'],
  'Red stag': ['On the edge'], 'Fallow herd': ['Grazing', 'Family'],
}
