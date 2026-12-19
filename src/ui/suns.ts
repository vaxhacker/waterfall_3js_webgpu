import { suns, sunRecipes } from '../sim/suns'
import type { ParameterBankSpec } from './parameter-bank'
export const solarBank: ParameterBankSpec = {
  title: 'stellar systems',
  base: suns.defaults,
  recipes: sunRecipes,
  help: 'Add light from up to two companions. The primary sun sets the shadow direction. Each disc follows its own bearing and altitude.',
  fields: ['sunBPower', 'sunBAzimuth', 'sunBAlt', 'sunBSize', 'sunBHue', 'sunBTint', 'sunBHalo', 'sunBSpill'],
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
      ],
    },
  ],
}
