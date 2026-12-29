import { terraceRecipes, terraces } from '@waterfallsim/studio/scene/terraces'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'

export const terraceBank = {
  title: 'Cloud Terraces',
  help: 'Place Mesoamerican-inspired buildings and sculpture on any landscape. The Water forge recipe adds a furnace and tilt hammer. Use Wheel speed in Waterfront to set its rhythm.',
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
    {
      title: 'Workshop',
      fields: ['oreForge', 'forgeHeat', 'forgeBlast', 'forgeTap', 'forgeFlue'],
    },
    {
      title: 'Tilt hammer',
      fields: ['forgeRace', 'forgeSparks', 'forgeThrow', 'forgeStrike'],
    },
  ],
} as const satisfies ParameterBankSpec
