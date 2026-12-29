import { suns, sunRecipes } from '@waterfallsim/studio/scene/suns'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
export const solarBank: ParameterBankSpec = {
  title: 'stellar systems',
  base: suns.defaults,
  recipes: sunRecipes,
  help: 'Each sun lights its own halo and spray bow. The main sun casts shadows. Tracking needs Orrery. At 1× the disc moves with the stars from its day-zero position.',
  fields: [
    'sunBPower',
    'sunBAzimuth',
    'sunBAlt',
    'sunBSize',
    'sunBHue',
    'sunBTint',
    'sunBHalo',
    'sunBSpill',
    'sunBTrack',
  ],
  groups: [
    {
      title: 'Third star',
      fields: [
        'sunCPower',
        'sunCAzimuth',
        'sunCAlt',
        'sunCSize',
        'sunCHue',
        'sunCTint',
        'sunCHalo',
        'sunCSpill',
        'sunCTrack',
      ],
    },
  ],
}
