import { defineDials } from '@waterfallsim/sdk/parameters/dials'

// Geometry is inert at zero. All six structures stand on their own bases.
// Changing a material or lamp never rebuilds the shoreline.
export const relics = defineDials({
  relicGate: [
    0,
    'Ibis gate',
    0,
    1.45,
    0.01,
    '×',
    'Raise a vaulted stone gate above the falls. The two piers stay clear of the plunge. Zero removes the arch.',
  ],
  relicBays: [
    0,
    'Gallery bays',
    0,
    5,
    1,
    '',
    'Extend the damaged galleries downstream one bay at a time. Water can flow beneath the lintels.',
  ],
  relicIbis: [
    0,
    'Carved ibises',
    0,
    1.5,
    0.01,
    '×',
    'Scale the two bird sculptures on the bank plinths. Zero removes both plinths and birds.',
  ],
  relicSteps: [
    0,
    'Flooded steps',
    0,
    16,
    1,
    '',
    'Extend the curved stair from its landing down into the pool. The lowest treads lie below the surface.',
  ],
  relicGauge: [
    0,
    'Flood gauges',
    0,
    2,
    1,
    '',
    'Place a marked pillar at the waterline, then a second one across the channel. Each notch measures ten centimetres.',
  ],
  relicDial: [
    0,
    'Bronze dial',
    0,
    1.4,
    0.01,
    '×',
    'Scale the concentric rings and compass on the right bank. Zero removes the entire dial and its base.',
  ],
  relicBlue: [
    0.75,
    'Turquoise inlay',
    0,
    3,
    0.01,
    '×',
    'Light the turquoise glass in the arch, eyes, stair and dial. Add a structure to see its inlay.',
  ],
  relicAmber: [
    0.6,
    'Amber lanterns',
    0,
    3,
    0.01,
    '×',
    'Light the amber lenses and gauge notches. At zero the unlit glass still catches the sky.',
  ],
  relicPatina: [
    42,
    'Bronze patina',
    0,
    100,
    0.1,
    '%',
    'Spread green corrosion across the bronze ornaments. Metal below the waterline tarnishes first.',
  ],
  relicGilding: [
    58,
    'Burnished rims',
    0,
    100,
    0.1,
    '%',
    'Restore the warm, polished gold along exposed metal edges and the compass markings.',
  ],
})

type Key = keyof typeof relics.defaults
export const relicTerrain = [
  'relicGate',
  'relicBays',
  'relicIbis',
  'relicSteps',
  'relicGauge',
  'relicDial',
] as const satisfies readonly Key[]

export const relicRecipes = [
  { name: 'Clear water', patch: {} },
  { name: 'Processional gate', patch: { relicGate: 1, relicIbis: 1.04, relicBays: 2, relicBlue: 0.62 } },
  { name: 'Flood court', patch: { relicSteps: 16, relicGauge: 2, relicBays: 3, relicAmber: 1.23 } },
  {
    name: 'Night observatory',
    patch: { relicDial: 1.07, relicGauge: 1, relicBays: 2, relicBlue: 1.28, relicAmber: 0.95 },
  },
  {
    name: 'Complete city',
    patch: { relicGate: 1, relicIbis: 1, relicBays: 4, relicSteps: 16, relicGauge: 2, relicDial: 1 },
  },
] as const
