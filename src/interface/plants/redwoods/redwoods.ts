import type { ParameterBankSpec } from '../../settings/parameter-bank'

export const redwoodBank: ParameterBankSpec = {
  title: 'redwoods',
  fields: ['redwoods', 'redwoodKind', 'redwoodPlace', 'redwoodSeed', 'redwoodGirth', 'redwoodHeight', 'redwoodLean'],
  groups: [
    { title: 'Bark & foot', fields: ['redwoodBark', 'redwoodColor', 'redwoodMoss', 'redwoodFlare', 'redwoodHollow'] },
    { title: 'Crowns', fields: ['redwoodLimbs', 'redwoodCrown', 'redwoodSway'] },
    { title: 'Forest floor & fog', fields: ['redwoodFog', 'redwoodFerns', 'redwoodLog'] },
  ],
}
