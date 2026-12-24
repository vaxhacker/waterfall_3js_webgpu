import { realFalls } from '../sim/real-falls'
import { surgeChoices, surgeShape } from '../sim/surge-kinds'
import type { ParameterBankSpec } from './parameter-bank'

export const realFallsBank: ParameterBankSpec = {
  title: 'real falls',
  help: 'Bring the falls closer to photos of real ones. Everything here starts off. Start with a preset, then set how tall they should seem.',
  recipes: {
    'Small falls': { realLight: .6, realFootLine: 1, realPlume: .8, realVeil: .7 },
    'Tall and heavy': { realHeight: 60, realLight: 1, realCoarsen: 1, realGaps: .55, realClumps: .8, realPlume: .6, realVeil: .7, realSurges: 1 },
    'Wide and heavy': { realHeight: 57, realLight: 1, realAir: .5, realCoarsen: .3, realGaps: .4, realClumps: .7, realClumpSize: .7, realPlume: .8, realVeil: .7 },
    'Into the sun': { realHeight: 100, realLight: 1, realAir: 1.4, realCoarsen: .3, realGaps: .45, realClumps: .6, realClumpSize: .8, realPlume: .8, realVeil: .7, realGlow: 1 },
    'Long and thin': { realHeight: 436, realLight: 1, realAir: 1.5, realCoarsen: 1, realGaps: .3, realClumps: 1, realPlume: .8, realVeil: .7 },
  },
  base: { ...realFalls.defaults, ...surgeChoices, ...surgeShape.defaults },
  fields: ['realHeight', 'realLight', 'realFootLine'],
  groups: [
    { title: 'Falling water', open: true, fields: ['realAir', 'realShade', 'realCoarsen', 'realGaps', 'realClumps', 'realClumpSize'] },
    { title: 'Surges', open: true, fields: ['realSurges', 'surgeKind', 'surgeSize', 'surgeRate', 'surgeWidth', 'surgeEdge', 'surgeTail', 'surgeBetween', 'surgeBreak', 'surgeSway'] },
    { title: 'Mist', open: true, fields: ['realPlume', 'realVeil', 'realPuffs', 'realGlow'] },
  ],
}
