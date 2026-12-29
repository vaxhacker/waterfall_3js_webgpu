import { palace, palaceRecipes } from '@waterfallsim/studio/scene/palace'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
export const palaceBank: ParameterBankSpec = {
  title: 'Observatory',
  instant: true,
  base: palace.defaults,
  recipes: palaceRecipes,
  fields: ['palaceHeight', 'palaceSpan', 'palaceBays', 'palaceBulb', 'palacePatina', 'palaceIvory', 'palaceLight'],
}
