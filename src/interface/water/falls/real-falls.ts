import { realFalls } from '../../../simulation/water/falls/real-falls'
import type { Settings } from '../../../simulation/settings/settings'
import { surgeChoices, surgeShape } from '../../../simulation/water/surges/surge-kinds'
import { surgeRepeat } from '../../../simulation/water/surges/surge-pattern'
import type { ParameterBankSpec } from '../../settings/parameter-bank'

/** The look with surges, which Stacks turns on as well. */
export const tallAndHeavy = { realHeight: 60, realLight: 1, realCoarsen: 1, realGaps: .55, realClumps: .8, realPlume: .6, realVeil: .7, realSurges: 1, realPace: 1 }

/** Real falls and a dam, each with the surges that photos of it show. Heights
 * are the true ones of the leap in metres. Lay one over `base` below. */
export const surgeMixes: Readonly<Record<string, Partial<Settings>>> = {
  'Skógafoss': { surgeKind: 'Tongues', realHeight: 60, realPace: 1, realSurges: 1, surgeSize: 1.1,
    realLight: 1, realCoarsen: 1, realGaps: .55, realClumps: .8, realPlume: .6, realVeil: .7 },
  'Upper Yosemite Fall': { surgeKind: 'Rockets', realHeight: 436, realPace: 1, realSurges: 1, surgeRate: .7, surgeTail: 1.4, surgeBreak: .3,
    realLight: 1, realAir: 1, realCoarsen: 1, realGaps: .3, realClumps: 1, realPlume: .45, realVeil: .35 },
  'Bridalveil Fall': { surgeKind: 'Rockets', realHeight: 189, realPace: 1, realSurges: .8, surgeSize: .8, surgeWidth: .8, surgeBreak: .35, surgeSway: .6,
    realLight: 1, realAir: 1, realCoarsen: .8, realGaps: .4, realClumps: .8, realPlume: .4, realVeil: .3 },
  'Staubbach Fall': { surgeKind: 'Smoke', realHeight: 297, realPace: 1, realSurges: 1, surgeSize: 1.3, surgeSway: .45,
    realLight: .8, realAir: 1, realCoarsen: .6, realGaps: .3, realClumps: .6, realPlume: .4, realVeil: .35 },
  'Victoria Falls': { surgeKind: 'Billows', realHeight: 108, realPace: 1, realSurges: 1, surgeSize: 1.2,
    realLight: 1, realAir: .6, realCoarsen: .4, realGaps: .4, realClumps: .8, realPlume: .6, realVeil: .5 },
  'Horseshoe Falls': { surgeKind: 'Tears', realHeight: 54, realPace: 1, realSurges: .9, surgeWidth: .6,
    realLight: .5, realAir: .4, realCoarsen: .3, realGaps: .3, realClumps: .4, realPlume: .5, realVeil: .35 },
  'Iguazú, side curtain': { surgeKind: 'Beads', realHeight: 72, realPace: 1, realSurges: 1, surgeSize: .9,
    realLight: .8, realCoarsen: .5, realGaps: .8, realClumps: .6, realPlume: .5, realVeil: .5 },
  'Thruscross Dam': { surgeKind: 'Rolls', realHeight: 37, realPace: 1, realSurges: 1, surgeSize: .7, surgeWidth: 1.2,
    realLight: .8, realAir: .8, realCoarsen: .6, realGaps: .2, realClumps: .5, realPlume: .5, realVeil: .4 },
}

export const realFallsBank: ParameterBankSpec = {
  title: 'real falls',
  help: 'Bring the falls closer to photos of real ones. Everything here starts off. Start with a preset, then set how tall they should seem.',
  recipes: {
    'Small falls': { realLight: .6, realFootLine: 1, realPlume: .8, realVeil: .7 },
    'Tall and heavy': tallAndHeavy,
    'Wide and heavy': { realHeight: 57, realLight: 1, realAir: .5, realCoarsen: .3, realGaps: .4, realClumps: .7, realClumpSize: .7, realPlume: .8, realVeil: .7 },
    'Into the sun': { realHeight: 100, realLight: 1, realAir: 1.4, realCoarsen: .3, realGaps: .45, realClumps: .6, realClumpSize: .8, realPlume: .8, realVeil: .7, realGlow: 1 },
    'Long and thin': { realHeight: 436, realLight: 1, realAir: 1.5, realCoarsen: 1, realGaps: .3, realClumps: 1, realPlume: .8, realVeil: .7 },
    ...surgeMixes,
  },
  base: { ...realFalls.defaults, ...surgeChoices, ...surgeShape.defaults, ...surgeRepeat.defaults },
  fields: ['realHeight', 'realPace', 'realLight', 'realFootLine'],
  groups: [
    { title: 'Falling water', open: true, fields: ['realAir', 'realShade', 'realCoarsen', 'realGaps', 'realClumps', 'realClumpSize'] },
    { title: 'Surges', open: true, fields: ['realSurges', 'surgeKind', 'surgeSize', 'surgeRate', 'surgeWidth', 'surgeEdge', 'surgeTail', 'surgeBetween', 'surgeBreak', 'surgeSway', 'surgeRound'] },
    { title: 'Mist', open: true, fields: ['realPlume', 'realVeil', 'realPuffs', 'realGlow'] },
  ],
}
