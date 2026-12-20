import { mask, maskRecipes } from '../sim/mask'
import type { ParameterBankSpec } from './parameter-bank'
export const maskBank: ParameterBankSpec = {
  title: 'spillway mask',
  base: mask.defaults,
  recipes: maskRecipes,
  fields: ['maskScale', 'maskX', 'maskY', 'maskZ', 'maskWidth', 'maskRegalia'],
  groups: [
    { title: 'Carving', fields: ['maskCrane', 'maskJaw', 'maskCheeks', 'maskFangs', 'maskBite', 'maskOdd'] },
    { title: 'Gaze', fields: ['maskEyes', 'maskPop', 'maskLook', 'maskIris', 'maskGlow'] },
    { title: 'Age & pigment', fields: ['maskWrinkle', 'maskHue', 'maskTint', 'maskPatina'] },
  ],
}
