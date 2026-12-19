import { idle, idleRecipes } from '../sim/idle'
import type { ParameterBankSpec } from './parameter-bank'

export const idleBank: ParameterBankSpec = {
  title: 'Classic screensavers',
  help: 'Stack effects or start with a recipe. Desktop clock and Desktop hue apply across the set.',
  base: idle.defaults,
  recipes: idleRecipes,
  fields: [
    'mystify',
    'hypercube',
    'soap',
    'interference',
    'brickMaze',
    'saverRate',
    'saverDim',
    'saverHue',
    'saverRainbow',
  ],
  groups: [
    {
      title: 'Bouncing lines',
      fields: [
        'mystCorners',
        'mystCopies',
        'mystGap',
        'mystDrag',
        'mystSeed',
        'mystSpeed',
        'idleNib',
        'idleHalo',
      ],
    },
    {
      title: 'Four dimensions',
      fields: ['hyperSize', 'hyperXW', 'hyperYZ', 'hyperWY', 'hyperDepth', 'hyperTilt'],
    },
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
    {
      title: 'Brick maze',
      fields: [
        'mazeStride',
        'mazeTime',
        'mazeWindow',
        'mazeView',
        'mazeBrick',
        'mazeHue',
        'mazePolish',
        'mazeEye',
        'mazeBob',
        'mazeLight',
      ],
    },
  ],
}
