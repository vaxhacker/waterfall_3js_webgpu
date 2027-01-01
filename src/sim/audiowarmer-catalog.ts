/** Combine configured controls with the same optional hardware used by Tape. */
import { audiowarmer as base, warmPresets as factory, type WarmFrame as Basic } from '@waterfallsim/studio/scene/audiowarmer-design'
import { tapeBias, tapeStock } from '@waterfallsim/studio/scene/coating-design'
import { gridDrive, valveBias, valveModel, valveSag } from '@waterfallsim/studio/scene/valve-design'
import { extendDials } from '@waterfallsim/sdk/parameters/dials'

export { squeeze } from '@waterfallsim/studio/scene/audiowarmer-design'

const threshold = (name: string) => [0, name + ' limit', -12, 12, .1, 'dB',
  'Offset the −14 dB threshold in Three bands. Negative values press this band earlier.'] as const
const hold = (name: string) => [1, name + ' release', .25, 4, .05, '×',
  'Scale the fast and sustained release times for this band in Three bands, after the shared Release control.'] as const
const bend = (name: string) => [0, name + ' warmth', 0, 24, .1, 'dB',
  'Bend just this band, after its gain reduction and before recombination. Zero leaves it clean. Choose Three bands to hear it.'] as const

export const warmStation = {
  audioWarmKnee: [24, 'Knee', 0, 36, .1, 'dB',
    'Set the width of the transition into compression. At zero the 3:1 slope starts immediately at the threshold.'],
  audioWarmRelease: [1, 'Release', .25, 4, .05, '×',
    'Multiply both the fast and sustained recovery times set by Speed. Below one the compressor lets go sooner.'],
  audioWarmLowHz: [170, 'Low split', 45, 600, 1, 'Hz',
    'Divide lows from mids in Three bands. Put this above the rumble to let the spray keep its edge.'],
  audioWarmHighHz: [2800, 'High split', 1000, 11000, 1, 'Hz',
    'Divide mids from highs in Three bands. The split stays below 44% of the audio sample rate.'],
  audioWarmLowLimit: threshold('Low'),
  audioWarmLowRelease: hold('Low'),
  audioWarmLowBend: bend('Low'),
  audioWarmMidLimit: threshold('Mid'),
  audioWarmMidRelease: hold('Mid'),
  audioWarmMidBend: bend('Mid'),
  audioWarmHighLimit: threshold('High'),
  audioWarmHighRelease: hold('High'),
  audioWarmHighBend: bend('High'),
  audioWarmValve: valveModel,
  audioWarmGrid: gridDrive,
  audioWarmCathode: valveBias,
  audioWarmSag: valveSag,
  audioWarmStock: tapeStock,
  audioWarmBias: tapeBias,
  audioWarmFlux: [40, 'Saturation', 0, 100, .1, '%',
    'Set the field strength of Ferric or High output tape in Studio 15. At zero Studio 15 keeps its original curve.'],
} as const

export const audiowarmer = extendDials(base, warmStation)
export type WarmKey = keyof typeof audiowarmer.defaults
export type WarmFrame = Basic & Record<WarmKey, number>
export const warmFields = Object.keys(audiowarmer.defaults) as WarmKey[]

const { audioWarmMix: _mix, audioWarmBypass: _bypass, audioWarmModel: _model, ...start } = audiowarmer.defaults
/** Keep the five model choices independent of the selected program. */
export const warmPresets = {
  'Bath temperature': { ...start, ...factory['Bath temperature'] },
  'Drums in hot water': { ...start, ...factory['Drums in hot water'] },
  'Slow and thick': { ...start, ...factory['Slow and thick'] },
  'Boiling over': { ...start, ...factory['Boiling over'] },
  'Steady current': {
    ...start, audioWarmBands: 1, audioWarmDrive: 16, audioWarmValve: 2, audioWarmGrid: 14, audioWarmSag: 55,
    audioWarmKnee: 19.8, audioWarmLowHz: 155, audioWarmHighHz: 3650, audioWarmCeiling: -1,
    audioWarmLowLimit: -2, audioWarmLowRelease: 1.6, audioWarmHighLimit: -3, audioWarmHighRelease: .65,
    audioWarmLowBend: 4, audioWarmMidBend: 2, audioWarmHighBend: 6,
  },
  'Basin fog': {
    ...start, audioWarmBands: 1, audioWarmDrive: 12, audioWarmValve: 2, audioWarmGrid: 12, audioWarmSag: 55,
    audioWarmKnee: 27.4, audioWarmLowHz: 155, audioWarmHighHz: 3650, audioWarmCeiling: -1,
    audioWarmLowLimit: -2, audioWarmLowRelease: 1.6, audioWarmHighLimit: -3, audioWarmHighRelease: .65,
    audioWarmSpeed: 35, audioWarmRelease: 1.3, audioWarmLowBend: 3, audioWarmHighBend: 1,
  },
  'Ember press': {
    ...start, audioWarmBands: 1, audioWarmDrive: 23, audioWarmValve: 1, audioWarmGrid: 17,
    audioWarmKnee: 7, audioWarmLowHz: 110, audioWarmHighHz: 4800, audioWarmCeiling: -1.5, audioWarmSpeed: 76,
    audioWarmLowLimit: 3, audioWarmLowRelease: 2, audioWarmMidBend: 9, audioWarmHighBend: 4, audioWarmHighRelease: .6,
    audioWarmStock: 1, audioWarmFlux: 55, audioWarmBias: 16,
  },
  ...Object.fromEntries(Object.entries(factory)
    .filter(([, patch]) => patch.audioWarmMachine > 0)
    .map(([name, patch]) => [name, { ...start, ...patch }])),
  'Round kick': {
    ...start, audioWarmBands: 1, audioWarmDrive: 10.5, audioWarmSpeed: 68, audioWarmKnee: 13.5,
    audioWarmLowHz: 125, audioWarmHighHz: 4200, audioWarmLowBend: 5, audioWarmLowRelease: 1.4,
    audioWarmMidBend: 2, audioWarmHighBend: 1, audioWarmCeiling: -2,
  },
  'Cello grain': {
    ...start, audioWarmBands: 0, audioWarmDrive: 8.5, audioWarmSpeed: 28, audioWarmKnee: 22,
    audioWarmValve: 1, audioWarmGrid: 8, audioWarmSag: 35, audioWarmHigh: -.8, audioWarmCeiling: -2,
  },
} satisfies Record<string, typeof start>
