import type { ParameterBankSpec } from './parameter-bank'

export const deerBank: ParameterBankSpec = {
  title: 'deer',
  fields: ['deer', 'deerKind', 'deerPlace', 'deerHerd', 'deerBucks', 'deerFawns', 'deerSize'],
  groups: [
    { title: 'Antlers', fields: ['deerAntlers', 'deerVelvet'] },
    { title: 'Coat', fields: ['deerWinter', 'deerColor', 'deerSpots', 'deerFur', 'deerWet'] },
    { title: 'Deer movement', fields: ['deerGraze', 'deerAlert', 'deerWalk', 'deerFlee'] },
  ],
}
