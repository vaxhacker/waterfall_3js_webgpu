import { mask, maskRecipes } from '../sim/mask'
import type { ParameterBankSpec } from './parameter-bank'
export const maskBank: ParameterBankSpec = {
  title: 'spillway mask',
  help: 'Start with a carving, then place the mouth around the lip. Set Stare to zero for hollow sockets.',
  base: mask.defaults,
  recipes: maskRecipes,
  fields: ['maskScale', 'maskX', 'maskY', 'maskZ', 'maskWidth', 'maskRegalia'],
  groups: [
    {
      title: 'Carving',
      fields: [
        'maskCrane',
        'maskJaw',
        'maskCheeks',
        'maskFangs',
        'maskBite',
        'maskTusks',
        'maskOdd',
        'maskDrips',
      ],
    },
    { title: 'Rib cage', fields: ['maskRibs', 'maskRibSpan'] },
    { title: 'Gaze', fields: ['maskEyes', 'maskPop', 'maskLook', 'maskIris', 'maskGlow'] },
    {
      title: 'Age & pigment',
      fields: ['maskWrinkle', 'maskSutures', 'maskPhosphor', 'maskHue', 'maskTint', 'maskPatina'],
    },
  ],
}
