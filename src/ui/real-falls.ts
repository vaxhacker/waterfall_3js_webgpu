import { realFalls } from '../sim/real-falls'
import type { ParameterBankSpec } from './parameter-bank'

export const realFallsBank: ParameterBankSpec = {
  title: 'real falls',
  help: 'Bring the falls closer to photos of real ones. Everything here starts off. Start with a preset, then set how tall they should seem.',
  recipes: {
    'Small falls': { realFootLine: 1, realPlume: .8, realVeil: .7 },
    'Tall and heavy': { realHeight: 60, realPlume: .6, realVeil: .7 },
    'Wide and heavy': { realHeight: 57, realPlume: .8, realVeil: .7 },
    'Into the sun': { realHeight: 100, realPlume: .8, realVeil: .7, realGlow: 1 },
    'Long and thin': { realHeight: 436, realPlume: .8, realVeil: .7 },
  },
  base: realFalls.defaults,
  fields: ['realHeight', 'realFootLine'],
  groups: [
    { title: 'Mist', open: true, fields: ['realPlume', 'realVeil', 'realPuffs', 'realGlow'] },
  ],
}
