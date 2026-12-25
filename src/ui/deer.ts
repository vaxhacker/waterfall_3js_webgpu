import type { ParameterBankSpec } from './parameter-bank'

export const deerBank: ParameterBankSpec = {
  title: 'deer',
  fields: ['deer', 'deerKind', 'deerSize', 'deerMovement', 'deerAlert'],
  groups: [
    { title: 'Antlers', fields: ['deerAntlers', 'deerVelvet', 'deerPoints', 'deerSpread', 'deerThickness', 'deerPointLength', 'deerCurve', 'deerUneven', 'deerStain'] },
    { title: 'Coat', fields: ['deerWinter', 'deerColor', 'deerSpots', 'deerFur', 'deerWet'] },
  ],
}
