import { checker, checkerRecipes } from '../sim/checker'
import type { ParameterBankSpec } from './parameter-bank'
export const checkerBank: ParameterBankSpec = {
  title: 'checkerball',
  help: 'Try skipping a stone into the ball. Set Bounce height and Bounce travel to zero to let it float with the current.',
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
