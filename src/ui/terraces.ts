import { terraceRecipes, terraces } from '../sim/terraces'
import type { ParameterBankSpec } from './parameter-bank'

export const terraceBank = {
  title: 'Cloud Terraces',
  help: 'Combine original structures inspired by Mesoamerican architecture on any landscape. Use Overgrown structures and Hanging vines to let the forest return.',
  base: terraces.defaults,
  recipes: terraceRecipes,
  fields: ['rainTemple', 'twinShrines', 'roundLookout', 'stoneGateway', 'courtWalls', 'causeway', 'chacMool'],
  groups: [
    {
      title: 'Platforms & paint',
      fields: ['terraceLevels', 'terraceSpread', 'terraceRelief', 'terracePaint'],
    },
  ],
} as const satisfies ParameterBankSpec
