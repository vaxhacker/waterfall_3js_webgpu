import { configuredDials } from '@waterfallsim/studio/scene/configured-dials'
import blkholeDials from './config/inserts/blkhole.json'

export const holeModels = ['Original', 'DSP4000 · Dark hall', 'H8000 · Wide orbit', 'Space · Swell'] as const

export const blkhole = configuredDials(blkholeDials, [
  'audioHolePre', 'audioHoleSize', 'audioHoleGravity', 'audioHoleDecay', 'audioHoleLight',
  'audioHoleCut', 'audioHoleDepth', 'audioHoleRate', 'audioHoleSpin', 'audioHoleWidth',
  'audioHoleRoot', 'audioHoleSing', 'audioHoleDuck', 'audioHoleRelease', 'audioHoleInfinite',
  'audioHoleHold', 'audioHoleMix', 'audioHoleModel', 'audioHoleBypass',
], {
  audioHoleModel: holeModels.length - 1,
})
export type HoleFrame = typeof blkhole.defaults
export type HoleKey = keyof HoleFrame
export const holeFields = Object.keys(blkhole.defaults) as HoleKey[]

// Keep routing, live performance switches and the current blend on recall.
const { audioHoleBypass: _b, audioHoleHold: _f, audioHoleInfinite: _i, audioHoleMix: _m, ...tuning } = blkhole.defaults
export const holePresets = {
  'Aurora': tuning,
  'Rack · Midnight hall': { ...tuning, audioHoleModel: 1, audioHoleSize: 99, audioHoleDecay: 64,
    audioHolePre: 74, audioHoleLight: 76, audioHoleGravity: 92, audioHoleDepth: 29, audioHoleSing: 0 },
  'Rack · Hollow bronze': { ...tuning, audioHoleModel: 1, audioHoleSize: 34, audioHoleDecay: 7.8,
    audioHoleGravity: 18, audioHoleRoot: 45, audioHoleSing: 76, audioHolePre: 6, audioHoleDepth: 8 },
  'Wide · Ice shelf': { ...tuning, audioHoleModel: 2, audioHoleDecay: 96, audioHoleWidth: 148,
    audioHoleDepth: 82, audioHoleRate: .12, audioHoleSpin: 46, audioHoleLight: 96, audioHolePre: 175 },
  'Wide · Binary sun': { ...tuning, audioHoleModel: 2, audioHoleDecay: 22, audioHoleWidth: 154,
    audioHoleGravity: -56, audioHoleSing: 36, audioHoleSpin: 81, audioHoleDepth: 93, audioHoleRate: .65 },
  'Space · Reverse tide': { ...tuning, audioHoleModel: 3, audioHoleGravity: -96, audioHoleDecay: 15,
    audioHoleSize: 94, audioHolePre: 0, audioHoleDuck: 0, audioHoleDepth: 60, audioHoleRate: .5 },
  'Space · Dub wash': { ...tuning, audioHoleModel: 3, audioHoleGravity: -28, audioHoleDecay: 9,
    audioHoleSize: 72, audioHolePre: 375, audioHoleDuck: 58, audioHoleCut: 185, audioHoleLight: 70 },
  'Red giant': {
    audioHoleModel: 0, audioHolePre: 52, audioHoleSize: 100, audioHoleGravity: 94, audioHoleDecay: 82,
    audioHoleDepth: 83, audioHoleRate: .16, audioHoleSpin: 16, audioHoleWidth: 126,
    audioHoleRoot: 38, audioHoleSing: 24, audioHoleLight: 81, audioHoleCut: 33,
    audioHoleDuck: 17, audioHoleRelease: 1250,
  },
  'Tidal reversal': {
    audioHoleModel: 0, audioHolePre: 4, audioHoleSize: 87, audioHoleGravity: -87, audioHoleDecay: 20,
    audioHoleDepth: 51, audioHoleRate: .43, audioHoleSpin: 42, audioHoleWidth: 117,
    audioHoleRoot: 45, audioHoleSing: 16, audioHoleLight: 95, audioHoleCut: 61,
    audioHoleDuck: 8, audioHoleRelease: 450,
  },
  'Orbital glass': {
    audioHoleModel: 0, audioHolePre: 12, audioHoleSize: 47, audioHoleGravity: -34, audioHoleDecay: 12,
    audioHoleDepth: 92, audioHoleRate: .92, audioHoleSpin: 34, audioHoleWidth: 134,
    audioHoleRoot: 62, audioHoleSing: 32, audioHoleLight: 100, audioHoleCut: 165,
    audioHoleDuck: 21, audioHoleRelease: 360,
  },
  'Distant choir': {
    audioHoleModel: 0, audioHolePre: 19, audioHoleSize: 93, audioHoleGravity: 76, audioHoleDecay: 58,
    audioHoleDepth: 70, audioHoleRate: .22, audioHoleSpin: 24, audioHoleWidth: 131,
    audioHoleRoot: 43, audioHoleSing: 58, audioHoleLight: 91, audioHoleCut: 86,
    audioHoleDuck: 36, audioHoleRelease: 920,
  },
  'Photon ring': {
    audioHoleModel: 0, audioHolePre: 280, audioHoleSize: 59, audioHoleGravity: 34, audioHoleDecay: 46,
    audioHoleDepth: 54, audioHoleRate: .27, audioHoleSpin: 38, audioHoleWidth: 114,
    audioHoleRoot: 50, audioHoleSing: 31, audioHoleLight: 94, audioHoleCut: 28,
    audioHoleDuck: 52, audioHoleRelease: 620,
  },
  'Event horizon': {
    audioHoleModel: 0, audioHolePre: 1750, audioHoleSize: 97, audioHoleGravity: 62, audioHoleDecay: 128,
    audioHoleDepth: 53, audioHoleRate: .08, audioHoleSpin: 9, audioHoleWidth: 145,
    audioHoleRoot: 38, audioHoleSing: 72, audioHoleLight: 99, audioHoleCut: 35,
    audioHoleDuck: 77, audioHoleRelease: 1600,
  },
  'Glass pulsar': {
    audioHoleModel: 0, audioHolePre: 125, audioHoleSize: 31, audioHoleGravity: 4, audioHoleDecay: 8,
    audioHoleDepth: 80, audioHoleRate: 1.17, audioHoleSpin: 89, audioHoleWidth: 126,
    audioHoleRoot: 69, audioHoleSing: 95, audioHoleLight: 100, audioHoleCut: 215,
    audioHoleDuck: 44, audioHoleRelease: 105,
  },
  'Deep lens': {
    audioHoleModel: 0, audioHolePre: 0, audioHoleSize: 91, audioHoleGravity: 58, audioHoleDecay: 23,
    audioHoleDepth: 38, audioHoleRate: .25, audioHoleSpin: 12, audioHoleWidth: 96,
    audioHoleRoot: 31, audioHoleSing: 66, audioHoleLight: 24, audioHoleCut: 26,
    audioHoleDuck: 58, audioHoleRelease: 960,
  },
  'Solar wind': {
    audioHoleModel: 0, audioHolePre: 630, audioHoleSize: 87, audioHoleGravity: -46, audioHoleDecay: 86,
    audioHoleDepth: 74, audioHoleRate: .34, audioHoleSpin: 72, audioHoleWidth: 158,
    audioHoleRoot: 57, audioHoleSing: 12, audioHoleLight: 89, audioHoleCut: 78,
    audioHoleDuck: 87, audioHoleRelease: 1280,
  },
  'Quasar choir': {
    audioHoleModel: 0, audioHolePre: 410, audioHoleSize: 74, audioHoleGravity: 69, audioHoleDecay: 75,
    audioHoleDepth: 39, audioHoleRate: .16, audioHoleSpin: 20, audioHoleWidth: 132,
    audioHoleRoot: 48, audioHoleSing: 100, audioHoleLight: 98, audioHoleCut: 53,
    audioHoleDuck: 26, audioHoleRelease: 580,
  },
  'Last transmission': {
    audioHoleModel: 0, audioHolePre: 12000, audioHoleSize: 100, audioHoleGravity: 82, audioHoleDecay: 240,
    audioHoleDepth: 33, audioHoleRate: .06, audioHoleSpin: 3, audioHoleWidth: 100,
    audioHoleRoot: 43, audioHoleSing: 48, audioHoleLight: 100, audioHoleCut: 51,
    audioHoleDuck: 0, audioHoleRelease: 3000,
  },
  'Dust chamber': {
    audioHoleModel: 0, audioHolePre: 27, audioHoleSize: 6, audioHoleGravity: 13, audioHoleDecay: 2.6,
    audioHoleDepth: 29, audioHoleRate: .54, audioHoleSpin: 18, audioHoleWidth: 102,
    audioHoleRoot: 55, audioHoleSing: 0, audioHoleLight: 54, audioHoleCut: 91,
    audioHoleDuck: 22, audioHoleRelease: 155,
  },
} satisfies Record<string, typeof tuning>
