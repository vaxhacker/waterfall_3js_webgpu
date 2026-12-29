import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'

export const deerBank: ParameterBankSpec = {
  title: 'deer',
  fields: ['deer', 'deerKind', 'deerSize', 'deerMovement', 'deerAlert'],
  groups: [
    { title: 'Antlers', fields: ['deerAntlers', 'deerVelvet'] },
    { title: 'Coat', fields: ['deerWinter', 'deerColor', 'deerSpots', 'deerFur', 'deerWet'] },
  ],
}
