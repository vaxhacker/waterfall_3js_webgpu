import { growth, growthRecipes } from '../sim/growth'
import type { ParameterBankSpec } from './parameter-bank'

export const growthBank: ParameterBankSpec = {
  title: 'overgrowth',
  help: 'Restart the scene for timed growth, or scrub Growth progress by hand. Vines attach to visible wall and cliff faces.',
  recipes: growthRecipes,
  base: { ...growth.defaults, foliage: true },
  fields: ['foliage', 'plantAge', 'growSeconds', 'growCycle', 'growWave', 'growFront'],
  groups: [
    {
      title: 'Climbing & hanging vines',
      fields: [
        'vineDensity',
        'vineDrop',
        'vineReach',
        'vineWall',
        'vineRock',
        'vineSize',
        'vineWind',
        'vineHue',
        'vineFruit',
        'bloomHue',
        'vineGlow',
      ],
      open: true,
    },
    {
      title: 'Moss & lichen',
      fields: [
        'propGrowth',
        'growthWet',
        'mossCover',
        'mossScale',
        'mossHue',
        'mossPile',
        'lichen',
        'lichenSize',
        'lichenHue',
      ],
    },
    {
      title: 'Mold & mycelium',
      fields: ['mold', 'moldHue', 'moldFuzz', 'fungus', 'fungusScale', 'fungusGlow', 'fungusHue'],
    },
  ],
}
