import { checker, checkerRecipes } from '../sim/checker'
import type { ParameterBankSpec } from './parameter-bank'
export const checkerBank: ParameterBankSpec = {
  title: 'checkerball',
  help: 'The red and white ball follows the scene gravity. Try a low angle to see its soft shadow, reflection and wake.',
  recipes: checkerRecipes,
  base: checker.defaults,
  fields: ['checkerBall', 'checkerFloor', 'checkerHeight', 'checkerSpin', 'checkerHue'],
  groups: [
    {
      title: 'Ball & path',
      fields: [
        'checkerX',
        'checkerZ',
        'checkerReach',
        'checkerRate',
        'checkerTilt',
        'checkerTiles',
        'checkerGloss',
        'checkerSquash',
        'checkerRipple',
      ],
    },
    {
      title: 'Wet checkerboard',
      fields: ['floorSize', 'floorHue', 'floorSpin', 'floorScroll', 'floorContrast'],
    },
  ],
}
