import { effluent, effluentRecipes } from '../../../simulation/water/outfall/effluent'
import type { ParameterBankSpec } from '../../settings/parameter-bank'
export const effluentBank: ParameterBankSpec = {
  title: 'effluent',
  base: effluent.defaults,
  recipes: effluentRecipes,
  help: 'Choose Sewage or Toxic waste in Liquid Love. The effects follow each ingredient through a marbled mix.',
  fields: ['scum', 'flocSize', 'flocTravel', 'sludge', 'wasteGlow', 'wasteFlecks', 'wastePulse', 'wasteRate'],
}
