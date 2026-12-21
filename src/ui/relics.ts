import { relicRecipes, relics, relicTerrain } from '../sim/relics'
import type { ParameterBankSpec } from './parameter-bank'

export const relicBank = {
  title: 'Flooded city',
  base: relics.defaults,
  instant: true,
  recipes: relicRecipes,
  fields: relicTerrain,
  groups: [
    {
      title: 'Glass & bronze',
      open: true,
      fields: ['relicBlue', 'relicAmber', 'relicPatina', 'relicGilding'],
    },
  ],
} as const satisfies ParameterBankSpec
