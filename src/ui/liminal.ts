import { hallRecipes, liminal } from '../sim/liminal'
import type { ParameterBankSpec } from './parameter-bank'
export const hallBank: ParameterBankSpec = {
  title: 'gallery',
  recipes: hallRecipes,
  base: liminal.defaults,
  help: 'Raise Gallery bays to build a tiled hall around the pool. A low camera inside the colonnade brings out its reflections.',
  fields: ['hallBays', 'hallCut', 'hallWidth', 'hallLength', 'hallHeight', 'hallAisles'],
  groups: [
    {
      title: 'Walkways & stairs',
      fields: [
        'hallBeam',
        'hallDeck',
        'hallArch',
        'hallCeiling',
        'hallSlats',
        'hallBack',
        'hallPassages',
        'hallStairs',
        'hallStep',
        'hallRails',
        'hallSigns',
      ],
    },
    {
      title: 'Porcelain',
      fields: ['tileWidth', 'tileGrout', 'tileHue', 'tileTint', 'tileWear', 'tileGlaze', 'tileStripe'],
    },
    {
      title: 'Fluorescents',
      fields: [
        'tubePower',
        'tubeHue',
        'tubeTint',
        'tubeFault',
        'tubeFlicker',
        'tubeRate',
        'hallMist',
        'exitGlow',
      ],
    },
  ],
}
