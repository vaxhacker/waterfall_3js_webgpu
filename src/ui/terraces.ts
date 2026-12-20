import { terraceRecipes, terraces } from '../sim/terraces'
import type { ParameterBankSpec } from './parameter-bank'

export const terraceBank = {
  title: 'Cloud Terraces',
  help: 'Place Mesoamerican-inspired buildings and sculpture on any landscape. Use Overgrown structures and Hanging vines to let the forest return. The water forge adds a separate fantasy workshop.',
  base: terraces.defaults,
  recipes: terraceRecipes,
  fields: ['rainTemple', 'twinShrines', 'roundLookout', 'stoneGateway', 'courtWalls', 'causeway', 'chacMool'],
  groups: [
    {
      title: 'Carved stone',
      fields: ['courtRing', 'chacYaw', 'chacWater'],
    },
    {
      title: 'Platforms & paint',
      fields: ['terraceLevels', 'terraceSpread', 'terraceRelief', 'terracePaint'],
    },
    { title: 'Workshop', fields: ['oreForge'] },
  ],
} as const satisfies ParameterBankSpec
