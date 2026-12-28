/**
 * AUDIOWARMER, a warmer for any strip: tape-like compression, saturation and a
 * soft ceiling behind one big drive. Its dials, its starting sounds and the
 * two curves that the sound and the face share. The sound is in audiowarmer-kernel.ts.
 */
import { tapeBias, tapeStock } from './coating-design'
import { gridDrive, valveBias, valveModel, valveSag } from './valve-design'
import { defineDials } from './dials'
import { warmModels } from './audiowarmer-color'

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

export const audiowarmer = defineDials({
  audioWarmDrive: [12, 'Heat', 0, 36, 0.1, 'dB',
    'Push the sound into the warmth. Loud parts are pressed together and grow rich, and the loudness stays about the same.'],
  audioWarmLow: [1, 'Low', -12, 12, 0.1, 'dB',
    'More or less below about 110 Hz, ahead of the heat. More bass makes the whole sound move with it.'],
  audioWarmHigh: [1.5, 'High', -12, 12, 0.1, 'dB',
    'More or less above about 5 kHz, ahead of the heat. Hot highs turn soft by themselves.'],
  audioWarmSpeed: [50, 'Speed', 0, 100, 1, '%',
    'How fast the sound springs back after a loud part. Slow holds it calm, fast lets it breathe with the beat. Long loud parts always take longer.'],
  audioWarmBands: [0, 'Bands', 0, 1, 1, '',
    'One presses the whole sound at once. Three press lows, middles and highs apart, so that a kick does not pull the rest down.'],
  audioWarmCeiling: [-0.5, 'Ceiling', -18, 0, 0.1, 'dB',
    'Nothing comes out louder than this. The way up to it is soft.'],
  audioWarmOutput: [0, 'Output', -18, 18, 0.1, 'dB',
    'Louder or quieter after the heat and before the ceiling.'],
  audioWarmMix: [100, 'Mix', 0, 100, 1, '%',
    'Blend the original sound with the warm one. Zero passes the original.'],
  audioWarmBypass: [0, 'Bypass', 0, 1, 1, '',
    'Pass the original sound and keep the settings.'],
  audioWarmModel: [0, 'Vintage model', 0, warmModels.length - 1, 1, '',
    'Original keeps the previous response. Studio 15, Triode, Line Iron and Germanium emulate tape, valve, transformer and diode saturation.'],
  ...warmStation,
})
export type WarmKey = keyof typeof audiowarmer.defaults
export interface WarmFrame extends Record<WarmKey, number> {
  /** How loud the sound arrives beside a volume of 55, 1 when it is not said. On
   * Master the volume comes first, and turning it down must not cool the sound. */
  loudness?: number
}
export const warmFields = Object.keys(audiowarmer.defaults) as WarmKey[]

const { audioWarmMix: _mix, audioWarmBypass: _bypass, audioWarmModel: _model, ...start } = audiowarmer.defaults
/** Starting sounds. Model, Mix and power stay as they are. */
export const warmPresets = {
  'Bath temperature': start,
  // For drums: fast, in three bands, so the kick stays under the rest.
  'Drums in hot water': {
    ...start, audioWarmDrive: 20, audioWarmLow: 2.5, audioWarmHigh: 2, audioWarmSpeed: 78, audioWarmBands: 1, audioWarmCeiling: -1, audioWarmOutput: 0,
  },
  // For drones, strings and voices: slow and thick.
  'Slow and thick': {
    ...start, audioWarmDrive: 17, audioWarmLow: 3, audioWarmHigh: -1.5, audioWarmSpeed: 15, audioWarmBands: 0, audioWarmCeiling: -1, audioWarmOutput: 0,
  },
  // For anything that may burn.
  'Boiling over': {
    ...start, audioWarmDrive: 32, audioWarmLow: 3, audioWarmHigh: 4, audioWarmSpeed: 90, audioWarmBands: 1, audioWarmCeiling: -3, audioWarmOutput: 0,
  },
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
} satisfies Record<string, typeof start>

/** By how many dB a sound is held back that would peak at `level` dB. It begins
 * softly near -26 dB and becomes 3 to 1. Sent to the audio thread as text. */
export function squeeze(level: number, knee = 24) {
  const over = level + 14
  return over <= -knee / 2 ? 0 : over >= knee / 2 ? over * 2 / 3 : (over + knee / 2) ** 2 / (3 * knee)
}
