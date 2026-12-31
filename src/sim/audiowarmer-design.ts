import { extendDials } from '@waterfallsim/sdk/parameters/dials'
import { machine } from '@waterfallsim/studio/scene/hardware'
/**
 * AUDIOWARMER, a warmer for any strip: tape-like compression, saturation and a
 * soft ceiling behind one big drive. Its dials, its starting sounds and the
 * two curves that the sound and the face share. The sound is in audiowarmer-kernel.ts.
 */
import { configuredDials } from '@waterfallsim/studio/scene/configured-dials'
import audiowarmerDials from './config/inserts/audiowarmer.json'
import { warmModels } from '@waterfallsim/studio/scene/audiowarmer-color'

export const audiowarmer = extendDials(configuredDials<keyof typeof audiowarmerDials>(audiowarmerDials, [
  'audioWarmDrive', 'audioWarmLow', 'audioWarmHigh', 'audioWarmSpeed', 'audioWarmBands',
  'audioWarmCeiling', 'audioWarmOutput', 'audioWarmMix', 'audioWarmBypass', 'audioWarmModel',
], {
  audioWarmModel: warmModels.length - 1,
}), {
  audioWarmMachine: machine('audioWarmMachine', 'Console', 'Shape the line input before Heat. Switch between transformer, discrete and integrated channel stages.'),
  audioWarmHP: [0, 'Input low cut', 0, 300, 1, 'Hz', 'Remove low frequencies before the console preamplifier. Zero switches the input filter off.'],
  audioWarmBleed: [0, 'Crosstalk', 0, 100, 1, '%', 'Blend a small filtered leak between the stereo channels of this strip. Zero preserves channel isolation.'],
  audioWarmNoise: [0, 'Desk noise', 0, 100, 1, '%', 'Add a low analog noise floor on active channels. Zero keeps the desk quiet.'],
})
export type WarmKey = keyof typeof audiowarmer.defaults
export interface WarmFrame extends Record<WarmKey, number> {
  /** How loud the sound arrives beside a volume of 55, 1 when it is not said. On
   * Master the volume comes first, and turning it down must not cool the sound. */
  loudness?: number
  /** Match the loudness anew within milliseconds of a sudden step in level. Otherwise
   * only the average over 1.5 s counts. The kernel reads it once, from its first frame. */
  followSteps?: boolean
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
  ...Object.fromEntries(([
    ['CR-1604 · Red light', 13, 0, 2, 35], ['Ghost · Silk', 6, 1, 1, 28],
    ['GS3 · Channel', 9, 1, .5, 38], ['1073 · Iron', 11, 2, .5, 40],
    ['4000 E · Attack', 8, .5, 2, 32], ['550A · Forward', 9, 0, 1.5, 25],
  ] as const).map(([name, heat, bass, air, hp], i) => [name, { ...start, audioWarmMachine: i + 1,
    audioWarmDrive: heat, audioWarmLow: bass, audioWarmHigh: air, audioWarmHP: hp, audioWarmOutput: -2 }])),
} satisfies Record<string, typeof start>

// Inside the 24 dB knee the reduction is (level + 26)²/72. It joins the flat part
// with zero slope at −26 dB and reaches 8 dB of reduction with slope 2/3 at −2 dB.
// Subtracting that reduction leaves 1 dB more output per 3 dB more input.
/** By how many dB a sound is held back that would peak at `level` dB. It begins
 * softly near -26 dB at the default knee and becomes 3 to 1. Sent to the audio thread as text. */
export function squeeze(level: number, knee = 24) {
  const over = level + 14
  return over <= -knee / 2 ? 0 : over >= knee / 2 ? over * 2 / 3 : (over + knee / 2) ** 2 / (3 * knee)
}
