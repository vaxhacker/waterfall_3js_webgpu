import { withLiquid } from '../sim/liquids'
import { liquidState, shareOf } from '../sim/liquid-mix'
import type { Settings } from '../sim/settings'
import { sprayAngle, waterLight } from '../sim/water-light'
import type { ParameterBankSpec } from './parameter-bank'

export function bowReading(settings: Settings) {
  if (!settings.bowGain) return 'Raise Spray rainbow to light the droplets.'
  const s = liquidState(settings)
  if (!shareOf(s, 'Water') && !shareOf(s, 'Methane'))
    return 'Choose Water or Methane for bows in the falling spray.'
  const first = sprayAngle(s, 0, 1)
  const second = s.bowEcho && sprayAngle(s, 0, 2)
  const degrees = (a: number) => `${((a * 180) / Math.PI).toFixed(1)}°`
  if (!first) return 'No primary bow at this optical index and angular scale.'
  const echo = second ? ` · second ${degrees(second)}${second < first ? ' inside' : ''}` : ''
  return `Green band · primary ${degrees(first)}${echo}`
}

export const lightBank: ParameterBankSpec = {
  title: 'light in water',
  fields: ['innerScatter', 'cellScale', 'veilThreads', 'thinRim'],
  help: 'Look across the spray with a low sun behind you. Raise Rainbow mist for a continuous arc. With Orrery on, use its clock to move the main sun.',
  recipes: {
    Veil: { innerScatter: 0.49, thinRim: 1.3, cellScale: 0.52, veilThreads: 1.65 },
    Whitewater: { innerScatter: 1.54, thinRim: 0.63, cellScale: 1.26, veilThreads: 0.86 },
    'Double bow': { bowGain: 2.35, bowChroma: 1.12, bowWidth: 0.49, bowEcho: 0.52, bowVeil: 0.8 },
    'Inner rings': {
      bowVeil: 1.14,
      bowIridescence: 1.2,
      bowScatter: 0.09,
      bowDiameter: 0.29,
      bowWidth: 0.29,
      bowChroma: 0.74,
    },
    Fogbow: {
      bowVeil: 1.3,
      bowDiameter: 0.06,
      bowWidth: 1.12,
      bowIridescence: 0.26,
      bowEcho: 0.08,
      bowScatter: 0.7,
    },
    'Crossed light': {
      bowVeil: 0.96,
      bowPolar: 0.94,
      bowAxis: 32,
      bowEcho: 0.72,
      bowWidth: 0.42,
      bowChroma: 1.3,
    },
    Moonbow: { bowGain: 1.9, bowMoon: 3.9, bowWidth: 0.97, bowChroma: 0.65 },
  },
  groups: [
    {
      title: 'Spray rainbows',
      open: true,
      slot: 'bow-angle',
      fields: ['bowGain', 'bowVeil', 'bowWidth', 'bowChroma', 'bowEcho', 'bowMoon', 'sun', 'elevation'],
    },
    {
      title: 'Mist placement',
      fields: [
        'bowX',
        'bowLift',
        'bowZ',
        'bowSpan',
        'bowHeight',
        'bowDepth',
        'bowPatch',
        'bowTravel',
        'bowRain',
      ],
    },
    {
      title: 'Arc geometry',
      fields: ['bowRadius', 'bowGap', 'bowEchoWidth', 'bowTurn', 'bowTilt', 'bowDark', 'bowFill'],
    },
    {
      title: 'Drop spectrum',
      fields: [
        'bowIridescence',
        'bowDiameter',
        'bowScatter',
        'bowSaturation',
        'bowHue',
        'bowPolar',
        'bowAxis',
      ],
    },
  ],
}

const {
  metalNeck,
  metalRough,
  metalWobble,
  metalReflect,
  metalCords,
  metalK,
  metalMouth,
  metalRise,
  metalSpread,
  metalWake,
} = waterLight.defaults
export const mercuryBank: ParameterBankSpec = {
  title: 'liquid metal',
  help: 'Choose a finish to switch to mercury. The two parts of its optical index set the reflectance of every drop.',
  base: {
    ...withLiquid('Liquid metal'),
    liquidMix: 0,
    metalNeck,
    metalRough,
    metalWobble,
    metalReflect,
    metalCords,
    metalK,
    metalMouth,
    metalRise,
    metalSpread,
    metalWake,
  },
  recipes: {
    Mercury: {},
    'Spun silver': {
      metalCords: 21,
      metalRough: 0.082,
      metalNeck: 1.15,
      metalReflect: 1.28,
      metalWobble: 0.79,
    },
    'Bell mouths': {
      metalCords: 4,
      metalRough: 0.069,
      metalNeck: 0.89,
      metalMouth: 1.62,
      metalRise: 0.19,
      metalSpread: 1.14,
      metalWake: 1.34,
      metalWobble: 0.18,
    },
    'Liquid mirror': { metalCords: 4, metalRough: 0.058, metalNeck: 0.22, metalWobble: 0.18 },
    Satin: { metalCords: 7, metalRough: 0.29, metalNeck: 0.48, metalWobble: 0.7 },
  },
  fields: ['metalReflect', 'metalRough', 'metalCords', 'metalNeck', 'metalWobble'],
  groups: [
    { title: 'Contact with the pool', fields: ['metalMouth', 'metalRise', 'metalSpread', 'metalWake'] },
    { title: 'Optical index', fields: ['ior', 'metalK'] },
  ],
}
