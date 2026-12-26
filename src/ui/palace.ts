import { palace, palaceRecipes } from '../sim/palace'
import type { ParameterBankSpec } from './parameter-bank'
export const palaceBank: ParameterBankSpec = {
  title: 'Observatory',
  instant: true,
  base: palace.defaults,
  recipes: palaceRecipes,
  fields: ['palaceHeight', 'palaceSpan', 'palaceBays', 'palaceBulb', 'palacePatina', 'palaceIvory', 'palaceLight'],
}
