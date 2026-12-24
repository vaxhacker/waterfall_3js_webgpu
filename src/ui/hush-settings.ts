import { deer, deerKinds, type DeerKind } from '../sim/deer'
import { writeDeer, type DeerRole, type DeerStance, type PlacedDeer } from '../sim/placed-deer'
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
/** The first one is who a look is about: grown, on its feet and with its head
 * up. herdInView finds its place, and whoever stands near it comes along. */
const herds = {
  buck: [
    one('male', 'Standing', -3.9, 0, 90), one('female', 'Grazing', -5.8, .8, 75), one('fawn', 'Standing', -4.5, 5, 60),
    one('female', 'Standing', 3.6, 2.8, -60), one('fawn', 'Lying down', 4.8, 3.4, -95),
  ],
  family: [one('female', 'Standing', -3.9, 0, 90), one('fawn', 'Standing', -4.9, .7, 50), one('female', 'Grazing', 4.2, 2.6, -80)],
  fawns: [one('female', 'Standing', -3.9, 0, 90), one('fawn', 'Standing', -4.9, .6, 70), one('fawn', 'Grazing', -3.2, 1.2, 130), one('fawn', 'Lying down', 4.6, 2.4, -110)],
  drinking: [one('male', 'Standing', -3.9, 0, 90), one('female', 'Drinking', -5.2, 1.1, 85), one('fawn', 'Drinking', -5.1, 2.8, 85), one('female', 'Standing', 3.2, 2.6, -50)],
  snow: [
    one('male', 'Standing', -3.9, 0, 90), one('female', 'Grazing', -5.8, .9, 100), one('fawn', 'Standing', -5, 3.9, 80),
    one('female', 'Standing', 3.6, 2.2, -60), one('female', 'Lying down', 5.8, 3.6, -30),
  ],
  bucks: [one('male', 'Standing', -3.9, 0, 90), one('male', 'Grazing', -5.8, .9, 85), one('male', 'Standing', 3.8, 2.4, -70)],
  stags: [one('male', 'Standing', -3.9, 0, 90), one('female', 'Grazing', -6, 1.2, 95), one('female', 'Standing', 3.6, 3, -60)],
  fallow: [
    one('male', 'Standing', -3.9, 0, 90), one('female', 'Grazing', -5.8, .9, 105), one('fawn', 'Standing', -4.9, 3.9, 60),
    one('female', 'Walking', 3.6, 2.2, -90), one('fawn', 'Lying down', 4.8, 3.4, -70),
  ],
} satisfies Record<string, readonly PlacedDeer[]>

/** Ready-made herds. Each sets every deer setting, so none leaves traces of the one before. */
const look = (herd: keyof typeof herds, patch: Partial<Settings> = {}): Partial<Settings> =>
  ({ ...deer.defaults, deerKind: 'White-tailed deer', deerSize: 1.2, deer: writeDeer(herds[herd]), ...patch })
export const hushLooks = {
  'Buck in the mist': look('buck', { deerAntlers: .8, deerAlert: .62, deerMovement: .4, deerWinter: .8, deerColor: .1 }),
  'Doe at dawn': look('family', { deerAntlers: .7, deerAlert: .5, deerWinter: .15 }),
  'Fawns in spots': look('fawns', { deerSpots: 1.3, deerAlert: .7, deerMovement: .7, deerColor: -.15 }),
  'Drinking at dusk': look('drinking', { deerAntlers: .55, deerAlert: .3, deerWinter: .35, deerWet: .15 }),
  'First snow': look('snow', { deerAntlers: .9, deerWinter: 1, deerFur: 1.5, deerColor: .2, deerMovement: .3 }),
  'Velvet summer': look('bucks', { deerAntlers: .75, deerVelvet: 1, deerColor: -.1, deerFur: .8 }),
  'Red stag': look('stags', { deerKind: 'Red deer', deerSize: 1, deerAntlers: 1, deerFur: 1.3, deerWinter: .3 }),
  'Fallow herd': look('fallow', { deerKind: 'Fallow deer', deerSize: 1.25, deerAntlers: .95, deerSpots: 1.2 }),
} satisfies Record<string, Partial<Settings>>
