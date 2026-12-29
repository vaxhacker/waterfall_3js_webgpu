import { evergreen, pineRecipes } from '@waterfallsim/studio/scene/evergreen'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
export const pineBank: ParameterBankSpec = {
  title: 'evergreens',
  help: 'Pines and palms share sixteen bank sites. Choose the first pine site to move the grove, then set its scale and age.',
  recipes: pineRecipes,
  base: { ...evergreen.defaults, foliage: true },
  fields: ['foliage', 'pines', 'pineHeight', 'pineSeed', 'pineWidth', 'pineSkirt'],
  groups: [
    {
      title: 'Boughs & needles',
      fields: ['pineBranches', 'pineDroop', 'pineSnow', 'pineSway', 'pineHue', 'pineTips', 'pineVariance'],
    },
  ],
}
