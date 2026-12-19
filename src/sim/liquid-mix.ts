import type { Settings } from './settings'
import { liquids, type Liquid } from './liquids'

export const mixtureDefaults = {
  liquidB: 'Honey' as Liquid,
  liquidMix: 0,
  mixBias: 0,
  mixPattern: 0,
  mixScale: 1,
  mixSwirl: 0.62,
  mixStretch: 1.5,
  mixSpeed: 1,
  mixBoundary: 0.08,
  mixFoam: 0,
  mixDrag: 0,
  mixSurface: 0,
}
export const mixtureControls = {
  liquidMix: ['Liquid B share', 0, 100, 0.1, '%'],
  mixBias: ['Ratio bias', -4, 4, 0.01, 'EV'],
  mixPattern: ['Marbling', 0, 1, 0.01, ''],
  mixScale: ['Ribbon size', 0.05, 5, 0.01, 'm'],
  mixSwirl: ['Mixing eddies', 0, 3, 0.01, '×'],
  mixStretch: ['Ribbon stretch', 0.2, 10, 0.01, '×'],
  mixSpeed: ['Mix travel', -3, 3, 0.01, '×'],
  mixBoundary: ['Interface width', 0.005, 0.5, 0.001, ''],
  mixFoam: ['Interface bubbles', 0, 2, 0.01, '×'],
  mixDrag: ['Excess viscosity', -4, 4, 0.01, 'EV'],
  mixSurface: ['Surface interaction', -1, 1, 0.01, ''],
} as const
export const mixtureAdvice: Record<keyof typeof mixtureDefaults, string> = {
  liquidB: 'Pick the second fluid. The main liquid and its physical controls stay editable as ingredient A.',
  liquidMix:
    'Set the proportion of B. At the ends the other ingredient contributes nothing. The meter includes ratio bias.',
  mixBias: 'Multiply the B to A ratio by two per stop. Useful for fine control near the ends.',
  mixPattern: 'At zero the colors blend evenly. At one, the ingredients form distinct flowing ribbons.',
  mixScale: 'Set the width of a patch of liquid B on the surface in metres.',
  mixSwirl: 'Fold the two colors into each other with flowing eddies.',
  mixStretch: 'Draw the patches into long strands along the flow.',
  mixSpeed: 'Move the color boundary with the current, freeze it or reverse its travel.',
  mixBoundary: 'Adjust the width of the soft join where the two colors meet.',
  mixFoam: 'Catch pinpricks of foam along the boundary where the two liquids meet.',
  mixDrag: 'Thicken or thin the emulsion. Each stop doubles or halves viscosity at an even mixture.',
  mixSurface: 'Change surface tension at the interface. Positive values draw the mixture together.',
}
export const mixtureRecipes = {
  'Sugar house': {
    liquid: 'Maple syrup',
    liquidB: 'Water',
    liquidMix: 22,
    mixPattern: 0.71,
    mixScale: 0.57,
    mixSwirl: 0.31,
    mixSpeed: 0.31,
    mixStretch: 3.6,
    mixBoundary: 0.025,
    mixFoam: 0.04,
  },
  Treacle: {
    liquid: 'Honey',
    liquidB: 'Molasses',
    liquidMix: 53,
    mixPattern: 0.93,
    mixScale: 0.61,
    mixSwirl: 0.28,
    mixSpeed: 0.17,
    mixStretch: 4.8,
    mixDrag: 0.06,
    mixFoam: 0.02,
  },
  'Amber current': {
    liquid: 'Water',
    liquidB: 'Honey',
    liquidMix: 37,
    mixPattern: 0.94,
    mixScale: 0.93,
    mixSwirl: 0.86,
    mixStretch: 3.4,
    mixDrag: 0.5,
    mixFoam: 0.42,
  },
  'Ink in ice': {
    liquid: 'Methane',
    liquidB: 'Oil',
    liquidMix: 42,
    mixPattern: 1,
    mixBoundary: 0.042,
    mixScale: 1.34,
    mixSwirl: 1.02,
    mixStretch: 2.1,
    mixDrag: -0.7,
  },
  'Molten ore': {
    liquid: 'Magma',
    liquidB: 'Liquid metal',
    liquidMix: 55,
    mixPattern: 0.95,
    mixBoundary: 0.045,
    mixScale: 1.2,
    mixSwirl: 0.85,
    mixStretch: 2.56,
    mixSpeed: 0.43,
  },
  'Cherry cream': {
    liquid: 'Kool-Aid',
    liquidB: 'Elmer’s Glue',
    liquidMix: 29,
    mixPattern: 0.89,
    mixScale: 0.63,
    mixStretch: 1.89,
    mixDrag: -1.3,
  },
  'Silt fan': {
    liquid: 'Water',
    liquidB: 'Sand',
    liquidMix: 32,
    mixPattern: 0.78,
    mixScale: 2,
    mixBoundary: 0.16,
    mixStretch: 1.8,
    mixFoam: 0.45,
  },
  'Canal scum': {
    liquid: 'Sewage',
    liquidB: 'Oil',
    liquidMix: 23,
    mixPattern: 0.91,
    mixScale: 1.46,
    mixSwirl: 1.5,
    mixStretch: 1.7,
    mixBoundary: 0.04,
    mixFoam: 0.8,
  },
  Fallout: {
    liquid: 'Toxic waste',
    liquidB: 'Water',
    liquidMix: 64,
    mixPattern: 0.93,
    mixScale: 0.78,
    mixStretch: 2.82,
    mixSwirl: 0.61,
    mixFoam: 0.12,
  },
  'Ion storm': {
    liquid: 'Oil',
    liquidB: 'Plasma',
    liquidMix: 18,
    mixPattern: 1,
    mixScale: 0.51,
    mixSwirl: 0.61,
    mixBoundary: 0.022,
    mixStretch: 2.25,
    mixSpeed: 0.48,
  },
} satisfies Record<string, Partial<Settings>>
export function fraction(s: Settings) {
  const t = s.liquidMix / 100
  if (t === 0 || t === 1) return t
  const w = t * 2 ** s.mixBias
  return w / (1 - t + w)
}
export function shareOf(s: Settings, liquid: Liquid) {
  const w = fraction(s)
  return (s.liquid === liquid ? 1 - w : 0) + (s.liquidB === liquid ? w : 0)
}
// Mix the Lorentz–Lorenz term by volume, then solve for n.
const polar = (n: number) => (n * n - 1) / (n * n + 2)
const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
/** Apply exactly once after modulation, keeping the primary sliders editable. */
export function liquidState(s: Settings): Settings {
  if (!s.liquidMix) return s
  return { ...s, ...mixtureProperties(s) }
}
export function mixtureProperties(s: Settings) {
  const w = fraction(s),
    b = liquids[s.liquidB]
  if (w === 1) {
    const { viscosity, density, tension, ior, absorption } = b
    return { liquid: s.liquidB, viscosity, density, tension, ior, absorption }
  }
  const mix = (a: number, b: number) => a + (b - a) * w
  const boundary = 4 * w * (1 - w)
  const r = mix(polar(s.ior), polar(b.ior))
  return {
    ior: Math.sqrt((1 + 2 * r) / (1 - r)),
    density: mix(s.density, b.density),
    absorption: mix(s.absorption, b.absorption),
    viscosity: between(
      s.viscosity * (b.viscosity / s.viscosity) ** w * 2 ** (s.mixDrag * boundary),
      0.1,
      20000,
    ),
    tension: between(mix(s.tension, b.tension) * (1 + s.mixSurface * boundary), 1, 500),
  }
}
export function mixtureUniforms(s: Settings) {
  return [
    ...liquids[s.liquidB].tint,
    Object.keys(liquids).indexOf(s.liquidB),
    fraction(s),
    s.mixPattern,
    s.mixScale,
    s.mixSwirl,
    s.mixStretch,
    s.mixSpeed,
    s.mixBoundary,
    s.mixFoam,
  ]
}
