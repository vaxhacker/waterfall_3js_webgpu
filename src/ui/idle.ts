import { idle, idleRecipes } from '../sim/idle'
import type { ParameterBankSpec } from './parameter-bank'

export const idleBank: ParameterBankSpec = {
  title: 'Classic screensavers',
  help: 'Stack effects or start with a recipe. Desktop clock and Desktop hue apply across the set.',
  base: idle.defaults,
  recipes: idleRecipes,
  fields: [
    'hypercube',
    'crtCount',
    'soap',
    'interference',
    'saverRate',
    'saverDim',
    'saverHue',
    'saverRainbow',
  ],
  groups: [
    {
      title: 'Four dimensions',
      fields: [
        'hyperSize',
        'hyperXW',
        'hyperYZ',
        'hyperWY',
        'hyperDepth',
        'hyperTilt',
        'idleNib',
        'idleHalo',
      ],
    },
    {
      title: 'Monitor bank',
      fields: [
        'crtWidth',
        'crtX',
        'crtZ',
        'crtYaw',
        'crtColumns',
        'crtGap',
        'crtArc',
        'crtStand',
        'crtCrown',
        'crtBezel',
        'crtCurve',
      ],
    },
    {
      title: 'Picture tubes',
      fields: [
        'crtFeed',
        'crtStagger',
        'crtPower',
        'crtTint',
        'crtLines',
        'crtDepth',
        'crtDeflect',
        'crtRoll',
      ],
    },
    { title: 'Oscilloscope', fields: ['crtScope', 'crtPitch', 'crtRatio', 'crtSignal'] },
    {
      title: 'Glass bubbles',
      fields: ['soapCount', 'soapSize', 'soapDrift', 'soapLens', 'soapSheen', 'soapThickness', 'soapWobble'],
    },
    {
      title: 'Interference',
      fields: [
        'interferePitch',
        'interfereTravel',
        'interfereClip',
        'interfereOrbit',
        'interfereBend',
        'interfereSteps',
      ],
    },
  ],
}
