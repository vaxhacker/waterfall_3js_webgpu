import { palace, palaceRecipes } from '../../simulation/buildings/palace'
import type { ParameterBankSpec } from '../settings/parameter-bank'
export const palaceBank: ParameterBankSpec = {
  title: 'A Wizard’s Palace',
  instant: true,
  base: palace.defaults,
  recipes: palaceRecipes,
  fields: ['palaceHeight', 'palaceSpan', 'palaceBays', 'palaceBulb', 'palacePatina', 'palaceIvory', 'palaceLight'],
  groups: [
    { title: 'Floating hat', open: true, fields: [
      'wizardHat', 'wizardHatX', 'wizardHatZ', 'wizardHatYaw', 'wizardHatDrift', 'wizardHatHue', 'wizardHatGem',
    ] },
  ],
}
