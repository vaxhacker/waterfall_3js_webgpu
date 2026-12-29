import { palmChoices, palmDials } from '@waterfallsim/studio/scene/palms'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { Field } from '@waterfallsim/studio/ui/fields'

/** Each group of sliders with the names they have in this window. */
export const palmGroups = {
  Grove: { palmSide: 'Side', palmDistance: 'Distance', palmSpread: 'Spread', palmSeed: 'Arrangement' },
  Mix: { palmShare: 'Second share', palmUnder: 'Undergrowth' },
  Trunk: {
    palmHeight: 'Trunk height', palmGirth: 'Trunk width', palmTaper: 'Trunk taper', palmCurve: 'Trunk curve', palmLean: 'Lean to pool',
    palmBark: 'Bark ridges', palmRoots: 'Roots',
  },
  Crown: {
    palmFronds: 'Fronds per crown', palmReach: 'Frond length', palmWidth: 'Frond width', palmDroop: 'Frond droop', palmTwist: 'Crown rotation',
    palmSkirt: 'Old fronds', palmFruit: 'Fruit', palmSnow: 'Snow',
  },
  Leaf: {
    palmRibs: 'Leaflet pairs', palmSplits: 'Split leaves', palmLight: 'Backlit leaves', palmShade: 'Leaf shade', palmTint: 'Frond tint', palmDry: 'Dry tips',
  },
  Wind: { palmWind: 'Wind', palmSway: 'Palm sway', palmTempo: 'Palm tempo' },
} as const satisfies Record<string, Partial<Record<Parameter, string>>>
export type PalmGroup = keyof typeof palmGroups

export const frondzKeys: readonly Field[] = [
  'palms', 'palmKind', 'palmOther', 'palmPlace', ...Object.values(palmGroups).flatMap(group => Object.keys(group) as Parameter[]),
]

/** Automation can bring the palms up from zero, so it counts as planted. */
export const palmsPlanted = (s: Settings) => s.palms >= 1 || !!s.routes.palms
/** Why a slider would change nothing right now. */
export const frondzIdle = (key: Field, s: Settings) => key !== 'palms' && !palmsPlanted(s) ? 'Plant palms first.' : undefined

/** A look sets the palms and the height of the sun. It leaves the arrangement alone. */
type LookPatch = Partial<Omit<Settings, 'palmSeed'>>
const { palmSeed: _, ...grove } = palmDials.defaults
const look = (patch: LookPatch): LookPatch => ({
  ...grove, ...palmChoices, palmHeight: 1, palmGirth: 1, palmTaper: .51, palmCurve: 1, palmLean: .3, palmBark: 1, palmRoots: 0, palmFronds: 13,
  palmReach: 1, palmWidth: 1, palmDroop: 1, palmTwist: 0, palmRibs: 40, palmSplits: 1.2, palmLight: 1.2, palmTint: 0, palmDry: .1, palmSway: 1,
  palmTempo: 1, ...patch,
})

export const palmLooks: Readonly<Record<string, LookPatch>> = {
  'Under the canopy': look({
    palms: 14, palmKind: 'Jungle', palmShare: 20, palmPlace: 'In groves', palmUnder: 90, palmSkirt: .5, palmFruit: 6, palmShade: 1,
    palmWind: 15, elevation: 46,
  }),
  'Still lagoon': look({
    palms: 9, palmPlace: 'Over the water', palmLean: .5, palmCurve: 1.4, palmReach: 1.1, palmFruit: 5, palmUnder: 35, palmShade: .8,
    palmSway: .5, elevation: 16,
  }),
  'Beach at noon': look({
    palms: 14, palmPlace: 'Over the water', palmShare: 20, palmHeight: 1.2, palmLean: .4, palmFruit: 7, palmUnder: 20, palmSkirt: .1,
    palmShade: 1, palmWind: 28, elevation: 64,
  }),
  'Hurricane season': look({
    palms: 14, palmPlace: 'Framing the falls', palmLean: .5, palmDroop: 1.2, palmSplits: 1.7, palmDry: .3, palmSkirt: .35, palmFruit: 2, palmUnder: 60, palmShade: .5,
    palmWind: 96, elevation: 22,
  }),
  'Three dry years': look({
    palms: 10, palmKind: 'Fan', palmOther: 'Date', palmShare: 30, palmPlace: 'In groves', palmSkirt: 1, palmDry: .8, palmTint: -30,
    palmLight: .7, palmShade: .6, palmWind: 14, elevation: 42,
  }),
  'Neon avenue': look({
    palms: 16, palmKind: 'Royal', palmSpread: 1.3, palmHeight: 1.2, palmLean: 0, palmCurve: .2, palmTint: 55, palmLight: 3, palmDry: 0,
    palmWind: 20, elevation: 7,
  }),
  'Snow in the palm house': look({
    palms: 12, palmKind: 'Jungle', palmOther: 'Clump', palmShare: 40, palmPlace: 'Framing the falls', palmUnder: 80, palmSnow: .8,
    palmShade: .5, palmSway: .4, elevation: 14,
  }),
  'Royal drive': look({
    palms: 16, palmKind: 'Royal', palmSpread: 1.5, palmHeight: 1.25, palmLean: 0, palmCurve: .1, palmShade: .9, palmWind: 18, elevation: 48,
  }),
  'Date harvest': look({
    palms: 12, palmKind: 'Date', palmPlace: 'In groves', palmSpread: 1.2, palmBark: 1.4, palmFruit: 12, palmSkirt: .2, palmUnder: 15,
    palmShade: .8, palmWind: 10, elevation: 30,
  }),
}
