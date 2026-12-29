import { defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { followKey, sendKey } from '@waterfallsim/studio/scene/zone-effects'
import { zones } from '@waterfallsim/studio/scene/zones'

const dials = [
  'filmMix', 'iso', 'exposure', 'contrast', 'localContrast', 'halation', 'grain', 'grainSize', 'grainColor', 'filmRate',
] as const satisfies readonly Parameter[]
export type DarkroomDial = typeof dials[number]
export const darkroomKeys = [
  'filmBypass', 'stock', 'filmWet', ...dials, ...zones.map(zone => sendKey('halation', zone)), followKey('halation'),
] as const satisfies readonly (keyof Settings)[]

// Loading a roll keeps the meter, print controls and grain where they are.
// A previously closed stock mix must let the new emulsion through.
export function loadStock(s: Settings, stock: Settings['stock']): Partial<Settings> {
  return {
    stock,
    ...(s.filmBypass ? { filmBypass: false } : {}),
    ...(s.filmWet === 0 && stock !== 'Neutral' ? { filmWet: 100 } : {}),
    ...(!s.filmMix && stock !== 'Neutral' ? { filmMix: 1 } : {}),
  }
}

// A program changes the entire print in one edit. Compensate higher ISO in
// stops so a dense negative still shows detail in the waterfall. Preserve
// the seven material amounts, mask, lens, mappings and scene lighting.
type Print = Pick<Settings, DarkroomDial | 'stock' | 'filmBypass' | 'filmWet'>
const clear: Print = {
  stock: 'Neutral', filmBypass: false, filmMix: 1, filmWet: 100, iso: 100, exposure: defaults.exposure,
  contrast: 1, localContrast: 0, halation: 0, grain: 0, grainSize: 1.2, grainColor: 0.12, filmRate: 24,
}
export const darkroomPrograms = {
  'Clear base': clear,
  'Fern slide': {
    ...clear, stock: 'Fujifilm Velvia 50', iso: 50, exposure: 0.95, contrast: 1.1,
    grain: 3, grainSize: 0.8, grainColor: 0.18,
  },
  'Mist veil': {
    ...clear, stock: 'Kodak Portra 400', iso: 400, exposure: -1.9, contrast: 0.84, halation: 0.32,
    grain: 6, grainSize: 1.45, grainColor: 0.08,
  },
  'Sandstone': {
    ...clear, stock: 'Kodak Gold 200', iso: 200, exposure: -1.4, contrast: 1.12, halation: 0.16,
    grain: 9, grainSize: 1.5, grainColor: 0.3,
  },
  'Last light': {
    ...clear, stock: 'CineStill 800T', iso: 800, exposure: -3.8, contrast: 1.18, halation: 1.35,
    grain: 8, grainSize: 1.65, grainColor: 0.23,
  },
  'Silver falls': {
    ...clear, stock: 'Ilford HP5 Plus', iso: 400, exposure: -2.2, contrast: 1.22,
    grain: 12, grainSize: 1.35, grainColor: 0,
  },
  'Faded reel': {
    ...clear, stock: 'Kodak Gold 200', filmMix: 0.78, iso: 100, exposure: -0.1, contrast: 0.68, halation: 0.83,
    grain: 42, grainSize: 3.15, grainColor: 0.45, filmRate: 18,
  },
  'Pointillist': {
    ...clear, stock: 'Fujifilm Velvia 50', filmMix: 0.89, iso: 200, exposure: -1.15, contrast: 1.29,
    grain: 76, grainSize: 6.55, grainColor: 1, filmRate: 4,
  },
  'Push two stops': {
    ...clear, stock: 'Ilford HP5 Plus', iso: 1600, exposure: -4.65, contrast: 1.41,
    grain: 26, grainSize: 2.8, grainColor: 0, filmRate: 12,
  },
  'Pale negatives': {
    ...clear, stock: 'ILFORD DELTA 400', iso: 400, exposure: -2.05, grain: 4, grainSize: 0.82, grainColor: 0,
  },
  'Station at midnight': {
    ...clear, stock: 'ILFORD DELTA 3200', iso: 3200, exposure: -5.05,
    grain: 7, grainSize: 1.66, grainColor: 0, halation: 0.11, filmRate: 20,
  },
  'Blue plate': {
    ...clear, stock: 'ILFORD ORTHO PLUS', iso: 100, exposure: -0.25, grain: 3, grainSize: 0.68, grainColor: 0,
  },
  'White orchard': {
    ...clear, stock: 'ILFORD SFX 200', iso: 200, exposure: -1.15, grain: 7, grainSize: 1.1, grainColor: 0,
  },
  'Plum grove': {
    ...clear, stock: 'LomoChrome Purple', iso: 200, exposure: -1.15, grain: 5, grainSize: 1.1, grainColor: 0.29,
  },
  'Amber sky': {
    ...clear, stock: 'LomoChrome Turquoise', iso: 200, exposure: -1.1, grain: 6, grainSize: 1.2, grainColor: 0.26,
  },
} satisfies Record<string, Print>
