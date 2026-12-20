import { growth, growthRecipes } from '../sim/growth'
import { branchRecipes } from '../sim/branches'
import type { ParameterBankSpec } from './parameter-bank'

export const growthBank: ParameterBankSpec = {
  title: 'overgrowth',
  help: 'Restart the scene for timed growth, or scrub Growth progress by hand. Branching and climbing plants share the vine controls below.',
  recipes: growthRecipes,
  base: { ...growth.defaults, foliage: true },
  fields: ['foliage', 'plantAge', 'growSeconds', 'growStart', 'growCycle', 'growWave', 'growFront'],
  groups: [
    {
      title: 'Branching vines & roots',
      grid: true,
      recipes: [
        { name: 'Maidenhair', patch: branchRecipes.Maidenhair,
          description: 'Raise pale green climbing sprays on stone. Splash beside them to open more side shoots.' },
        { name: 'Fig roots', patch: branchRecipes['Fig roots'],
          description: 'Follow the stone downhill with bare roots. Lower Growth progress to see where they begin.' },
        { name: 'Rain bells', patch: branchRecipes['Rain bells'],
          description: 'Grow amber flowers in a 24-second loop. Link growth accents below to play the forks.' },
        { name: 'Lamp garden', patch: branchRecipes['Lamp garden'],
          description: 'Climb a wall over 16 seconds, with moss and lichen underneath. Try The All-Night Substation.' },
      ],
      fields: ['branchCover', 'branchRoots', 'branchForks', 'branchThirst', 'branchPulse', 'branchMemory'],
      slot: 'branch-score',
    },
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
