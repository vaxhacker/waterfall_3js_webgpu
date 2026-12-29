import { shots } from './shot'
import type { Cue, Tour } from './tours'

// Transition length in bars, including both halves. Keep the midpoint dark
// between storms, and let the three lightning scenes play only once.
const edits = {
  cut: ['Cut', 0, {}],
  water: ['Cascade morph', 1, { waterReveal: 48, stagger: 31, feather: 84, warp: 11, waveRate: 0.4 }],
  glass: ['Soft morph', 1, { feather: 98, warp: 3, waveRate: 0.25, waveScale: 1.8 }],
  ink: ['Soft morph', 1, { feather: 70, warp: 12, swirl: -9, waveRate: -0.4, waterReveal: 28 }],
  rose: ['Soft morph', 1, { feather: 82, warp: 14, prism: 8, waveScale: 1.3, waveRate: 0.45 }],
  lip: ['Match', 0.5, { matchFrom: 1, matchTo: 1, matchY: 31, matchBlend: 48, matchZoom: 36, matchLimit: 20 }],
  landing: ['Match', 1, { matchFrom: 0, matchTo: 0, matchY: 63, matchBlend: 70, matchLimit: 19, matchPause: 36 }],
  centre: ['Match', 1, { matchFrom: 3, matchTo: 3, matchY: 50, matchZoom: 28, matchBlend: 62, matchLimit: 15 }],
  iris: ['Iris', 1, { irisX: 50, irisY: 49, irisEdge: 28 }],
  leaves: ['Wipe', 0.5, { wipeAngle: -28, wipeEdge: 33, wipeSlats: 3 }],
  scan: ['Wipe', 0.5, { wipeAngle: 90, wipeEdge: 15, wipeSlats: 7 }],
  ring: ['Ring mod', 1, { ringCount: 6, ringCycles: -1, ringBend: 4, ringColor: 17 }],
  warm: ['Fade', 1, { fadeLight: 7, fadeTint: 72, fadeHue: 22, fadeColor: 76, fadeBlur: 5 }],
  cold: ['Fade', 1, { fadeLight: 5, fadeTint: 64, fadeHue: 214, fadeColor: 69, fadeBlur: 4 }],
  dark: ['Fade', 1, { fadeLight: 0, fadeOutEase: 1.16, fadeInEase: 0.88 }],
} as const

// Bars belong to the outgoing scene, so a change of tempo starts a fresh
// phrase. The camera rests through the first bar and the last beat.
function phrase(
  scene: string, bpm: number, bars: number, edit: keyof typeof edits,
  move?: [push: number, yaw: number, tilt: number],
): Cue {
  const [mode, tail, shape] = edits[edit]
  const bar = 240 / bpm
  const half = bar * tail / 2
  const hold = bars - tail
  const c: Cue = { scene, hold: bar * hold, mode, out: half, in: half, ...shape }
  if (move) {
    const [push, yaw, tilt] = move
    c.shot = {
      ...shots['Slow push'], push, yaw, tilt,
      start: 100 / hold, finish: 100 - 25 / hold,
    }
  }
  return c
}

export const newTours: Tour[] = [
  // Stay on the crest, land in white water, then let the rings outlive the fall.
  {
    name: 'The River Takes a Breath',
    loop: true,
    cues: [
      phrase('Bamboo Downpour', 82, 6, 'water'),
      phrase('The Last Bend', 64, 4, 'water'),
      phrase('Clear Over the Lip', 96, 4, 'lip'),
      phrase('One Step from the Edge', 96, 4, 'cut'),
      phrase('In the White Room', 96, 4, 'landing'),
      phrase('The Downstream Side', 96, 6, 'glass'),
      phrase('Nothing but Rings', 72, 4, 'iris'),
      phrase('Emerald Falls', 96, 6, 'dark', [-9, 3, 1]),
    ],
  },
  // A red wing becomes a maple leaf and finally the whole sky. Exactly 48 bars.
  {
    name: 'Where Red Goes in Autumn',
    loop: true,
    cues: [
      phrase('Silver Meadow', 96, 8, 'glass', [8, -4, 0]),
      phrase('Hemp Garden', 96, 6, 'leaves'),
      phrase('Through the Ferns', 96, 4, 'cut'),
      phrase('Macaw Crossing', 96, 6, 'centre', [-7, 2, 1]),
      phrase('Near and Far', 96, 6, 'leaves'),
      phrase('Red Maple Pass', 96, 4, 'glass'),
      phrase('October Narrows', 96, 6, 'warm'),
      phrase('Golden Hour', 96, 8, 'glass', [-10, -3, 2]),
    ],
  },
  // Carry the arch through the thaw. Cut from the whole caldera to one clay dome.
  {
    name: 'A Furnace Under the Ice',
    loop: true,
    cues: [
      phrase('First Snow', 96, 6, 'cold', [-8, 2, 1]),
      phrase('Ice Cathedral', 55, 4, 'centre'),
      phrase('A Fire in the Snow', 96, 6, 'warm'),
      phrase('Ember Grotto', 96, 6, 'glass', [7, -3, 0]),
      phrase('Obsidian Forge', 55, 4, 'ink', [6, 3, -1]),
      phrase('Caldera', 70, 5, 'cut', [-12, 3, 2]),
      phrase('Boiling Mud Flats', 75, 4, 'dark'),
      phrase('Under the Overhang', 60, 5, 'cold', [-5, -2, 0]),
    ],
  },
  // Keep both macro views still for the cut from white glue to silver.
  {
    name: 'One Drop, Seven Weights',
    loop: true,
    cues: [
      phrase('The Sand Clock', 92, 6, 'ink'),
      phrase('First Light in Amber', 64, 6, 'glass'),
      phrase('Cherry Rush', 100, 5, 'water', [6, 2, -1]),
      phrase('Porcelain Thread', 96, 6, 'cut'),
      phrase('Liquid Negative', 87, 5, 'glass'),
      phrase('Mirror Test', 96, 6, 'ring', [-6, -2, 0]),
      phrase('The Mercurial Well', 77, 6, 'warm', [-8, 3, 1]),
    ],
  },
  // The 0.23 and 0.28 Hz waves line up again after the eight bars of Beat Frequency.
  {
    name: 'The Machine Learns to Count',
    loop: true,
    cues: [
      phrase('Paper Canyon', 96, 6, 'scan'),
      phrase('Helical Spring', 96, 6, 'ink', [6, 0, 0]),
      phrase('Liquid Mandala', 82, 5, 'iris'),
      phrase('Beat Frequency', 96, 8, 'cut'),
      phrase('Green Screen at the End of the World', 64, 4, 'scan'),
      phrase('Escape Key Observatory', 66, 4, 'cold'),
      phrase('The Two Operators', 64, 4, 'dark'),
    ],
  },
  // The three Moonfall phrases share a pulse and take four bars each.
  {
    name: 'The Ferryman Borrows the Sun',
    loop: true,
    cues: [
      phrase('The Aperture Opens', 58, 4, 'rose'),
      phrase('Sundog Passage', 64, 4, 'glass'),
      phrase('Saffron Moon', 96, 6, 'cold', [-6, 2, 1]),
      phrase('The Blue Inheritance', 54, 4, 'glass'),
      phrase('A Crown for the Deep', 54, 4, 'ink'),
      phrase('The Last Ferryman', 54, 4, 'warm'),
      phrase('Temple of Tides', 96, 6, 'centre', [-5, -2, 2]),
      phrase('Tithe of Gold', 54, 4, 'dark'),
    ],
  },
  // The last fade belongs to the hold. There is no next scene.
  {
    name: 'Flashes · Thunder in Three Rooms',
    loop: false, fadeIn: 1.5, fadeOut: 2,
    cues: [
      phrase('Jade Monsoon', 92, 6, 'dark'),
      phrase('Hailstone', 111, 8, 'dark'),
      phrase('Storm Organ', 96, 6, 'cut'),
    ],
  },
]
