import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const effluent = defineDials({
  scum: [0.67, 'Surface scum', 0, 1.5, 0.01, '', 'Gather suspended waste into rafts along the foam.'],
  flocSize: [
    1,
    'Clump scale',
    0.08,
    6,
    0.01,
    'm',
    'Grow or shrink the mottled patches of sediment and the broken edges of the slick.',
  ],
  flocTravel: [
    0.67,
    'Scum travel',
    -2,
    2,
    0.01,
    '×',
    'Carry scum down the pool or pull it back toward the falls.',
  ],
  sludge: [
    0.81,
    'Suspended sludge',
    0,
    1,
    0.01,
    '',
    'Increase dark suspended sediment in sewage. The specular layer rides above it.',
  ],
  wasteGlow: [
    1.08,
    'Effluent glow',
    0,
    6,
    0.01,
    '×',
    'Drive the glow of the fictional toxic liquid. Strong settings give the bloom filter bright filaments to spread.',
  ],
  wasteFlecks: [
    0.68,
    'Luminous flecks',
    0,
    2,
    0.01,
    '×',
    'Concentrate the brightest fluorescent streaks into the edges of the stirring field.',
  ],
  wastePulse: [0, 'Pulse depth', 0, 1, 0.01, '', 'Modulate the toxic emission at the selected pulse rate.'],
  wasteRate: [0.23, 'Pulse frequency', 0.01, 3, 0.01, 'Hz', 'Set the number of glow cycles per second.'],
})
export const effluentRecipes = {
  'Storm drain': { scum: 0.41, flocSize: 0.45, flocTravel: 1.26, sludge: 0.66 },
  Stagnant: { scum: 1.35, flocSize: 2.61, flocTravel: 0.02, sludge: 0.98 },
  'Reactor leak': { wasteGlow: 1.91, wasteFlecks: 1.68, wastePulse: 0.57, wasteRate: 0.17 },
  'Dead channel': { wasteGlow: 0.18, wasteFlecks: 0.13, scum: 1.22 },
} satisfies Record<string, Partial<typeof effluent.defaults>>
/** The clock of the picture hands them over, see effluent-clock.ts. */
export function effluentUniforms(s: Pick<Settings, keyof typeof effluent.defaults>) {
  return [s.scum, s.flocSize, s.flocTravel, s.sludge, s.wasteGlow, s.wasteFlecks, s.wastePulse, s.wasteRate]
}
