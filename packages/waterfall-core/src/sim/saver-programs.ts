import { idle, idleRecipes } from '@waterfallsim/studio/scene/idle'
import { night, nightRecipes } from '@waterfallsim/studio/scene/night-effects'
import { saverDefaults, saverRecipes } from '@waterfallsim/studio/scene/saver'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// Programs own only the visual layers. The sky terminal, camera, fish,
// checkered ball, sound, scene theme and modulation routes are independent.
const reset = { ...saverDefaults, ...night.defaults, ...idle.defaults }
export type SaverDial = keyof typeof reset
const dials = Object.keys(reset) as SaverDial[]
export const saverKeys = [...dials, 'saverBypass'] as const satisfies readonly (keyof Settings)[]

const recipes = {
  ...saverRecipes,
  ...idleRecipes,
  ...nightRecipes,
  'Star tunnel': { saverStars: 1.35, saverDim: 0.36, saverRate: 1.1, saverSpin: -2.1 },
  'Bubble reef': {
    aquarium: 1, tankShoals: 4, tankSize: 1.3, tankBubbles: 0.8, saverHue: 24, saverRainbow: 0.61,
    soap: 0.62, soapSize: 0.095, soapCount: 2, soapDrift: 0.023, saverDim: 0.11,
  },
  'Polar lights': {
    interference: 0.55, interferePitch: 8, interfereClip: 0.2, interfereTravel: 0.12,
    ribbons: 1.1, ribbonBands: 12, ribbonSpread: 0.13, ribbonWidth: 1.3,
    saverDim: 0.32, saverHue: 154, saverRainbow: 0.27, saverRate: 0.55,
  },
}

// Keep the two original reset scopes separate from playable selections.
export const saverResets = {
  classic: { ...idle.defaults, ...recipes.Clear },
  desktop: { ...night.defaults, ...recipes['Clear desktop'] },
}

export const saverFamilies = ['After hours', 'Classic', 'Night lights', 'Mixes'] as const
function program(
  name: Exclude<keyof typeof recipes, 'Clear' | 'Clear desktop'>,
  family: typeof saverFamilies[number],
  layer: SaverDial,
  description: string,
) {
  return { name, family, layer, description, patch: { ...reset, ...recipes[name], saverBypass: false } }
}

const breakfast = program('Breakfast flight', 'After hours', 'toasters', 'Seven winged toasters chase seven slices of toast.')
export const saverPrograms = [
  breakfast,
  program('Fishtank', 'Night lights', 'aquarium', 'Three shoals of striped fish swim below the surface.'),
  program('Bubbles', 'Classic', 'soap', 'Four layers of glass bubbles bend the waterfall.'),
  program('Hypercube', 'Classic', 'hypercube', 'A glowing four-dimensional cube rotates over the pool.'),
  program('Video wall', 'Classic', 'crtCount', 'Six CRTs play the same cube with staggered timing.'),
  program('Scope pair', 'Classic', 'crtScope', 'Two monitors trace a pair of traveling waves.'),
  program('Moire', 'Classic', 'interference', 'Fine interference rings follow the rock faces.'),
  program('Color cycle', 'Classic', 'interference', 'Thirteen color steps drift through a plasma field.'),
  program('Midnight shift', 'After hours', 'saverCity', 'Office lights blink on along the banks.'),
  program('Rose garden', 'After hours', 'saverRose', 'Seven petals unfold in luminous loops.'),
  program('Searchlight', 'After hours', 'saverSpot', 'A warm spotlight sweeps the water and banks.'),
  program('Deep spin', 'Night lights', 'lattice', 'Spinning rings rush out of the gorge.'),
  program('Sound check', 'Night lights', 'ribbons', 'Twelve ribbon traces trail a traveling wave.'),
  program('Jukebox', 'Night lights', 'lattice', 'Ribbons fan out across a five-spoke tunnel.'),
  program('Warp breakfast', 'After hours', 'toasters', 'Chrome toasters ride the star tunnel.'),
  program('Star tunnel', 'Mixes', 'saverStars', 'A field of stars spirals toward the camera.'),
  program('Bubble reef', 'Mixes', 'aquarium', 'Glass lenses drift above four shoals of fish.'),
  program('Polar lights', 'Mixes', 'ribbons', 'Green ribbons sweep across a shifting plasma field.'),
]
export type SaverProgram = typeof saverPrograms[number]

// Match authored values even while bypassed or animated.
export function currentSaver(s: Settings) {
  return saverPrograms.find(item => dials.every(key => s[key] === item.patch[key]))
}

export const saverLevels = [
  'toasters', 'toastSlices', 'saverStars', 'saverCity', 'saverRose', 'saverSpot',
  'lattice', 'ribbons', 'aquarium', 'hypercube', 'crtCount', 'soap', 'interference', 'saverDim',
] as const satisfies readonly SaverDial[]

// An empty scene initially has bypass=false for compatibility with old
// presets. Count routed levels even at the bottom of an LFO cycle.
export function hasSaver(s: Settings, live = s) {
  return saverLevels.some(key => s[key] > 0 || live[key] > 0 || s.routes[key])
}

export function saverEdited(s: Settings) {
  return dials.some(key => s[key] !== reset[key])
}

export function saverPower(s: Settings, live = s): Partial<Settings> {
  if (hasSaver(s, live)) return { saverBypass: !s.saverBypass }
  // Seed a visible flight. Keep any hand-tuned speeds, colors or sizes
  // prepared while the levels were at zero.
  if (!saverEdited(s)) return { ...breakfast.patch }
  return { saverBypass: false, toasters: recipes['Breakfast flight'].toasters }
}
