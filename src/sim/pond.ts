import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const pond = defineDials({
  lilyPads: [
    0, 'Lily pads', 0, 48, 1, '',
    'Add clusters of floating leaves. The widest pads appear first. Crowded banks can leave some sites empty.',
  ],
  lilyBlooms: [
    0, 'Water lilies', 0, 10, 1, '',
    'Raise blossoms on their own stalks beside the pads. The flowers can also grow in open water.',
  ],
  pondScum: [
    0, 'Pond scum', 0, 100, 1, '%',
    'Spread loose threads of algae into floating mats. Whitewater and steep ripples break them up.',
  ],
  duckweed: [
    0, 'Duckweed', 0, 100, 1, '%',
    'Gather tiny paired leaves into rafts around the pads and in sheltered water. Works without algae.',
  ],
  frogs: [
    0, 'Frogs', 0, 6, 1, '',
    'Place a frog on each of the first six pads. With fewer pads the remaining frogs float with their eyes above water.',
  ],
  pondX: [
    -0.5, 'Pond position X', -5, 5, 0.05, 'm',
    'Move the first cluster across the pool. Plants settle in the nearest clear water when a rock blocks the spot.',
  ],
  pondZ: [
    4.6, 'Pond position Z', 2, 9.5, 0.05, 'm',
    'Slide the first cluster downstream toward the near bank. A low camera can hide the nearest leaves.',
  ],
  pondSpread: [
    1, 'Cluster spread', 0.35, 2, 0.01, '×',
    'Separate the groups of leaves and flowers. A small spread favors the pool center. Wider groups seek the margins.',
  ],
  pondSeed: [
    317, 'Pond seed', 1, 9999, 1, '',
    'Choose a repeatable arrangement, including leaf shapes, bloom stages, frog markings and jump times.',
  ],
  lilyDiameter: [
    44, 'Pad diameter', 16, 88, 1, 'cm',
    'Set the typical width of a mature pad. Young leaves are smaller and the edges lift into low folds.',
  ],
  lilyHue: [
    100, 'Pad hue', 0, 360, 1, '°',
    'Tint the leaf blades. Older pads have warmer rims and new leaves tend toward blue green.',
  ],
  lilyCurl: [
    1, 'Rim curl', 0, 2, 0.01, '×',
    'Lift the lobes and crinkle the leaf margins. The center follows the pool even on a curled pad.',
  ],
  lilyAge: [
    0.46, 'Leaf weathering', 0, 1, 0.01, '',
    'Add copper edges, mottling and pinholes to older lily pads. Zero keeps the blades fresh.',
  ],
  lilyDew: [
    0.52, 'Water beads', 0, 1, 0.01, '',
    'Collect sparkling droplets on the waxy surface. Move close to see individual beads.',
  ],
  lilySize: [
    23, 'Flower diameter', 8, 48, 1, 'cm',
    'Set the spread of open petals. Buds stay smaller and upright among the flowers.',
  ],
  lilyOpen: [
    0.88, 'Petal opening', 0, 1, 0.01, '',
    'Unfold the outer petals, then the inner whorl around the gold center. A few buds open later.',
  ],
  lilyPetalHue: [
    338, 'Petal hue', 0, 360, 1, '°',
    'Color the petal tips and veins. Raise Petal blush to make the color stronger.',
  ],
  lilyBlush: [
    0.52, 'Petal blush', 0, 1, 0.01, '',
    'Tint ivory flowers with the chosen petal hue. At zero the flowers stay white with golden hearts.',
  ],
  algaeHue: [
    79, 'Algae hue', 0, 360, 1, '°',
    'Change the color of the pond scum and duckweed together, from olive and lime to cooler tones.',
  ],
  duckweedSize: [
    13, 'Duckweed width', 4, 42, 1, 'mm',
    'Set the width of each tiny leaf. Move close to separate the leaf pairs in a raft.',
  ],
  pondDrift: [
    0.6, 'Raft drift', 0, 2, 0.01, '×',
    'Let the rafts and filaments gather and unwind. Zero holds their pattern still on the moving water.',
  ],
  frogLength: [
    14, 'Frog length', 5, 32, 1, 'cm',
    'Scale the frogs from snout to rump. Each one varies a little in size.',
  ],
  frogHue: [
    85, 'Frog hue', 0, 360, 1, '°',
    'Change the skin between the dark markings. The throat and gold eyes keep their own color.',
  ],
  frogHops: [
    14, 'Hop interval', 0, 60, 0.5, 's',
    'Set the typical rest between short leaps. At zero frogs stay home, breathing and blinking.',
  ],
  frogBreath: [
    1, 'Throat movement', 0, 2, 0.01, '×',
    'Scale the pulsing throat and small movements of the flanks as each frog breathes.',
  ],
})

type Pond = typeof pond.defaults
export const pondRecipes = [
  { name: 'Water garden', description: 'Float pink flowers among broad leaves and two resting frogs.',
    patch: { lilyPads: 29, lilyBlooms: 6, frogs: 2, duckweed: 36, pondScum: 12 } },
  { name: 'Shaded inlet', description: 'Settle pale blooms and small leaves along a quiet margin.',
    patch: { lilyPads: 22, lilyDiameter: 35, lilyBlooms: 4, lilyBlush: 0.13, lilyHue: 117,
      duckweed: 56, pondScum: 34, pondSeed: 472, pondX: 1.55, pondZ: 4.25, pondSpread: 0.69, frogs: 1 } },
  { name: 'Frog pond', description: 'Give four frogs broad landing pads. Look for ripples after each jump.',
    patch: { lilyPads: 18, lilyDiameter: 59, lilyBlooms: 3, lilySize: 29, frogs: 4, frogLength: 23,
      frogHops: 6, duckweed: 42, pondScum: 26, pondZ: 5.4, pondSeed: 105 } },
  { name: 'Duckweed rafts', description: 'Gather bright green leaf pairs along the edges of olive ribbons.',
    patch: { pondScum: 56, duckweed: 79, duckweedSize: 19, pondSpread: 1.24, pondSeed: 861 } },
  { name: 'Clear pond', description: 'Remove pond life and restore its starting settings.', patch: {} },
] satisfies { name: string; description: string; patch: Partial<Pond> }[]

// The conserved shallow film on a hard floor can drain completely.
export const pondActive = (s: Settings) =>
  !s.hardFloor && !!(s.lilyPads || s.lilyBlooms || s.duckweed || s.pondScum || s.frogs)
