import type { Settings } from '../settings'

// Water that looks like something else and stays water. Each shape comes from
// the falls, the surges or the pool, and nothing else is put in the picture.
const bare = {
  foliage: false,
  grass: 0,
  shrubs: 0,
  sideJets: 0,
  haze: 0.3,
  mist: 12,
} satisfies Partial<Settings>

type Zone = 'Stone' | 'Pool' | 'Sheet' | 'Spray' | 'Sky'
const crayon = (zone: Zone, amount: number, hue: number, saturation: number, lightness: number): Partial<Settings> => ({
  [`zone${zone}Crayon`]: amount,
  [`zone${zone}CrayonHue`]: hue,
  [`zone${zone}CrayonSaturation`]: saturation,
  [`zone${zone}CrayonLightness`]: lightness,
})

export const bank13 = {
  'The Moon Has a Leak': {
    ...bare,
    region: 'Mud flats',
    basin: 45,
    sky: 'Moonlight',
    backdrop: 'Milky Way',
    skyPower: 0.08,
    sunlight: 0,
    moon: 0,
    moonLight: 0,
    moonShafts: 0,
    // The great moon stands on the lip, so the stream comes out of it.
    lunarRadius: 24,
    lunarAzimuth: -3,
    lunarElevation: 29,
    lunarPhase: 0,
    lunarPower: 2,
    lunarHalo: 0.5,
    lunarSpill: 1.4,
    lunarHue: 40,
    lunarCloud: 0,
    waterfallShape: 'Horsetail',
    flow: 4,
    normal: 20,
    reflection: 140,
    ...crayon('Sheet', 85, 38, 88, 62),
    ...crayon('Pool', 70, 38, 88, 40),
    ...crayon('Spray', 90, 38, 88, 60),
    zoneStoneBrightness: -2,
    exposure: -0.7,
    frameX: -0.72,
    frameY: 7.2,
    frameZ: -3,
    frameYaw: 0,
    framePitch: -21,
    frameRadius: 14,
    fov: 68,
  },
} satisfies Record<string, Partial<Settings>>
