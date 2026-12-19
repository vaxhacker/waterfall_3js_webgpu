import { effluent, effluentRecipes } from '../sim/effluent'
import type { ParameterBankSpec } from './parameter-bank'
export const effluentBank: ParameterBankSpec = {
  title: 'effluent',
  base: effluent.defaults,
  recipes: effluentRecipes,
  help: 'Choose Sewage or Toxic waste in the liquid mixer. The effects follow each ingredient through a marbled mix.',
  fields: ['scum', 'flocSize', 'flocTravel', 'sludge', 'wasteGlow', 'wasteFlecks', 'wastePulse', 'wasteRate'],
}
