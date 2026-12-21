import { beamRecipes } from '../sim/illumination'
import type { Recipe } from './preset-picker'
import { fixtures, type lampParts } from '../sim/lighting'
import type { Field } from './fields'
import type { Parameter } from '../sim/settings'
import type { ParameterBankSpec } from './parameter-bank'

/** Both point and strip lamps can follow the shared circuit. */
export const lampBanks = fixtures.map((id) => {
  const name = `${id.charAt(0).toUpperCase() + id.slice(1)} light`
  const key = (part: (typeof lampParts)[number]) => `${id}${part}` as const
  const bank: ParameterBankSpec = {
    title: name,
    fields: [
      key('Power'),
      key('Ballast'),
      key('X'),
      key('Y'),
      key('Z'),
      key('Kelvin'),
      key('Tint'),
      key('Hue'),
      key('Color'),
    ],
    groups: [
      {
        title: 'Beam & aim',
        fields: [key('Radius'), key('Azimuth'), key('Tilt'), key('Cone'), key('Softness')],
      },
      { title: 'Strip light', fields: [key('Bar'), key('BarRoll'), key('Housing')] },
    ],
  }
  return { ...bank, id }
})

export const fluorescentBank = {
  title: 'fluorescent circuit',
  help: 'Shared by gallery lights and any lamp with Fluorescent response above zero. Raise Failing starts for outages. Set Broken fixtures in Liminal spaces for permanent gallery failures. Reduced motion keeps working lamps steady.',
  fields: ['tubeMotion', 'tubeFlicker', 'tubeRate', 'tubeFailures', 'tubeSeed'],
  recipes: {
    Steady: { tubeMotion: 0 },
    'Long fade': {
      tubeMotion: 1,
      tubeFailures: 0.51,
      tubeFlicker: 0.09,
      tubeRate: 0.23,
      tubeSync: 0.31,
      tubeFaultTime: 26,
      tubeMinimum: 0.12,
      tubeDelay: 0.14,
      tubeOut: 0.13,
      tubeFade: 4.2,
      tubeStrike: 0.04,
    },
    'Last ballast': {
      tubeMotion: 1,
      tubeFailures: 0.84,
      tubeFlicker: 0.19,
      tubeRate: 0.76,
      tubeSync: 0.04,
      tubeFaultTime: 10.5,
      tubeMinimum: 0.06,
      tubeOut: 0.33,
      tubeFade: 1.33,
      tubeDelay: -0.05,
      tubeStrike: 0.74,
    },
    'Rolling power': {
      tubeMotion: 0.79,
      tubeFailures: 1,
      tubeFlicker: 0.17,
      tubeRate: 0.44,
      tubeSync: 1,
      tubeDelay: 0.11,
      tubeFaultTime: 14,
      tubeOut: 0.22,
      tubeFade: 2.4,
      tubeMinimum: 0.04,
      tubeStrike: 0.31,
    },
  },
  groups: [
    {
      title: 'Outage & restart',
      fields: ['tubeFaultTime', 'tubeOut', 'tubeMinimum', 'tubeFade', 'tubeStrike'],
    },
    { title: 'Timing by row', fields: ['tubeSync', 'tubeDelay'] },
    {
      title: 'Studio strips',
      fields: [],
      recipes: {
        'Cool white': {
          keyPower: 19,
          keyX: -3.1,
          keyY: 2.7,
          keyZ: 2.15,
          keyAzimuth: 21,
          keyTilt: -18,
          keyCone: 166,
          keyColor: 0.09,
          keyKelvin: 8290,
          keyTint: 0.21,
          keyBar: 2.75,
          keyHousing: 1,
          keyBallast: 0,
          keyBarRoll: 88,
        },
        'Amber wash': {
          fillPower: 34,
          fillX: 2.9,
          fillY: 1.7,
          fillZ: 1.4,
          fillAzimuth: -43,
          fillTilt: 0,
          fillCone: 170,
          fillColor: 0,
          fillKelvin: 2190,
          fillTint: -0.1,
          fillBar: 3.45,
          fillHousing: 0.78,
          fillBallast: 0,
          fillBarRoll: 33,
        },
        'Service light': {
          rimPower: 36,
          rimX: 2.7,
          rimY: 4.3,
          rimZ: 0.81,
          rimColor: 0.17,
          rimKelvin: 4450,
          rimAzimuth: -35,
          rimCone: 157,
          rimTilt: -36,
          rimTint: 0.45,
          rimBar: 1.71,
          rimHousing: 1.1,
          rimBallast: 100,
          rimBarRoll: 0,
          tubeMotion: 1,
          tubeFailures: 1,
          tubeFlicker: 0.15,
          tubeStrike: 0.58,
          tubeFaultTime: 12.7,
        },
        'Point lamps': { keyBar: 0, fillBar: 0, rimBar: 0, keyBallast: 0, fillBallast: 0, rimBallast: 0 },
      },
    },
  ],
} as const satisfies ParameterBankSpec

export const mistKeys = ['lampMist', 'lampReach', 'lampScatter', 'lampTexture', 'lampFlare'] as const
export const waterKeys = ['sheetBeam', 'beamFog', 'beamFocus', 'beamRibs'] as const
export const skyKeys = ['shafts', 'moonShafts', 'starlight', 'ambient', 'shadowFloor', 'penumbra'] as const

// Keep historical inspector sections searchable even after changing owners.
export const beamAliases = new Map<Field, string>()
for (const bank of lampBanks) {
  const title = `World studio fixtures ${bank.title}`
  for (const key of bank.fields ?? []) beamAliases.set(key, key.endsWith('Ballast') ? `${title} Circuit mix` : title)
  for (const group of bank.groups ?? []) for (const key of group.fields)
    beamAliases.set(key, `${title} ${group.title}${group.title === 'Strip light' ? ' Studio strips' : ''}`)
}
const circuit = 'World Fluorescent circuits'
for (const key of fluorescentBank.fields) beamAliases.set(key, circuit)
for (const group of fluorescentBank.groups) for (const key of group.fields) beamAliases.set(key, `${circuit} ${group.title}`)
for (const key of mistKeys) beamAliases.set(key, 'World Light in mist lamp haze')
for (const key of waterKeys) beamAliases.set(key, 'Fluid Whitewater Backlit water backlighting')
for (const key of skyKeys) beamAliases.set(key, 'World Celestial light')
export const beamKeys = [...beamAliases.keys()] as Parameter[]

const strips = fluorescentBank.groups[2].recipes
export const beamPrograms: Recipe[] = [
  ...Object.entries(beamRecipes).map(([name, patch]) => ({ name, patch, group: 'Light in mist', partial: name === 'Clear mist' })),
  { name: 'Glacier', group: 'Backlit water', patch: {
    rimPower: 82, rimX: -.9, rimY: 4.9, rimZ: -5.5, rimKelvin: 8100, rimTint: -.1,
    rimAzimuth: 172, rimTilt: -24, rimCone: 42, rimSoftness: .82, rimRadius: .74, rimBar: 1.6,
    rimHue: 196, rimColor: .86, rimBallast: 0, rimBarRoll: 8, rimHousing: 0, lampMist: .77,
    lampReach: 12, lampScatter: .59, lampTexture: .35, sheetBeam: 2.35, beamFog: 2, beamFocus: .67, beamRibs: 1,
  } },
  ...Object.entries(strips).map(([name, patch]) => ({ name, patch, group: 'Studio strips', partial: name === 'Point lamps' })),
  { name: 'Lamps off', group: 'Studio', partial: true, patch: { keyPower: 0, fillPower: 0, rimPower: 0 } },
]
