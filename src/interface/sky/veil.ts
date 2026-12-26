import { veil, veilRecipes } from '../../simulation/sky/veil'
import type { ParameterBankSpec } from '../settings/parameter-bank'

export const veilBank: ParameterBankSpec = {
  title: 'moonfall',
  help: 'Hang a canopy or suspend crystals over the pool. Presets also set the Great Moon in Orrery.',
  recipes: veilRecipes,
  base: veil.defaults,
  fields: ['veilDensity', 'shardCount'],
  groups: [
    {
      title: 'Silk canopy',
      fields: [
        'veilBearing',
        'veilHeight',
        'veilSpan',
        'veilSag',
        'veilBillow',
        'veilFolds',
        'veilSpeed',
        'veilHue',
        'veilGlow',
        'veilFringe',
        'veilHaze',
      ],
    },
    {
      title: 'Floating crystals',
      fields: [
        'shardX',
        'shardY',
        'shardZ',
        'shardLength',
        'shardWidth',
        'shardTilt',
        'shardVariation',
        'shardRadius',
        'shardSpread',
        'shardAngle',
        'shardSpeed',
        'shardHue',
        'shardPower',
        'shardGlow',
        'shardSpill',
      ],
    },
  ],
}
