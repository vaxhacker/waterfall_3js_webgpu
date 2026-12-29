import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'

export const christmasBank: ParameterBankSpec = {
  title: 'Christmas trees',
  fields: ['xmasTrees', 'xmasKind', 'xmasWidth', 'xmasFull', 'xmasSnow', 'xmasSway'],
  groups: [
    { title: 'Lights', fields: ['xmasLightColor', 'xmasLightShow', 'xmasLights', 'xmasGlow', 'xmasBulb', 'xmasTempo'] },
    { title: 'Baubles', fields: ['xmasTheme', 'xmasBaubles', 'xmasBaubleSize', 'xmasShine', 'xmasFigures'] },
    { title: 'Garland and topper', fields: ['xmasGarland', 'xmasGarlands', 'xmasTopper', 'xmasTopperGlow', 'xmasTopperSize'] },
    { title: 'Under the tree', fields: ['xmasGifts', 'xmasTrain'] },
  ],
}
