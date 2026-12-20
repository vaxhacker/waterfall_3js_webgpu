import { withLiquid } from '../sim/liquids'
import { waterLight } from '../sim/water-light'
import type { ParameterBankSpec } from './parameter-bank'

export const lightBank: ParameterBankSpec = {
  title: 'light in water',
  fields: ['innerScatter', 'cellScale', 'veilThreads', 'thinRim'],
  help: 'Choose a photo texture for depth and fine threads. For a rainbow, place a low sun behind the camera and aim across the spray.',
  recipes: {
    Veil: { innerScatter: 0.49, thinRim: 1.3, cellScale: 0.52, veilThreads: 1.65 },
    Whitewater: { innerScatter: 1.54, thinRim: 0.63, cellScale: 1.26, veilThreads: 0.86 },
    'Double bow': { bowGain: 2.8, bowChroma: 1.12, bowWidth: 0.49, bowEcho: 0.46 },
    Moonbow: { bowGain: 1.9, bowMoon: 3.9, bowWidth: 0.97, bowChroma: 0.65 },
  },
  groups: [
    {
      title: 'Spray rainbows',
      open: true,
      fields: ['bowGain', 'bowWidth', 'bowChroma', 'bowEcho', 'bowMoon', 'sun', 'elevation'],
    },
  ],
}

const { metalNeck, metalRough, metalWobble, metalReflect, metalCords, metalK } = waterLight.defaults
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
    'Liquid mirror': { metalCords: 4, metalRough: 0.058, metalNeck: 0.22, metalWobble: 0.18 },
    Satin: { metalCords: 7, metalRough: 0.29, metalNeck: 0.48, metalWobble: 0.7 },
  },
  fields: ['metalReflect', 'metalRough', 'metalCords', 'metalNeck', 'metalWobble'],
  groups: [{ title: 'Optical index', fields: ['ior', 'metalK'] }],
}
