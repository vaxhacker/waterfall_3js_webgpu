import { checker, checkerRecipes } from '@waterfallsim/studio/scene/checker'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
export const checkerBank = {
  title: 'checkerball',
  help: 'Set Bounce height and Bounce travel to zero for free motion.',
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
      title: 'Checkerboard',
      fields: ['floorSize', 'floorHue', 'floorSpin', 'floorScroll', 'floorContrast'],
    },
  ],
} satisfies ParameterBankSpec

export function checkerControls(s: Settings): ParameterBankSpec {
  const surface = s.hardFloor
    ? 'The pattern sits on the hard floor under the water.'
    : 'The pattern follows the water. For a solid surface, turn on Hard floor in Fluid → Pool & shoreline.'
  return {
    ...checkerBank,
    help: s.checkerBall ? surface + ' ' + checkerBank.help : surface,
    fields: s.checkerBall ? checkerBank.fields : ['checkerBall', 'checkerFloor'],
    groups: checkerBank.groups.filter((_, i) => i ? s.checkerFloor : s.checkerBall),
  }
}
