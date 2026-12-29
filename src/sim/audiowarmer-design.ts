/**
 * AUDIOWARMER, a warmer for any strip: tape-like compression, saturation and a
 * soft ceiling behind one big drive. Its dials, its starting sounds and the
 * two curves that the sound and the face share. The sound is in audiowarmer-kernel.ts.
 */
import { configuredDials } from '@waterfallsim/studio/scene/configured-dials'
import audiowarmerDials from './config/inserts/audiowarmer.json'
import { warmModels } from '@waterfallsim/studio/scene/audiowarmer-color'

export const audiowarmer = configuredDials(audiowarmerDials, [
  'audioWarmDrive', 'audioWarmLow', 'audioWarmHigh', 'audioWarmSpeed', 'audioWarmBands',
  'audioWarmCeiling', 'audioWarmOutput', 'audioWarmMix', 'audioWarmBypass', 'audioWarmModel',
], {
  audioWarmModel: warmModels.length - 1,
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
 * softly near -26 dB at the default knee and becomes 3 to 1. Sent to the audio thread as text. */
export function squeeze(level: number, knee = 24) {
  const over = level + 14
  return over <= -knee / 2 ? 0 : over >= knee / 2 ? over * 2 / 3 : (over + knee / 2) ** 2 / (3 * knee)
}
