import { palace, palaceRecipes } from '../../simulation/buildings/palace'
import type { ParameterBankSpec } from '../settings/parameter-bank'
export const palaceBank: ParameterBankSpec = {
  title: 'Observatory',
  instant: true,
  base: palace.defaults,
  recipes: palaceRecipes,
  fields: ['palaceHeight', 'palaceSpan', 'palaceBays', 'palaceBulb', 'palacePatina', 'palaceIvory', 'palaceLight'],
}
