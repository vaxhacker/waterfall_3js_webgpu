import { printmaking, printRecipes } from '@waterfallsim/studio/scene/printmaking'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
export const printBank: ParameterBankSpec = {
  title: 'printing',
  base: printmaking.defaults,
  recipes: printRecipes,
  help: 'These inks work on any texture mode. Start with a print recipe or raise one of the three mixes.',
  fields: ['monoMix', 'etchMix', 'colorBands'],
  groups: [
    {
      title: 'Black & white',
      fields: ['monoRed', 'monoGreen', 'monoBlue', 'monoBlack', 'monoWhite', 'monoGamma', 'monoSteps'],
    },
    { title: 'Single ink & split tones', fields: ['monoHue', 'monoTint', 'monoPaper', 'monoSplit'] },
    {
      title: 'Hatching & stippling',
      fields: [
        'etchPitch',
        'etchAngle',
        'etchRipple',
        'etchFlow',
        'etchBlack',
        'etchCross',
        'etchFlecks',
        'etchScratch',
        'etchSkip',
        'etchEdge',
        'etchColor',
      ],
    },
    {
      title: 'Fluorescent highlights',
      fields: [
        'glowInk',
        'glowInkHue',
        'glowInkThreshold',
        'glowInkSoft',
        'glowInkEdge',
        'glowInkBreak',
        'glowInkSpread',
        'glowInkSecond',
      ],
    },
    {
      title: 'Celestial diagram',
      fields: [
        'diagram',
        'diagramX',
        'diagramY',
        'diagramSize',
        'diagramMarks',
        'diagramSpeed',
        'diagramWeight',
        'diagramPhase',
      ],
    },
    {
      title: 'Color plates',
      fields: ['bandCount', 'bandHue', 'bandArc', 'bandClock', 'bandKey', 'bandTone', 'bandLift'],
    },
  ],
}
