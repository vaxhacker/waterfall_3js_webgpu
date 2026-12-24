import type { ReelCue } from './reels'
import type { Settings } from './settings'
import { dissolve, shoot } from './shoot'

// The falls near Grand Marais, Michigan, that come off the sandstone cliff:
// Spray, Munising in winter and in summer, Miners and Bridalveil.
const cliff = shoot(
  {
    region: 'Lake cliff',
    terrainSeed: 3,
    sideJets: 0,
    foliage: true,
    grass: 0,
    haze: 0.4,
    drift: 0.12,
    panArc: 1.4,
    tiltArc: 0.4,
    audioResponse: 18,
  } satisfies Partial<Settings>,
  ['Opus 5.6', 'Grand Marais'],
)

export const scenes = [
  cliff(
    'Spray Falls',
    'Michigan · Off the cliff into Lake Superior',
    'The river runs out of cliff and falls straight into the lake.',
    'High tides',
    {
      theme: 'Amber',
      // Looking west along the cliff, with the open lake on the right.
      terrainSeed: 321,
      cliffBelly: -90,
      cliffShore: 35,
      cliffCap: 1.5,
      cliffCaves: 40,
      cliffSeeps: 90,
      cliffShallows: 0.5,
      cliffTrees: 80,
      sky: 'Sunset',
      sun: 106,
      elevation: 6,
      sunHalo: 0.35,
      skyPower: 0.5,
      skySaturation: 1.45,
      skyContrast: 1.25,
      shafts: 20,
      lip: 0.62,
      flow: 11,
      reach: 1.45,
      fallFlare: 1.15,
      // Seventy feet of water, lit from behind. A sheet without depth keeps
      // its near edge clean from the side.
      realPace: 1,
      realHeight: 21,
      jetBulk: 0,
      fallThickness: 0.02,
      fallShear: 0,
      fallFlutter: 0,
      fallGrain: 1.2,
      fallLace: 1.2,
      fallScatter: 2,
      jetScatter: 2,
      jetSun: 1.6,
      sprayLight: 1.5,
      spray: 115,
      mist: 35,
      impactMist: 40,
      zoneSheetBrightness: 0.6,
      zoneStoneSaturation: -22,
      zoneStoneBrightness: 0.25,
      vibrance: 108,
      exposure: -0.75,
      frameX: 0.9,
      frameY: 2.95,
      frameZ: -1.15,
      frameYaw: -66.1,
      framePitch: -15.5,
      frameRadius: 8.05,
      fov: 62,
    },
    dissolve(13, 4),
    ['michigan', 'lake superior', 'sandstone'],
  ),
]

export const cues: ReelCue[] = scenes.map(({ name, exit }) => ({ scene: name, ...exit }))
