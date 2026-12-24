import { redwoodChoices, redwoods } from '../sim/redwoods'
import type { Parameter, Settings } from '../sim/settings'
import type { Field } from './fields'

/** Each group of sliders with the names they have in this window. */
export const treeGroups = {
  Crown: { redwoodLimbs: 'First branches', redwoodCrown: 'Density', redwoodFog: 'Fog', redwoodSway: 'Sway' },
  Trunk: { redwoodGirth: 'Girth', redwoodBark: 'Bark depth', redwoodColor: 'Bark color', redwoodLean: 'Lean', redwoodMoss: 'Moss' },
  Foot: { redwoodFlare: 'Root flare', redwoodHollow: 'Burnt hollow', redwoodFerns: 'Ferns' },
  Grove: { redwoods: 'Redwoods', redwoodSeed: 'Arrangement' },
} as const satisfies Record<string, Partial<Record<Parameter, string>>>
export type TreeGroup = keyof typeof treeGroups

export const oldGrowthKeys = [
  'redwoods', 'redwoodHeight', 'redwoodGirth', 'redwoodLimbs', 'redwoodCrown', 'redwoodFog', 'redwoodSway',
  'redwoodBark', 'redwoodColor', 'redwoodLean', 'redwoodMoss', 'redwoodFlare', 'redwoodHollow', 'redwoodFerns',
  'redwoodLog', 'redwoodSeed', 'redwoodKind', 'redwoodPlace',
] as const satisfies readonly Field[]

/** Automation can bring the trees up from zero, so it counts as planted. */
export const planted = (s: Settings) => s.space === 'Gorge' && (!!s.redwoods || !!s.routes.redwoods)
/** What brings up trees that can be seen, those of a look or a few. They grow in the open gorge and in no other space. */
export const plantTrees = (s: Settings, look: LookPatch = { redwoods: s.redwoods || 9 }): Partial<Settings> =>
  ({ ...look, ...(s.space !== 'Gorge' && { space: 'Gorge' }) })

/** Why a slider would change nothing right now. The others still change the example. */
export function oldGrowthIdle(key: Field, s: Settings) {
  if (key === 'redwoodSeed' && !planted(s)) return 'Grow redwoods first.'
}

/** A look sets the trees, the height of the sun and the frost. It leaves the arrangement alone. */
type LookPatch = Partial<Omit<Settings, 'redwoodSeed'>>
const { redwoodSeed: _, ...grove } = redwoods.defaults
const look = (patch: LookPatch): LookPatch => ({ ...grove, ...redwoodChoices, redwoodLog: 'None', elevation: 38, frost: 0, ...patch })

export const treeLooks: Readonly<Record<string, LookPatch>> = {
  'One tree and the falls': look({
    redwoods: 1, redwoodHeight: 109, redwoodGirth: 7.5, redwoodBark: 1.2, redwoodColor: .7, redwoodFog: .3, redwoodFerns: .8,
  }),
  'Fog at dawn': look({
    redwoods: 16, redwoodHeight: 96, redwoodGirth: 5, redwoodFog: 1, redwoodMoss: .6, redwoodFerns: .9, elevation: 12,
  }),
  'Sun between the trunks': look({
    redwoods: 12, redwoodHeight: 100, redwoodGirth: 5.6, redwoodLimbs: 45, redwoodFog: .6, redwoodColor: .8, elevation: 28,
  }),
  'Down both banks': look({
    redwoods: 14, redwoodPlace: 'Along the banks', redwoodHeight: 88, redwoodGirth: 4.8, redwoodLean: .1, redwoodFog: .45,
  }),
  'The fallen giant': look({
    redwoods: 9, redwoodLog: 'In the pool', redwoodHeight: 90, redwoodGirth: 6.6, redwoodMoss: .95, redwoodFerns: 1, redwoodLean: .5,
  }),
  'Sequoias in snow': look({
    redwoods: 8, redwoodKind: 'Giant sequoia', redwoodHeight: 78, redwoodGirth: 8.4, redwoodLimbs: 44, redwoodColor: .95,
    redwoodMoss: .05, redwoodFog: .25, redwoodFerns: 0, frost: 70,
  }),
  'After the fire': look({
    redwoods: 11, redwoodHeight: 82, redwoodGirth: 5.8, redwoodLimbs: 62, redwoodCrown: .35, redwoodHollow: 1, redwoodBark: 1.6,
    redwoodColor: .2, redwoodMoss: 0, redwoodFerns: .15, redwoodFog: .55, redwoodLog: 'In the pool',
  }),
  'Young trees in wind': look({
    redwoods: 24, redwoodHeight: 42, redwoodGirth: 1.8, redwoodLimbs: 12, redwoodCrown: 1.3, redwoodFlare: .5, redwoodHollow: 0,
    redwoodLean: .7, redwoodFog: .2, redwoodSway: 2.6,
  }),
}
