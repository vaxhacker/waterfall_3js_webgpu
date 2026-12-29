import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const didgeridoo = defineDials({
  audioDidgeridoo: [
    0, 'Didgeridoo level', 0, 100, 1, '%',
    'Raise to start the continuous drone while audio plays. Zero silences this instrument.',
  ],
  audioDidgeridooTune: [
    0, 'Didgeridoo tune', -7, 7, 1, 'st',
    'Transpose the drone by semitones. The shared root folds by octaves into the 50–100 Hz register first.',
  ],
  audioDidgeridooVowel: [
    38, 'Didgeridoo vowel', 0, 100, 1, '%',
    'Move the tongue from oo through ah to ee. Drag across the mouth to sweep the bright band of harmonics.',
  ],
  audioDidgeridooBreath: [
    58, 'Didgeridoo breath', 0, 100, 1, '%',
    'Drag up the mouth to blow harder. Rise from a soft sustained buzz to a full tone with turbulent air.',
  ],
  audioDidgeridooLips: [
    42, 'Didgeridoo lips', 0, 100, 1, '%',
    'Tighten the embouchure to shorten the lip opening and sharpen the buzz. Low settings round the edges.',
  ],
  audioDidgeridooBore: [
    54, 'Didgeridoo bore', 0, 100, 1, '%',
    'Flare the bore to shift the low resonances from a hollow third harmonic toward the second and fourth.',
  ],
  audioDidgeridooVoice: [
    14, 'Didgeridoo voice', 0, 100, 1, '%',
    'Hum a fifth above the drone. The two vibrations interact to give a rough, octave-down growl.',
  ],
  audioDidgeridooCircle: [
    62, 'Didgeridoo circular breath', 0, 100, 1, '%',
    'Let the cheeks take over briefly every eight beats, shifting pressure and vowel. Zero holds a single breath.',
  ],
  audioDidgeridooAccents: [
    36, 'Didgeridoo accents', 0, 100, 1, '%',
    'Add rhythmic tongue attacks to the sustained air. Zero stops automatic accents. Tap the strip to play one at any time.',
  ],
  audioDidgeridooPulses: [
    5, 'Didgeridoo pulses per bar', 1, 16, 1, '',
    'Spread this many accents across sixteen swung steps of the shared beat. Raise Accents to hear them.',
  ],
})
type Drone = typeof didgeridoo.defaults
const { audioDidgeridoo: _level, ...tone } = didgeridoo.defaults

// Leave level untouched, including when browsing sounds with the strip at zero.
export const dronePresets = {
  'Open air': tone,
  'Long tube': {
    ...tone, audioDidgeridooBore: 8, audioDidgeridooLips: 21, audioDidgeridooVowel: 9,
    audioDidgeridooBreath: 46, audioDidgeridooVoice: 0, audioDidgeridooCircle: 0, audioDidgeridooAccents: 0,
  },
  'Cheek swell': {
    ...tone, audioDidgeridooCircle: 100, audioDidgeridooVowel: 61, audioDidgeridooBreath: 71,
    audioDidgeridooLips: 31, audioDidgeridooBore: 78, audioDidgeridooAccents: 0,
  },
  'Undertone': {
    ...tone, audioDidgeridooVoice: 82, audioDidgeridooBore: 89, audioDidgeridooVowel: 26,
    audioDidgeridooCircle: 72, audioDidgeridooAccents: 28, audioDidgeridooPulses: 3,
  },
  'High tongue': {
    ...tone, audioDidgeridooVowel: 88, audioDidgeridooBreath: 72, audioDidgeridooLips: 69,
    audioDidgeridooVoice: 6, audioDidgeridooAccents: 58, audioDidgeridooPulses: 7,
  },
  'Split current': {
    ...tone, audioDidgeridooTune: 7, audioDidgeridooVoice: 53, audioDidgeridooLips: 82,
    audioDidgeridooAccents: 81, audioDidgeridooPulses: 11, audioDidgeridooCircle: 23,
  },
} satisfies Record<string, Omit<Drone, 'audioDidgeridoo'>>

/** `written` chooses the octave, where a mood has moved the root. */
export function dronePitch(root: number, transpose: number, written = root) {
  const register = written >= 200 ? 4 : written >= 100 ? 2 : 1
  return (root / register) * 2 ** (transpose / 12)
}

export function tongueBand(vowel: number) {
  return 950 + 12 * vowel
}

/** Normalized vowel and lip controls. A soft knee above 18.1 dB keeps
 * the upper ee resonance moving without letting it whistle over the bore. */
export function tongueBoost(vowel: number, lips: number) {
  const db = 11 + 10 * vowel + 3 * lips
  // tanh has slope 1 at zero. The outer .9 cancels the inner division at the join,
  // so gain and slope are continuous there. Even the hardest setting approaches
  // just 18.1 + .9 = 19 dB.
  return db <= 18.1 ? db : 18.1 + 0.9 * Math.tanh((db - 18.1) / 0.9)
}

/** Even spacing with a changing stress pattern. Use absolute sixteenths so
 * a dropped frame or tempo change cannot restart the phrase. */
export function tongueAttack(step: number, count: number) {
  // Add count to an accumulator modulo 16 each step. A remainder below count means
  // it just wrapped. There are count wraps per bar, including the one at step
  // zero.
  if ((step * Math.round(count)) % 16 >= Math.round(count)) return 0
  return step % 16 === 0 ? 1 : 0.67 + 0.23 * Math.sin(step * 1.91)
}
