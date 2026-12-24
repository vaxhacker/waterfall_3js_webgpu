import { deer, deerKinds, type DeerKind } from '../sim/deer'
import { deerGroups, writeDeer, type DeerRole, type DeerStance, type PlacedDeer } from '../sim/placed-deer'
import type { Settings } from '../sim/settings'
import type { Field } from './fields'

export const watching = ['deerAlert', 'deerMovement'] as const
export const antlers = ['deerAntlers', 'deerVelvet'] as const
export const coat = ['deerSize', 'deerWinter', 'deerColor', 'deerSpots', 'deerFur', 'deerWet'] as const
export const hushKeys = ['deer', 'deerKind', ...watching, ...antlers, ...coat] as const satisfies readonly Field[]

export const kindNames: Record<DeerKind, string> = { 'White-tailed deer': 'White-tailed', 'Red deer': 'Red', 'Fallow deer': 'Fallow' }
export { deerKinds }

/** Why a slider would change nothing right now. Automation can bring a
 * setting back from zero, so it counts as raised. */
export function hushIdle(key: Field, s: Settings) {
  if (key === 'deerAlert' && !s.deerMovement && !s.routes.deerMovement) return 'Raise Movement first. At 0 they stand completely still.'
  if (key === 'deerVelvet' && !s.deerAntlers && !s.routes.deerAntlers) return 'Raise Antler age first.'
}

const one = (role: DeerRole, stance: DeerStance, x: number, z: number, heading: number): PlacedDeer => ({ role, stance, x, z, heading })
const herds = {
  buck: deerGroups['A buck at the water'],
  family: deerGroups['Doe and fawn on the bank'],
  snow: [
    one('male', 'Standing', 3.6, 2.2, -45), one('female', 'Grazing', 5, 1.4, -100), one('female', 'Standing', -4.4, 3, 60),
    one('fawn', 'Standing', -5.2, 4.2, 95), one('female', 'Lying down', 5.8, 3.6, -30),
  ],
  fawns: [one('fawn', 'Standing', 3.4, 2.2, -40), one('fawn', 'Lying down', 4.6, 3, -75), one('female', 'Grazing', 5.6, 1.6, -110)],
  drinking: [one('female', 'Drinking', -3.9, 3.2, 80), one('fawn', 'Drinking', -4.2, 4.6, 95), one('male', 'Standing', -5.6, 2.4, 60)],
  bucks: [one('male', 'Standing', 3.3, 2.4, -50), one('male', 'Grazing', 5, 3.6, -100)],
  stags: [one('male', 'Standing', -4.6, 2.6, 45), one('female', 'Grazing', -5.9, 4, 100), one('female', 'Standing', 3.6, 3, -60)],
  fallow: [
    one('male', 'Standing', 4, 1.6, -40), one('female', 'Grazing', 5.2, 2.8, -120), one('female', 'Walking', -4.8, 3.4, 90),
    one('fawn', 'Standing', 3.6, 3.6, -20), one('fawn', 'Lying down', -5.4, 4.8, 70),
  ],
} satisfies Record<string, readonly PlacedDeer[]>

/** Ready-made herds. Each sets every deer setting, so none leaves traces of the one before. */
const look = (herd: keyof typeof herds, patch: Partial<Settings> = {}): Partial<Settings> =>
  ({ ...deer.defaults, deerKind: 'White-tailed deer', deer: writeDeer(herds[herd]), ...patch })
export const hushLooks = {
  'Buck in the mist': look('buck', { deerAntlers: .8, deerAlert: .62, deerMovement: .4, deerWinter: .8, deerColor: .1 }),
  'Doe at dawn': look('family', { deerAntlers: .7, deerAlert: .5, deerWinter: .15 }),
  'Fawns in spots': look('fawns', { deerSpots: 1.3, deerAlert: .7, deerMovement: .7, deerColor: -.15 }),
  'Drinking at dusk': look('drinking', { deerAntlers: .55, deerAlert: .3, deerWinter: .35, deerWet: .15 }),
  'First snow': look('snow', { deerAntlers: .9, deerWinter: 1, deerFur: 1.5, deerColor: .2, deerMovement: .3 }),
  'Velvet summer': look('bucks', { deerAntlers: .75, deerVelvet: 1, deerColor: -.1, deerFur: .8 }),
  'Red stag': look('stags', { deerKind: 'Red deer', deerAntlers: 1, deerFur: 1.3, deerWinter: .3 }),
  'Fallow herd': look('fallow', { deerKind: 'Fallow deer', deerAntlers: .95, deerSpots: 1.2 }),
} satisfies Record<string, Partial<Settings>>
