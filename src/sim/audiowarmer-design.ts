/**
 * AUDIOWARMER, a warmer for any strip: tape-like compression, saturation and a
 * soft ceiling behind one big drive. Its dials, its starting sounds and the
 * two curves that the sound and the face share. The sound is in audiowarmer-kernel.ts.
 */
import { defineDials } from './dials'
import { warmModels } from './audiowarmer-color'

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
    audioWarmDrive: 20, audioWarmLow: 2.5, audioWarmHigh: 2, audioWarmSpeed: 78, audioWarmBands: 1, audioWarmCeiling: -1, audioWarmOutput: 0,
  },
  // For drones, strings and voices: slow and thick.
  'Slow and thick': {
    audioWarmDrive: 17, audioWarmLow: 3, audioWarmHigh: -1.5, audioWarmSpeed: 15, audioWarmBands: 0, audioWarmCeiling: -1, audioWarmOutput: 0,
  },
  // For anything that may burn.
  'Boiling over': {
    audioWarmDrive: 32, audioWarmLow: 3, audioWarmHigh: 4, audioWarmSpeed: 90, audioWarmBands: 1, audioWarmCeiling: -3, audioWarmOutput: 0,
  },
} satisfies Record<string, typeof start>

// Inside the 24 dB knee the reduction is (level + 26)²/72. It joins the flat part
// with zero slope at −26 dB and reaches 8 dB of reduction with slope 2/3 at −2 dB.
// Subtracting that reduction leaves 1 dB more output per 3 dB more input.
/** By how many dB a sound is held back that would peak at `level` dB. It begins
 * softly near -26 dB and becomes 3 to 1. Sent to the audio thread as text. */
export function squeeze(level: number) {
  const over = level + 14, knee = 24
  return over <= -knee / 2 ? 0 : over >= knee / 2 ? over * 2 / 3 : (over + knee / 2) ** 2 / (3 * knee)
}
