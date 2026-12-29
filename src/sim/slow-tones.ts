import { audioDefaults, type AudioDesign } from '@waterfallsim/studio/scene/audio-design'

type Pair = Pick<AudioDesign, 'audioDetune' | 'audioDrift'>
const pair = (audioDetune: number, audioDrift: number): Pair => ({ audioDetune, audioDrift })

/** The sounds of Strata. Each shapes the spread and movement of its six voices. */
export const droneTones = {
  'Blue hour': pair(audioDefaults.audioDetune, audioDefaults.audioDrift),
  'Eclipse': pair(0, 69),
  'Ice floes': pair(3, 8),
  'Sun dogs': pair(16, 53),
  'Solar wind': pair(26, 13),
  'Long night': pair(37, 85),
}

/** The sounds of Choir. */
export const choirVowels = {
  'Round · oo': { audioVowel: 0 },
  'Warm · oh': { audioVowel: 24 },
  'Soft · aw': { audioVowel: audioDefaults.audioVowel },
  'Open · ah': { audioVowel: 50 },
  'Clear · eh': { audioVowel: 76 },
  'Bright · ee': { audioVowel: 100 },
}
