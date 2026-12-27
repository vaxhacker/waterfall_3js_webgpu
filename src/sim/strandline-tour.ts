import { shoot } from './shoot'

// One minute from the high water mark to the reef. Use straight cuts into
// the details so a moving transition never obscures the size of the grains.
const coast = shoot({
  region: 'Sea arch', sky: 'Sunlight', backdrop: 'Open fields', foliage: false,
  grain: 0, bloom: 6, shafts: 8, haze: 0.16, skyPower: 0.74, ambient: 1.12,
  exposure: -0.35, sunlight: 1.15, vibrance: 98, wind: 0.1, sideJets: 0,
  fallGather: 76, lip: 0.66, flow: 5.6, mist: 9, spray: 24, foam: 32, pulse: 0,
  drift: 0.1, push: 0.03, panArc: 4, tiltArc: 0.6, rockHeight: 0.72, rockWidth: 0.78,
  opening: 1.85, depth: 1.6, clearWater: 2.4, absorption: 0.61, glass: 0.57,
  normal: 46, ripple: 35, swell: 0.24, reflection: 54, shoreFoam: 0.42,
  audioField: 21, audioDrops: 33, audioRoar: 47, audioSpray: 28,
}, ['shoreline', 'coastal textures', 'photography', 'beach'])

const cut = { mode: 'Cut', hold: 10, out: 0, in: 0 } as const
const fade = { mode: 'Fade', hold: 9, out: 0.5, in: 0.5 } as const
const sand = {
  bed: 'Rippled sand', region: 'Open highlands', terrainSeed: 6883, waterfallShape: 'Veil',
  sun: 93, elevation: 14, textureScale: 1.15, wetness: 18, rockHeight: 0.54,
} as const
const strand = {
  bed: 'Shell beach', terrainSeed: 3162, waterfallShape: 'Horsetail',
  sun: -122, elevation: 34, textureScale: 0.9, wetness: 82, shoreFoam: 0.57,
} as const
const reef = {
  bed: 'Coral reef', terrainSeed: 3725, waterfallShape: 'Split fan',
  sun: 151, elevation: 62, wetness: 94, depth: 1.2, textureScale: 0.85,
  // Compensate for the polarizer’s 1.32 stops of light loss.
  exposure: 0.95, opticalFilter: 'Circular polarizer', filterStrength: 88, reflection: 32,
  normal: 28, swell: 0.18, absorption: 0.35, clearWater: 3.45, caustics: 1.18,
} as const

export const strandlineScenes = [
  coast('Before the Footprints', 'Rippled sand · First light',
    'Follow the ridges along the bank until their shadows disappear into the spray.', 'Falls',
    { ...sand, frameX: -0.35, frameY: 2.38, frameZ: -1.8, frameYaw: 21, framePitch: 9,
      frameRadius: 10.9, fov: 48 }, cut, ['ripples', 'sand', 'wide view']),
  coast('Each Grain Casts a Shadow', 'Rippled sand · Raking light',
    'Low light crosses the sand from the side. Look for separate grains between the shallow crests.', 'Falls',
    { ...sand, path: 'Manual', frameX: 0.88, frameY: 6.1, frameZ: -2.95, frameYaw: 11,
      framePitch: 22, frameRadius: 2.3, fov: 34, focus: 2.3 }, fade, ['sand', 'close-up']),
  coast('The Last High Tide', 'Shell beach · Sea arch',
    'The water has sorted the shells into little pockets. Follow the right bank down to the wash.', 'Falls',
    { ...strand, frameX: 0.35, frameY: 1.65, frameZ: -0.56, frameYaw: -18,
      framePitch: 16, frameRadius: 9.2, fov: 49 }, cut, ['shells', 'wide view']),
  coast('Pink Half Moons', 'Shell beach · Waterline',
    'Watch one pale shell as the water comes and goes. Its edge should stay sharp against the darker wet gravel.', 'Falls',
    { ...strand, path: 'Manual', frameX: 1.73, frameY: 0.36, frameZ: -0.91, frameYaw: -43,
      framePitch: 12, frameRadius: 2.05, fov: 30, focus: 2.1 }, fade, ['shells', 'close-up']),
  coast('A Window in the Wash', 'Coral reef · Shallows',
    'Watch the school cross the pale bottom. The broken sunlight moves faster than the fish.', 'Falls',
    { ...reef, fish: 14, schoolZ: 3.7, schoolSpread: 1.3, swimDepth: 0.58, animalSize: 0.66,
      seaGlow: 0.22, frameX: 0, frameY: 0.1, frameZ: 2.72, frameYaw: 13, framePitch: 38,
      frameRadius: 7.8, fov: 46 }, cut, ['reef', 'fish', 'wide view']),
  coast('The Maze Below', 'Coral reef · Overhead',
    'Look straight down through the last few ripples. Trace a groove in the coral while the bright lines of sunlight pass over it.', 'Falls',
    { ...reef, path: 'Manual', fish: 0, frameX: 0.41, frameY: 0, frameZ: 3.46, frameYaw: -7,
      framePitch: 77, frameRadius: 1.7, fov: 32, focus: 2.8, spray: 12, mist: 5 },
    fade, ['reef', 'brain coral', 'close-up']),
]
