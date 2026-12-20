import { fixtures, type lampParts } from '../sim/lighting'
import type { ParameterBankSpec } from './parameter-bank'

/** All lamp variations share one layout. Keep the controls for point
 * lights at the top so old scenes can still be adjusted in one click. */
export const lampBanks = fixtures.map((id) => {
  const name = id.charAt(0).toUpperCase() + id.slice(1) + ' light'
  const key = (part: (typeof lampParts)[number]) => `${id}${part}` as const
  const bank: ParameterBankSpec = {
    title: name,
    help: 'Raise Power to switch on this source. Set Tube length above zero for a strip. Fluorescent circuits controls intermittent starts.',
    fields: [
      key('Power'),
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
      { title: 'Strip light', fields: [key('Bar'), key('BarRoll'), key('Housing'), key('Ballast')] },
    ],
  }
  return bank
})

export const fluorescentBank: ParameterBankSpec = {
  title: 'fluorescent circuit',
  help: 'Gallery bays provide ceiling lights. To use this circuit anywhere, connect a key, fill or rim light with Fluorescent response. Device reduced motion keeps lamps steady.',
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
}
