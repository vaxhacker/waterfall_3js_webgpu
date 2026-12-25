import type { SaverDial } from '../../../simulation/picture/saver/saver-programs'

// Every slider has one stable home. Both the layer picker and search scroll
// the same editor. Changing the view never changes or starts an effect.
export const saverLayers = [
  {
    name: 'Flying toasters',
    fields: [
      'toasters',
      'toastSlices',
      'toastScale',
      'toastSpeed',
      'toastFlap',
      'toastSpan',
      'toastGlide',
      'toastSpread',
      'toastOrbit',
      'toastPop',
      'toastHeat',
      'toastHue',
      'toastChrome',
      'toastSeed',
    ],
  },
  { name: 'Desktop lights', fields: ['saverStars', 'saverCity', 'saverSpot', 'saverRose', 'saverPetals'] },
  {
    name: 'Shared settings',
    fields: ['saverDim', 'saverRate', 'saverHue', 'saverRainbow', 'saverSpin', 'saverOrigin', 'saverSpan'],
  },
  { name: 'Aquarium', fields: ['aquarium', 'tankSize', 'tankShoals', 'tankBubbles'] },
  {
    name: 'Glass bubbles',
    fields: [
      'soap',
      'soapCount',
      'soapSize',
      'soapDrift',
      'soapLens',
      'soapSheen',
      'soapThickness',
      'soapWobble',
    ],
  },
  {
    name: 'Plasma field',
    fields: [
      'interference',
      'interferePitch',
      'interfereTravel',
      'interfereClip',
      'interfereOrbit',
      'interfereBend',
      'interfereSteps',
    ],
  },
  { name: 'Vector tunnel', fields: ['lattice', 'tunnelDepth', 'tunnelSides', 'tunnelTwist'] },
  { name: 'Ribbon echoes', fields: ['ribbons', 'ribbonBands', 'ribbonSpread', 'ribbonWidth'] },
  {
    name: 'Tesseract',
    fields: [
      'hypercube',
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
    name: 'CRT monitors',
    fields: [
      'crtCount',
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
  { name: 'Oscilloscope', fields: ['crtScope', 'crtPitch', 'crtRatio', 'crtSignal'] },
  {
    name: 'Picture tubes',
    fields: ['crtFeed', 'crtStagger', 'crtPower', 'crtTint', 'crtLines', 'crtDepth', 'crtDeflect', 'crtRoll'],
  },
] as const satisfies readonly { name: string; fields: readonly SaverDial[] }[]
