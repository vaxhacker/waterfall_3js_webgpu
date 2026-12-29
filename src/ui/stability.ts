import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
import { stability } from '@waterfallsim/studio/scene/stability'

export const stabilityBank: ParameterBankSpec = {
  title: 'motion detail',
  fields: ['sprayFilter', 'foliageFilter', 'glintFilter', 'contactFilter'],
  recipes: {
    Natural: stability.defaults,
    'Fast pan': { sprayFilter: 1, foliageFilter: 1, glintFilter: 0.94, contactFilter: 0.86 },
    'Cut glass': { sprayFilter: 0.22, foliageFilter: 0.69, glintFilter: 0.19, contactFilter: 0.94 },
    'Hard edges': { sprayFilter: 0, foliageFilter: 0, glintFilter: 0, contactFilter: 0 },
  },
}
