import { effluent, effluentRecipes } from '@waterfallsim/studio/scene/effluent'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
export const effluentBank: ParameterBankSpec = {
  title: 'effluent',
  base: effluent.defaults,
  recipes: effluentRecipes,
  help: 'Choose Sewage or Toxic waste in Liquid Love. The effects follow each ingredient through a marbled mix.',
  fields: ['scum', 'flocSize', 'flocTravel', 'sludge', 'wasteGlow', 'wasteFlecks', 'wastePulse', 'wasteRate'],
}
