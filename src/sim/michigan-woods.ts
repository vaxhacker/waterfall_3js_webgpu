import type { ReelCue } from './reels'
import { habitat } from './scene-sounds'
import type { Settings } from './settings'
import { dissolve, shoot } from './shoot'

// The falls in the woods near Grand Marais, Michigan. All of them come down the
// same sandstone as the falls on the shore, so they borrow its walls and its
// trees, bent into a cove that hides the lake.
const fall = shoot(
  {
    region: 'Lake cliff',
    cliffShore: 85,
    cliffCaves: 0,
    cliffShallows: 0,
    cliffTrees: 100,
    sideJets: 0,
    realLight: 1,
    drift: 0.12,
    panArc: 1.4,
    tiltArc: 0.4,
    audioResponse: 18,
  } satisfies Partial<Settings>,
  ['Opus 5.6', 'Grand Marais'],
)

export const scenes = [
  fall(
    'Tahquamenon Falls',
    'Michigan · The color of root beer',
    'Root beer where it goes over the lip, cream where it lands. October holds on along the rim.',
    'Falls',
    {
      theme: 'Amber',
      // Stain leaves a lake its own color, so a light wax turns this one brown and
      // keeps the foam on it cream.
      terrainSeed: 3,
      cliffBelly: -20,
      autumn: 80,
      leafFall: 10,
      leafGold: 1,
      zonePoolCrayon: 100,
      zonePoolCrayonHue: 30,
      zonePoolCrayonSaturation: 30,
      zonePoolCrayonLightness: 74,
      zonePoolBrightness: -0.8,
      reflection: 25,
      foam: 95,
      foamUnder: 0,
      foamScatter: 2.5,
      foamRaft: 2,
      foamLife: 4,
      waterfallShape: 'Curtain',
      fallBands: 1,
      lip: 1.7,
      flow: 14,
      stainTannin: 0.8,
      stainStreaks: 0.6,
      zoneSheetSaturation: -6,
      realAir: 0.42,
      realHeight: 40,
      realPlume: 0.6,
      realShade: 0.8,
      threadScale: 1.2,
      sheetBeam: 1.5,
      breakup: 0.4,
      fallChunks: 0.1,
      fallShear: 0,
      fallFlutter: 0,
      fallRoll: 0,
      rollWater: 0,
      fallBells: 0,
      fallLace: 0,
      jetTear: 0,
      mist: 80,
      impactMist: 50,
      sun: -100,
      elevation: 17,
      skyPower: 0.45,
      exposure: 0.2,
      contrast: 1.08,
      frameX: -3.7,
      frameY: 4.1,
      frameZ: -2.6,
      frameYaw: 32,
      framePitch: 0,
      frameRadius: 6.8,
      fov: 70,
      ...habitat('High meadow', 75, 58),
      audioBirdsong: 13,
      audioCrickets: 9,
      audioField: 48,
      audioRoar: 74,
      audioSpray: 30,
      audioDrops: 9,
      audioSwell: 24,
      audioCycle: 10.5,
      audioDamping: 3400,
    },
    dissolve(14, 4),
    ['michigan', 'october', 'amber', 'curtain'],
  ),
]

export const cues: ReelCue[] = scenes.map(({ name, exit }) => ({ scene: name, ...exit }))
