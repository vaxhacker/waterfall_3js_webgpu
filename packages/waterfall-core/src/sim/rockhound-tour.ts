import { shoot } from '@waterfallsim/studio/scene/shoot'

// Two sites, each in four ten-second shots. Cut from one specimen to the
// next on the same rock. The close views keep the lens, light and terrain
// fixed, so the change of grain is visible even with the tour paused.
const take = shoot({
  theme: 'Graphite', sky: 'Sunlight', skyPower: 0.68, haze: 0.24, vibrance: 94,
  bloom: 9, shafts: 8, shadowFloor: 0.06, drift: 0.1, panArc: 3, tiltArc: 0.6,
  sideJets: 0, pulse: 0, wind: 0.1, turbulence: 0.61, breakup: 0.72,
  foam: 43, spray: 29, mist: 15, ripple: 48, normal: 64, swell: 0.29,
  clearWater: 1.55, shrubs: 18, grass: 17, hemp: 0,
  audioField: 19, audioRoar: 61, audioSpray: 33, audioDrops: 26,
}, ['rockhound', 'minerals', 'stone textures', 'photography'])

const cut = { mode: 'Cut', hold: 10, out: 0, in: 0 } as const
const changeSite = { mode: 'Fade', hold: 8.5, out: 0.7, in: 0.8 } as const

const spring = {
  region: 'Open highlands', terrainSeed: 2481, backdrop: 'Alpine valley',
  rockHeight: 0.72, rockWidth: 0.86, opening: 1.85,
  sun: 126, elevation: 31, sunlight: 0.9, ambient: 1.12, exposure: -0.55,
  flow: 6.4, lip: 0.68, wetness: 76, audioRoom: 7,
} as const
const cream = {
  ...spring, bed: 'Travertine', waterfallShape: 'Curtain',
  fallBands: 3, fallGap: -17, fallIrregularity: 54, fallFray: 36,
} as const
const rose = { ...spring, bed: 'Rose granite', waterfallShape: 'Natural' } as const

// Frame the wet edge of the projecting tooth below the thin shelf. Keep
// both water and dry stone in the narrow crop as the two specimens switch.
const brink = {
  path: 'Manual', frameX: 0.55, frameY: 5.92, frameZ: -2.88,
  frameYaw: 48, framePitch: 30, frameRadius: 1.8, fov: 32, focus: 1.8,
  audioField: 9, audioDrops: 34,
} as const

const arch = {
  region: 'Sea arch', terrainSeed: 3162, backdrop: 'Open fields', foliage: false,
  rockHeight: 0.73, rockWidth: 0.78, opening: 1.7,
  sun: -148, elevation: 29, sunlight: 1, ambient: 1.28, exposure: -0.35,
  flow: 5.3, lip: 0.48, wetness: 59, shoreFoam: 0.29, audioRoom: 6,
} as const
const green = { ...arch, bed: 'Malachite', waterfallShape: 'Horsetail' } as const
const blue = { ...arch, bed: 'Blue agate', waterfallShape: 'Split fan', fallFlare: 0.86 } as const

// Look back across the pool at the toe of the right buttress. The moving
// waterline crosses the lower third of the rock in both frames.
const toe = {
  path: 'Manual', frameX: 1.69, frameY: 0.39, frameZ: -0.82,
  frameYaw: -44, framePitch: 8, frameRadius: 2.4, fov: 31, focus: 2.4,
  audioRoar: 46, audioSpray: 24, audioDrops: 43,
} as const

export const scenes = [
  take('Milk Teeth', 'Travertine · Spring',
    'Three little streams comb the pale ledge. Follow the one on the right up to its source.', 'Falls',
    { ...cream, frameX: -0.42, frameY: 3.46, frameZ: -2.23,
      frameYaw: 16, framePitch: 10, frameRadius: 11.9, fov: 44 },
    cut, ['travertine', 'wide view']),
  take('Pinholes in the Cream', 'Travertine · Close-up',
    'Each little pit holds a shadow. Follow the damp streaks down the cream face of the ledge.', 'Falls',
    { ...cream, ...brink }, cut, ['travertine', 'close-up', 'calcite']),
  take('Pepper in the Pink', 'Rose granite · Close-up',
    'The same ledge has a new grain. Black flecks sit among pink crystals right up to the water.', 'Falls',
    { ...rose, ...brink }, cut, ['rose granite', 'close-up', 'mica']),
  take('The Rose Quarry', 'Rose granite · Highlands',
    'From across the pool the speckles run together. The broken faces of the cliff pick up the pink.', 'Falls',
    { ...rose, frameX: -1.12, frameY: 2.86, frameZ: -1.8,
      frameYaw: -11, framePitch: -3, frameRadius: 12.6, fov: 45 },
    changeSite, ['rose granite', 'wide view']),
  take('The Green Vault', 'Malachite · Sea arch',
    'The river keeps its best green stone under lock and key. One narrow fall hangs in the opening.', 'Falls',
    { ...green, frameX: -0.35, frameY: 3.85, frameZ: -0.68,
      frameYaw: -11, framePitch: 1, frameRadius: 13.4, fov: 48 },
    cut, ['malachite', 'wide view']),
  take('The Pool Signs Its Name', 'Malachite · Close-up',
    'Trace the dark green curls down to the water. The pool draws a fresh line across them with every wave.', 'Falls',
    { ...green, ...toe }, cut, ['malachite', 'close-up', 'waterline']),
  take('A Wave Set in Stone', 'Blue agate · Close-up',
    'Two sets of ripples meet at the bank. Watch which ones hold still as the water slides back.', 'Falls',
    { ...blue, ...toe }, cut, ['blue agate', 'close-up', 'waterline']),
  take('The Blue Keyhole', 'Blue agate · Sea arch',
    'Two streams hang in a blue arch. This piece of the collection takes both banks to lift.', 'Falls',
    { ...blue, frameX: -0.8, frameY: 4.66, frameZ: 0,
      frameYaw: 5, framePitch: -6, frameRadius: 15.6, fov: 51 },
    changeSite, ['blue agate', 'wide view']),
]
