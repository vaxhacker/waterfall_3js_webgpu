import { shoot } from '@waterfallsim/studio/scene/shoot'

// Cut straight to the detail so the scale of the grains is easy to compare.
const coast = shoot({
  sky: 'Sunlight', backdrop: 'Open fields', foliage: false,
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

export const strandlineScenes = [
  coast('Before the Footprints', 'Rippled sand · First light',
    'Follow the ridges along the bank until their shadows disappear into the spray.', 'Falls',
    { ...sand, frameX: -0.35, frameY: 2.38, frameZ: -1.8, frameYaw: 21, framePitch: 9,
      frameRadius: 10.9, fov: 48 }, cut, ['ripples', 'sand', 'wide view']),
  coast('Each Grain Casts a Shadow', 'Rippled sand · Raking light',
    'Low light crosses the sand from the side. Look for separate grains between the shallow crests.', 'Falls',
    { ...sand, path: 'Manual', frameX: 0.88, frameY: 6.1, frameZ: -2.95, frameYaw: 11,
      framePitch: 22, frameRadius: 2.3, fov: 34, focus: 2.3 }, fade, ['sand', 'close-up']),
]
