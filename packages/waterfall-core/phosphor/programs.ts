import { orbitRecipes, orbits } from '@waterfallsim/studio/scene/orbits'
import { rackProgram, rackVoices } from '@waterfallsim/studio/scene/video-rack'
import { videoEffectLooks } from '@waterfallsim/studio/ui/video-programs'
import type { bashPrograms } from '@waterfallsim/studio/scene/bash-programs'

// Store the choice, resolve the settings here. Rendering never sees titles.
const orbit = (
  patch: Partial<typeof orbits.defaults> & {
    juliaX?: number
    juliaY?: number
    juliaZoom?: number
    memory?: number
    power?: 4 | 5 | 8
    roots?: 3 | 4
    realFold?: boolean
    halfFold?: boolean
    absolute?: boolean
    magnet?: boolean
    pictureTrap?: 'point' | 'axes' | 'ring' | 'diamond' | 'diagonal' | 'grid'
    target?: readonly [number, number]
  },
) => ({ ...orbits.defaults, juliaX: -0.745, juliaY: 0.113, juliaZoom: 1, ...patch })
export const fractals = [
  { name: 'Off', value: null },
  { name: 'Spiral', value: orbit({ ...orbitRecipes.Spiral, target: [0.0368134445614, -0.0660449663798] }) },
  {
    name: 'Seahorse',
    value: orbit({ ...orbitRecipes.Seahorse, target: [-0.7477468117649, 0.1033100333779] }),
  },
  {
    name: 'Burning ship',
    value: orbit({ ...orbitRecipes['Burning ship'], target: [-1.7588573952957, -0.024667962266] }),
  },
  {
    name: 'Triptych',
    value: orbit({ ...orbitRecipes.Triptych, target: [-0.6490544637044, 0.159115685357] }),
  },
  { name: 'Glass', value: orbit({ ...orbitRecipes.Glass, target: [0.0465208265516, -0.0678521474202] }) },
  // The direct parameter planes and folded orbits.
  {
    name: 'Mandelbrot',
    value: orbit({
      target: [-0.7372667185465, -0.1924436357286],
      orbitPlane: 1,
      orbitX: -0.52,
      orbitTrap: 0.4,
      orbitBudget: 34,
      orbitWidth: 0.04,
    }),
  },
  {
    name: 'Tricorn',
    value: orbit({
      target: [-0.5271893395318, -0.0663732316759],
      orbitPlane: 1,
      orbitConjugate: 1,
      orbitX: -0.3,
      orbitTrap: 0.2,
      orbitWidth: 0.04,
      orbitHue: 128,
    }),
  },
  {
    name: 'Buffalo',
    value: orbit({
      target: [-0.815792984106, 0.0370421059978],
      orbitPlane: 1,
      absolute: true,
      orbitX: -0.64,
      orbitY: -0.55,
      orbitZoom: 0.5,
      orbitHue: 63,
      orbitBudget: 25,
    }),
  },
  {
    name: 'Celtic',
    value: orbit({
      target: [-0.7532384999593, -0.0612504747179],
      orbitPlane: 1,
      realFold: true,
      orbitX: -0.48,
      orbitBudget: 32,
      orbitBands: 1.35,
      orbitHue: -72,
    }),
  },
  {
    name: 'Perpendicular',
    value: orbit({
      target: [-0.496002553304, -0.0522732713487],
      orbitPlane: 1,
      halfFold: true,
      orbitX: -0.39,
      orbitY: -0.32,
      orbitTurn: 30,
      orbitBands: 1.6,
    }),
  },
  {
    name: 'Airship',
    value: orbit({
      target: [-0.0072898864746, -0.8504046546088],
      orbitFold: 1,
      orbitConjugate: 1,
      juliaX: -0.61,
      juliaY: 0.53,
      orbitWidth: 0.034,
      orbitHue: 15,
    }),
  },
  // Julia sets, including second-order recurrence.
  {
    name: 'Rabbit',
    value: orbit({
      target: [-0.1885342068142, -0.2957489861382],
      juliaX: -0.122561,
      juliaY: 0.744862,
      orbitTrap: 0.65,
      orbitWidth: 0.028,
      orbitHue: 54,
    }),
  },
  {
    name: 'Dendrite',
    value: orbit({
      target: [-0.0361111111111, -0.0338541666667],
      juliaX: 0,
      juliaY: 1,
      orbitLight: 1.3,
      orbitBands: 1.78,
      orbitTrap: 0.4,
    }),
  },
  {
    name: 'San Marco',
    value: orbit({
      target: [-0.5022627088759, -0.0927463107639],
      juliaX: -0.75,
      juliaY: 0,
      orbitWidth: 0.013,
      orbitTrap: 0.2,
      orbitHue: 109,
    }),
  },
  {
    name: 'Phoenix',
    value: orbit({
      target: [0.0267565833198, -0.3486824883355],
      juliaX: 0.56667,
      juliaY: 0,
      memory: -0.5,
      orbitTurn: 90,
      orbitBudget: 28,
      orbitBands: 1.8,
      orbitHue: 151,
    }),
  },
  {
    name: 'Dragon',
    value: orbit({
      target: [0.0343203226725, -0.0542239718967],
      juliaX: -0.8,
      juliaY: 0.156,
      orbitTrap: 0.35,
      orbitWidth: 0.048,
      orbitBands: 1.45,
    }),
  },
  {
    name: 'Frost',
    value: orbit({
      target: [-0.0570980495877, -0.1099004109701],
      juliaX: 0.285,
      juliaY: 0.01,
      orbitTrap: 0.5,
      orbitBudget: 38,
      orbitLight: 0.86,
      orbitHue: -115,
    }),
  },
  // Higher powers, rational maps and Newton basins.
  {
    name: 'Quatrefoil',
    value: orbit({
      target: [-0.6135682000054, -0.4375904507107],
      power: 4,
      juliaX: -0.5,
      juliaY: 0.22,
      orbitLight: 1.22,
      orbitBands: 2.14,
      orbitWidth: 0.02,
    }),
  },
  {
    name: 'Quintic',
    value: orbit({
      target: [-5.95092773e-5, -0.5363747490777],
      power: 5,
      orbitPlane: 1,
      orbitTrap: 0.56,
      orbitWidth: 0.035,
      orbitBands: 2,
      orbitHue: 80,
    }),
  },
  {
    name: 'Octagon',
    value: orbit({
      target: [0.7481671651204, -0.3641956753201],
      power: 8,
      juliaX: -0.51,
      juliaY: 0.42,
      orbitTrap: 0.61,
      orbitBands: 2.7,
      orbitHue: -87,
    }),
  },
  {
    name: 'Newton III',
    value: orbit({
      target: [-4.9591064e-6, 0.0001046922472],
      roots: 3,
      orbitBands: 1.23,
      orbitTrap: 0.56,
      orbitWidth: 0.028,
      orbitHue: -42,
    }),
  },
  {
    name: 'Newton IV',
    value: orbit({
      target: [-0.0002165476481, 5.78562419e-5],
      roots: 4,
      orbitBands: 1.6,
      orbitTrap: 0.66,
      orbitWidth: 0.031,
      orbitHue: 162,
    }),
  },
  {
    name: 'Magnet',
    value: orbit({
      target: [1.3712010589178, -0.0548936443494],
      magnet: true,
      orbitPlane: 1,
      orbitX: 1.45,
      orbitZoom: -0.65,
      orbitTrap: 0.7,
      orbitBudget: 28,
      orbitBands: 1.7,
    }),
  },
  // Six starting points for the depth control.
  {
    name: 'Nautilus',
    value: orbit({
      target: [-0.7435326789675, 0.1318074350853],
      orbitPlane: 1,
      orbitX: -0.743643887037151,
      orbitY: 0.13182590420533,
      orbitZoom: 10,
      orbitTrap: 0.55,
      orbitWidth: 0.016,
      orbitBudget: 95,
      orbitHue: 80,
      orbitBands: 0.61,
      orbitLight: 0.86,
    }),
  },
  {
    name: 'Elephant',
    value: orbit({
      target: [0.2735265356172, 0.59488587972],
      orbitPlane: 1,
      orbitX: 0.27322626,
      orbitY: 0.59515334,
      orbitZoom: 7,
      orbitBudget: 76,
      orbitBands: 0.83,
      orbitHue: 178,
    }),
  },
  {
    name: 'Needle',
    value: orbit({
      target: [-1.7499269139594, 7.044945e-6],
      orbitPlane: 1,
      orbitX: -1.74999841,
      orbitY: 0.0000031,
      orbitZoom: 10.5,
      orbitBudget: 96,
      orbitWidth: 0.011,
      orbitLight: 0.88,
    }),
  },
  {
    name: 'Spindrift',
    value: orbit({
      target: [-1.8612444603575, -0.0042184976908],
      orbitPlane: 1,
      orbitFold: 1,
      orbitX: -1.861,
      orbitY: -0.004,
      orbitZoom: 6.1,
      orbitWidth: 0.018,
      orbitBudget: 54,
      orbitHue: -113,
      orbitBands: 1.21,
    }),
  },
  {
    name: 'Fjord',
    value: orbit({
      target: [-0.1015741281278, 0.9569135764295],
      orbitPlane: 1,
      orbitX: -0.10109636384562,
      orbitY: 0.95628651080914,
      orbitZoom: 8.24,
      orbitTrap: 0.3,
      orbitBudget: 82,
      orbitBands: 1.13,
      orbitHue: 20,
    }),
  },
  {
    name: 'Basilica',
    value: orbit({
      target: [-1.2500034030148, 0.0204704538815],
      orbitPlane: 1,
      orbitX: -1.25066,
      orbitY: 0.02012,
      orbitZoom: 7.2,
      orbitWidth: 0.018,
      orbitBudget: 92,
      orbitHue: -60,
    }),
  },
  // The nearest visit supplies the picture coordinates. Opposite points
  // on even-power Julia boundaries give the lenses their own dive targets.
  {
    name: 'Pearl',
    value: orbit({
      pictureTrap: 'point',
      target: [0.1885342068142, 0.2957489861382],
      juliaX: -0.122561,
      juliaY: 0.744862,
      orbitHold: 0.93,
      orbitLight: 0.55,
      orbitWidth: 0.17,
      orbitHue: 32,
    }),
  },
  {
    name: 'Crosswire',
    value: orbit({
      pictureTrap: 'axes',
      target: [0.0361111111111, 0.0338541666667],
      juliaX: 0,
      juliaY: 1,
      orbitTurn: 42,
      orbitHold: 0.94,
      orbitLight: 0.56,
      orbitWidth: 0.055,
      orbitBands: 1.22,
    }),
  },
  {
    name: 'Porthole',
    value: orbit({
      pictureTrap: 'ring',
      target: [0.5022627088759, 0.0927463107639],
      juliaX: -0.75,
      juliaY: 0,
      orbitHold: 0.97,
      orbitLight: 0.43,
      orbitWidth: 0.085,
      orbitHue: 122,
    }),
  },
  {
    name: 'Kite',
    value: orbit({
      pictureTrap: 'diamond',
      target: [-0.0343203226725, 0.0542239718967],
      juliaX: -0.8,
      juliaY: 0.156,
      orbitHold: 0.89,
      orbitLight: 0.58,
      orbitWidth: 0.075,
      orbitTurn: 45,
      orbitBudget: 12,
    }),
  },
  {
    name: 'Scissors',
    value: orbit({
      pictureTrap: 'diagonal',
      target: [0.0570980495877, 0.1099004109701],
      juliaX: 0.285,
      juliaY: 0.01,
      orbitHold: 0.93,
      orbitLight: 0.5,
      orbitWidth: 0.05,
      orbitBudget: 38,
      orbitHue: -90,
    }),
  },
  {
    name: 'Lattice',
    value: orbit({
      pictureTrap: 'grid',
      target: [0.6135682000054, 0.4375904507107],
      power: 4,
      juliaX: -0.5,
      juliaY: 0.22,
      orbitHold: 0.96,
      orbitLight: 0.44,
      orbitWidth: 0.045,
      orbitHue: 78,
    }),
  },
]
export type Orbit = ReturnType<typeof orbit>

// Compact Glitch & Bash patches for a whole picture. The full scene bank
// also imports the simulator settings registry and per-material sends.
type Damage = (typeof bashPrograms)['Clean signal']
const clean: Damage = {
  glitch: 1,
  glitchSeed: 27,
  scramble: 0,
  bashJitter: 0,
  tear: 0,
  bashHeight: 19,
  split: 0,
  bashTrail: 0,
  blockLoss: 0,
  bashWidth: 1,
  bashBits: 8,
  bashFlip: 0,
  bashSort: 0,
  bashBus: 0,
  bashPlane: 0,
  bashDither: 0,
  bashHold: 0,
  bashMosh: 0,
}
const bash = (name: string, patch: Partial<Damage>) => ({ name, value: { ...clean, ...patch } })
export const digital = [
  { name: 'Off', value: null },
  bash('Prism edges', { glitch: 0.64, split: 32 }),
  bash('Loose tracking', {
    glitch: 0.54,
    glitchSeed: 277,
    scramble: 9,
    bashJitter: 0.19,
    tear: 0.22,
    bashHeight: 3,
    split: 9,
    bashTrail: 0.25,
  }),
  bash('Packet rain', {
    glitch: 0.72,
    glitchSeed: 38,
    scramble: 7.5,
    blockLoss: 0.64,
    bashWidth: 0.34,
    bashTrail: 0.23,
  }),
  bash('Sorted silk', { bashSort: 1, bashWidth: 2.6 }),
  bash('Bad address', { glitch: 0.85, bashBus: 0.76, scramble: 5, bashWidth: 0.8 }),
  bash('Barrel shift', { glitch: 0.85, bashPlane: 3, bashDither: 0.2 }),
  bash('Newsprint RAM', { bashDither: 0.94, bashSort: 0.21 }),
  bash('Lost keyframe', { glitch: 0.96, bashHold: 0.88, scramble: 3, bashWidth: 1.6 }),
  bash('Motion leak', { bashMosh: 0.93, bashHold: 0.24, scramble: 6 }),
  bash('Signal collapse', {
    glitch: 0.87,
    glitchSeed: 84,
    scramble: 4,
    bashJitter: 0.34,
    tear: 0.69,
    bashHeight: 12,
    split: 64,
    blockLoss: 0.48,
    bashWidth: 1.6,
    bashBits: 4,
    bashFlip: 0.27,
    bashTrail: 0.35,
  }),
  bash('Slow splice', { glitch: 0.65, glitchSeed: 153, scramble: 1.2, tear: 0.48, bashHeight: 82 }),
  bash('Terminal velocity', {
    glitch: 0.92,
    bashMosh: 0.54,
    bashPlane: 2,
    bashSort: 0.63,
    bashBus: 0.22,
    bashDither: 0.45,
    bashHold: 0.51,
    scramble: 4,
  }),
]
export type { Damage }

export const analog = [
  { name: 'Off', value: null },
  ...[0, 2, 1, 3, 6, 7, 8, 9].map(i => ({ name: rackVoices[i]![0], value: rackProgram(i) })),
]
export type Receiver = ReturnType<typeof rackProgram>

// The 98% return follows the sample median of the archived presets.
// Keep the short echo close to the lower quartile. See RESEARCH.md.
export type Flow = {
  petals: number
  rings: number
  speed: number
  pull: number
  spin: number
  cross: number
  dispersion?: number
  fall?: number
  whirl?: number
  mirror?: 'horizontal' | 'vertical'
  relief?: number
  referenceHz?: 30
}
const feedback = (
  name: string,
  vtFeedback: number,
  vtZoom: number,
  vtTurn: number,
  vtTint: number,
  flow: Flow,
) => ({
  name,
  value: { ...videoEffectLooks.Clean, vtFeedback, vtZoom, vtTurn, vtTint },
  flow,
})
export const toaster = [
  { name: 'Off', value: null },
  ...(['Hall of mirrors', 'Color spiral', 'Poster paint', 'Face withheld'] as const).map(name => ({
    name,
    value: videoEffectLooks[name],
  })),
  feedback('Liquid helix', 98, 0, 0.38, 2, {
    petals: 2,
    rings: 12,
    speed: 1.46,
    pull: 0.015,
    spin: 0.034,
    cross: 0,
  }),
  feedback('Riptide', 96, 0.49, -0.28, -3, {
    petals: 0,
    rings: 0,
    speed: 0.86,
    pull: 0,
    spin: 0,
    cross: 0.009,
  }),
  feedback('Cathedral', 98, 1.15, 0, 1, {
    petals: 8,
    rings: 0,
    speed: -0.5,
    pull: 0.021,
    spin: 0.032,
    cross: 0,
  }),
  feedback('Undercurrent', 94, -0.049, 0.43, -4, {
    petals: 3,
    rings: 25,
    speed: 1.73,
    pull: 0.024,
    spin: 0.015,
    cross: 0.0025,
  }),
  feedback('Event horizon', 98, -1.28, 0.65, 2, {
    petals: 0,
    rings: 34,
    speed: -1.23,
    pull: 0.012,
    spin: 0.05,
    cross: 0,
  }),
  feedback('Tidal bloom', 98, 0.051, 0, -1, {
    petals: 5,
    rings: 6,
    speed: 0.83,
    pull: 0.043,
    spin: 0.009,
    cross: 0.001,
  }),
  feedback('Fiber optics', 98, 0, 0, 0, {
    petals: 4,
    rings: 5,
    speed: 1.12,
    pull: 0.004,
    spin: 0.007,
    cross: 0.002,
    dispersion: 2.9,
  }),
  feedback('Spillway', 98, 0, 0, 0, { petals: 0, rings: 0, speed: 1.1, pull: 0, spin: 0, cross: 0, fall: 1 }),
  feedback('Royal current', 97, 0.08, 0.04, 1, {
    petals: 1,
    rings: 8,
    speed: 1.4,
    pull: 0.002,
    spin: 0.002,
    cross: 0.002,
    fall: 0.44,
    mirror: 'horizontal',
  }),
  feedback('Three eddies', 98, 0.35, 0, -2, {
    petals: 0,
    rings: 0,
    speed: 0.61,
    pull: 0,
    spin: 0,
    cross: 0,
    whirl: 0.14,
  }),
  feedback('Looking glass', 96, 0.55, 0.17, 0, {
    petals: 4,
    rings: 6,
    speed: 0.93,
    pull: 0.005,
    spin: 0.014,
    cross: 0,
    mirror: 'vertical',
  }),
  feedback('Silver relief', 97, 0.15, 0.22, -1, {
    petals: 3,
    rings: 9,
    speed: 0.63,
    pull: 0.006,
    spin: 0.005,
    cross: 0.001,
    relief: 1,
  }),
  feedback('Tape mirror', 98, 0.42, -0.19, 0, {
    petals: 3,
    rings: 9,
    speed: 0.76,
    pull: 0.0046,
    spin: 0.013,
    cross: 0.0017,
    mirror: 'horizontal',
    referenceHz: 30,
  }),
]
