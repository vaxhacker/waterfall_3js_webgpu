import { dissolve, shoot } from '@waterfallsim/studio/scene/shoot'

// Imagined waterfalls on the San Diego coast. Every view uses the ordinary
// Lake cliff terrain, pool controls and Shore wash field recording.
const coast = shoot({
  region: 'Lake cliff', backdrop: 'Open fields', sideJets: 0, basin: 40,
  audioFieldTake: 3, audioField: 53, audioRoar: 48, audioSpray: 23, audioDrops: 9,
  audioSwell: 39, audioCycle: 9.5, audioRoom: 2, audioResponse: 25,
  foliage: true, grass: 0, cliffTrees: 12, cliffSeeps: 16, cliffCaves: 14,
  drift: 0.08, push: 0.02, panArc: 1.8, tiltArc: 0.6,
  sky: 'Sunlight', sunlight: 1.15, ambient: 1.26, shadowFloor: 0.18,
  haze: 0.35, skyPower: 0.55, exposure: -0.53, bloom: 7, shafts: 8,
  zoneStoneBrightness: 0.12, zoneStoneSaturation: 15,
  normal: 45, shoreFoam: 1.06, foam: 78, ripple: 86, swell: 0.36, travel: 0.74,
  reflection: 85, absorption: 0.78, clearWater: 1.85, depth: 3.6,
  realPace: 1, realHeight: 28, fallGrain: 1.2, fallGather: 68,
  realLight: 0.82, realAir: 0.35, mist: 17, spray: 65, impactMist: 32,
}, ['San Diego', 'California', 'Pacific', 'beach', 'ocean', 'surf', 'imagined falls'])

export const pacificScenes = [
  coast('Torrey Pines Falls', 'Torrey Pines · A waterfall over the golden bluffs',
    'Imagine a stream spilling through the sandstone above Flat Rock. Follow the foam to the long strip of wet sand.',
    'High tides', {
      terrainSeed: 321, beachWidth: 5.2, oceanSwell: 0.25, cliffShallows: 8.4,
      cliffBelly: 28, cliffShore: -32, cliffCap: 0.43, cliffLedges: 35,
      cliffFracture: 63, cliffGrain: 90, cliffLichen: 6,
      sky: 'Sunset', sun: 77, elevation: 12, zoneStoneBrightness: 0.54, zoneStoneSaturation: 26, penumbra: 1.8, skySaturation: 1.25,
      waterfallShape: 'Horsetail', lip: 0.79, flow: 10.5, reach: 1.37, fallFlare: 1.24,
      frameX: -0.69, frameY: 2.96, frameZ: -0.33, frameRadius: 12.8,
      framePitch: 0.7, frameYaw: -54.7, fov: 54, theme: 'Amber',
    }, dissolve(16, 3), ['Torrey Pines', 'Flat Rock', 'sunset', 'sandstone']),
  coast('Del Mar at Low Tide', 'Del Mar · Last light on a wide beach',
    'A thin veil drops into a channel through the sand. The next wave climbs both banks.',
    'Falls', {
      terrainSeed: 29, beachWidth: 8.2, oceanSwell: 0.15, cliffShallows: 11.2,
      cliffBelly: 11, cliffShore: 4, cliffCap: 0.28, cliffLedges: 36, cliffTrees: 27,
      cliffFracture: 24, cliffGrain: 58, cliffLichen: 11,
      sun: -105, elevation: 14, waterfallShape: 'Veil', lip: 1.08, flow: 6.4, reach: 1.32,
      frameX: 0.08, frameY: 2.1, frameZ: -0.76, frameRadius: 15.5,
      framePitch: 8, frameYaw: 45.3, fov: 51,
    }, dissolve(12), ['Del Mar', 'low tide']),
  coast('Moonlight Beach Break', 'Encinitas · White water at the headland',
    'Look along the cliff from the water. A pair of wave trains crosses below the falling stream.',
    'High tides', {
      terrainSeed: 318, beachWidth: 3.6, oceanSwell: 0.34, cliffShallows: 6.4,
      cliffBelly: -23, cliffShore: -64, cliffCaves: 47, cliffLedges: 59, cliffTrees: 9,
      cliffFracture: 77, cliffGrain: 83, cliffLichen: 4,
      sun: 137, elevation: 39, waterfallShape: 'Split fan', lip: 0.84, flow: 12.4, reach: 1.22,
      frameX: -0.74, frameY: 2.23, frameZ: -0.62, frameRadius: 12.9,
      framePitch: -2.6, frameYaw: 54.7, fov: 56,
    }, dissolve(12), ['Encinitas', 'Moonlight Beach', 'headland']),
  coast('La Jolla Shores', 'La Jolla · A sheltered sweep of sand',
    'From above the breakers, trace the bright shallows around the cove to the foot of the falls.',
    'Falls', {
      terrainSeed: 93, beachWidth: 6.3, oceanSwell: 0.12, cliffShallows: 13.5,
      cliffBelly: -36, cliffShore: 61, cliffCap: 0.32, cliffLedges: 44, cliffTrees: 22,
      cliffFracture: 37, cliffGrain: 71, cliffLichen: 21,
      sun: -130, elevation: 45, exposure: -0.76, zoneStoneBrightness: -0.09, lip: 0.63, flow: 7.2, reach: 1.12,
      clearWater: 2.7, absorption: 0.62, zonePoolSaturation: 18,
      frameX: -1.33, frameY: 1.76, frameZ: 1.09, frameRadius: 17,
      framePitch: 17, frameYaw: -30.7, fov: 52,
    }, dissolve(13), ['La Jolla Shores', 'cove']),
]
