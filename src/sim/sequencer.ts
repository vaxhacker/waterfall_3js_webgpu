import type { NightGlass } from '@waterfallsim/studio/scene/night-glass'
import { moodPitch } from '@waterfallsim/studio/scene/mood-design'
import { twinBass } from '@waterfallsim/studio/scene/twin-bass'
import { bassWaveIndex, twinWave, bassWaves, setBassWave } from '@waterfallsim/studio/scene/bass-waves'
import { infinityKeys } from '@waterfallsim/studio/scene/infinity-keys'
import { acid, acidPatterns, acidReader, type AcidLine } from '@waterfallsim/studio/scene/acid-patterns'
import { createAcidBass, wowCurve, attackFM } from '@waterfallsim/studio/scene/synth-tone'
import { noteReserve } from '@waterfallsim/studio/scene/note-output'
import { sleeveKeys } from '@waterfallsim/studio/scene/sleeve-keys'
import { rainKeys } from '@waterfallsim/studio/scene/lofi-keys'
import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import type { EdgeReader } from '@waterfallsim/studio/scene/scene-sensors'
import { isPictureLane, isTrigger } from '@waterfallsim/studio/scene/scene-signals'
import type { SoundScene } from '@waterfallsim/studio/scene/soundscape'

// Two bars of sixteenth notes. The first pitch is a bass note, a separate
// stack marks chord voicings. Positions may coincide across the two parts.
export type Hit = readonly [at: number, pitch: number, steps: number, accent: number, ...stack: number[]]
export type Sequence = {
  name: string
  soft?: boolean
  acid?: AcidLine
  bass: readonly Hit[]
  upper: readonly Hit[]
}
// The bass leaves the first downbeat to the kick. Hold A over the
// change of bass at the midpoint, then walk the top note back to G.
const slateDub = {
  name: 'Slate dub',
  bass: [
    [2, 0, 4.6, 0.95],
    [8, 7, 1.3, 0.54],
    [11, 0, 3.1, 0.9],
    [16, -2, 5.8, 0.81],
    [23, 3, 1.4, 0.72],
    [26, -2, 1.6, 0.6],
    [29, 0, 2.7, 0.84],
  ],
  upper: [
    [3, 19, 1.6, 0.82, 22, 26],
    [10, 27, 0.93, 0.63, 31],
    [15, 26, 4.6, 0.7],
    [18, 15, 0.95, 0.75, 22],
    [24, 17, 1.8, 0.6, 22, 26],
    [28, 19, 1.3, 0.85, 24],
  ],
} as const satisfies Sequence

export const synthPatterns: readonly [Sequence, ...Sequence[]] = [
  {
    name: 'Orchard dub',
    bass: [
      [0, 0, 3, 1],
      [5, 7, 1.4, 0.7],
      [7, 0, 3, 0.94],
      [11, 3, 1.1, 0.7],
      [14, -2, 1.6, 0.8],
      [16, 0, 3.7, 1],
      [22, 7, 2, 0.76],
      [25, 5, 1.6, 0.9],
      [27, 3, 1.7, 0.65],
      [30, -2, 1.4, 0.81],
    ],
    upper: [
      [2, 19, 0.81, 0.8, 24, 27],
      [10, 15, 0.74, 1, 19, 26],
      [18, 19, 1, 0.9, 24, 27],
      [23, 22, 0.62, 0.47, 26],
      [26, 17, 0.92, 1, 24, 27],
    ],
  },
  {
    name: 'Rubber step',
    bass: [
      [1, 0, 2, 1],
      [4, 0, 1.4, 0.85],
      [7, 12, 1, 0.69],
      [9, 7, 2.4, 0.92],
      [13, 3, 1, 0.73],
      [15, 5, 1, 0.65],
      [17, 0, 2, 1],
      [20, 0, 1, 0.84],
      [22, -2, 2, 0.69],
      [25, 5, 2.8, 0.91],
      [29, 7, 1.3, 0.68],
      [31, 3, 1, 0.57],
    ],
    upper: [
      [0, 14, 1, 1, 19, 22],
      [6, 26, 0.67, 0.65],
      [10, 19, 2, 0.83, 24],
      [14, 22, 0.75, 0.67, 29],
      [22, 26, 0.56, 0.64],
      [26, 17, 1.75, 1, 24, 27],
      [30, 19, 1.22, 0.57, 26],
    ],
  },
  {
    name: 'Contrary motion',
    bass: [
      [0, 0, 2, 1],
      [3, 3, 1, 0.82],
      [5, 6, 2.3, 0.86],
      [8, 7, 1.6, 0.74],
      [11, 0, 2, 0.94],
      [14, 1, 1.6, 0.7],
      [16, 0, 1.7, 1],
      [19, 6, 1.1, 0.71],
      [22, 5, 1.2, 0.94],
      [24, 3, 2, 0.8],
      [27, -2, 0.7, 0.86],
      [29, 0, 2, 0.68],
    ],
    upper: [
      [0, 31, 1, 0.7],
      [2, 27, 0.65, 0.9],
      [4, 25, 1.5, 0.74],
      [7, 24, 0.67, 1, 31],
      [9, 22, 2, 0.77],
      [13, 19, 0.66, 0.9],
      [17, 18, 2, 0.7],
      [20, 22, 0.76, 0.8, 27],
      [23, 25, 1, 0.65],
      [26, 31, 1.5, 0.95],
      [30, 30, 0.63, 0.74],
    ],
  },
  {
    name: 'Stutter acid',
    bass: [
      [0, 0, 1, 1],
      [2, 0, 0.9, 0.8],
      [4, 12, 1.8, 1],
      [6, 7, 1, 0.72],
      [7, 10, 0.9, 0.71],
      [9, 0, 3, 1],
      [13, 3, 1.4, 0.77],
      [16, 0, 1.3, 1],
      [18, 7, 1.7, 0.9],
      [21, 12, 1, 0.77],
      [22, 10, 0.75, 0.66],
      [24, 3, 3, 0.9],
      [28, 1, 1, 0.83],
      [30, -2, 1.1, 0.78],
    ],
    upper: [
      [1, 24, 0.62, 1],
      [5, 27, 0.57, 0.7],
      [8, 19, 1.3, 1, 22],
      [12, 18, 1.4, 0.62],
      [15, 24, 0.74, 0.75],
      [19, 29, 0.71, 1],
      [23, 30, 1.2, 0.71],
      [25, 22, 0.78, 0.85],
      [29, 19, 1, 0.5, 24],
    ],
  },
  {
    name: 'Tape chords',
    soft: true,
    bass: [
      [0, 0, 14, 0.92],
      [16, -5, 12, 0.76],
      [29, -2, 2.5, 0.53],
    ],
    upper: [
      [0, 12, 9, 1, 19, 26, 28],
      [10, 16, 5, 0.7, 21, 26],
      [16, 14, 10, 0.91, 19, 23, 26],
      [27, 12, 5, 0.65, 16, 23, 26],
    ],
  },
  {
    name: 'Firefly keys',
    soft: true,
    bass: [
      [0, 0, 7, 0.85],
      [9, 5, 4, 0.76],
      [16, 3, 6, 0.81],
      [24, -2, 6, 0.58],
    ],
    upper: [
      [0, 24, 4, 1],
      [3, 31, 4, 0.71],
      [7, 26, 3.5, 0.87],
      [11, 19, 3, 0.69],
      [14, 24, 4, 0.57],
      [18, 22, 4, 1],
      [20, 26, 3, 0.65],
      [24, 31, 4, 0.9],
      [29, 19, 3, 0.72],
    ],
  },
  // Each bass phrase leaves the first kick alone. The reply changes the
  // top note of the chord while the two common tones ring through the delay.
  {
    name: 'Quay steps',
    bass: [
      [2, 0, 3.8, 1],
      [7, 7, 1.2, 0.62],
      [10, 0, 2.7, 0.85],
      [15, -2, 0.92, 0.53],
      [18, 0, 4.3, 1],
      [24, 3, 1.5, 0.65],
      [26, 5, 2.7, 0.82],
      [30, -2, 1.2, 0.55],
    ],
    upper: [
      [3, 15, 1.05, 1, 22, 26],
      [11, 19, 0.72, 0.63, 22, 27],
      [19, 15, 1, 0.96, 22, 26],
      [22, 15, 0.48, 0.39, 22],
      [27, 17, 0.91, 0.88, 22, 24],
    ],
  },
  {
    name: 'Negative space',
    bass: [
      [0, 0, 4.5, 1],
      [6, -5, 2.4, 0.73],
      [14, 7, 1.5, 0.67],
      [17, 0, 5, 0.95],
      [26, 5, 1.7, 0.8],
      [29, -5, 2.2, 0.75],
    ],
    upper: [
      [2, 19, 1.16, 0.85, 22, 29],
      [10, 19, 0.65, 0.6, 22, 27],
      [18, 17, 1.21, 1, 24, 26],
      [30, 15, 0.58, 0.58, 22, 26],
    ],
  },
  // Asymmetric pairs of sixteenths fall between two uneven bass cells.
  {
    name: 'Glass splice',
    bass: [
      [0, 0, 1.2, 1],
      [3, 7, 2, 0.69],
      [8, -2, 1.5, 0.76],
      [10, 0, 3.5, 0.85],
      [17, 0, 2.6, 1],
      [21, 3, 0.83, 0.73],
      [24, 7, 2.6, 0.8],
      [28, -2, 1.8, 0.6],
    ],
    upper: [
      [1, 31, 0.57, 0.72],
      [2, 26, 0.48, 0.42],
      [6, 15, 0.77, 0.82, 22],
      [12, 29, 1.5, 0.86],
      [14, 26, 0.52, 0.41],
      [19, 22, 0.76, 1],
      [22, 19, 1.45, 0.79, 26],
      [27, 27, 0.58, 0.86],
      [28, 26, 0.55, 0.57],
      [31, 19, 0.78, 0.49],
    ],
  },
  {
    name: 'Opal resolution',
    soft: true,
    bass: [
      [0, -5, 8, 0.8],
      [9, -2, 5, 0.67],
      [16, 0, 15, 0.97],
    ],
    upper: [
      [0, 14, 7.5, 0.81, 19, 24, 26],
      [8, 14, 7, 0.73, 17, 22, 29],
      [16, 12, 15, 1, 15, 19, 26],
    ],
  },
  // IDs travel in saved scenes and macro banks. Always append.
  ...rainKeys,
  ...sleeveKeys,
  slateDub,
  ...acidPatterns,
  ...infinityKeys,
]
export const synthDefaults = {
  audioSynth: 0,
  audioSynthPattern: 0,
  audioSynthTune: 0,
  audioSynthKeys: 56,
  audioSynthTone: 1650,
  audioSynthSweep: 62,
  audioSynthPeak: 4,
  audioSynthFM: 8,
  audioSynthGlide: 28,
  audioSynthWow: 4,
  audioSynthLength: 1,
  audioSynthWidth: 58,
  ...acid.defaults,
  audioSynthWave: 0,
}
type Synth = typeof synthDefaults
export type SynthTone = Synth & { audioRoot: number; audioSwing: number; audioMood: number }
export const synthControls = {
  audioSynth: ['Synth level', 0, 100, 1, '%'],
  audioSynthPattern: ['Synth sequence', 0, synthPatterns.length - 1, 1, ''],
  audioSynthTune: ['Synth register', -12, 12, 1, 'st'],
  audioSynthKeys: ['Upper keys', 0, 100, 1, '%'],
  audioSynthTone: ['Filter peak', 200, 8800, 10, 'Hz'],
  audioSynthSweep: ['Filter sweep', 0, 100, 1, '%'],
  audioSynthPeak: ['Filter resonance', 0, 15, 0.1, 'dB'],
  audioSynthFM: ['FM attack', 0, 100, 1, '%'],
  audioSynthGlide: ['Bass glide', 0, 350, 1, 'ms'],
  audioSynthWow: ['Tape wow', 0, 55, 1, 'ct'],
  audioSynthLength: ['Note length', 0.2, 2, 0.05, '×'],
  audioSynthWidth: ['Key spread', 0, 100, 1, '%'],
  ...acid.controls,
  audioSynthWave: ['Bass wave', 0, bassWaves.length - 1, 1, ''],
} as const
export const synthAdvice: Record<keyof Synth, string> = {
  audioSynth: 'Set the synth volume. A positive scene trigger route steps the bass score on each hit. A level route keeps the tempo grid.',
  audioSynthPattern: 'Choose a two-bar pattern. Keep the wave, pitch and filter settings.',
  audioSynthTune: 'Shift the line in semitones. Twelve steps move it by one octave.',
  audioSynthKeys: 'Balance the chords and high notes against the bass line.',
  audioSynthTone: 'Set the brightest point in each note’s filter envelope. This also reaches a held Acid bass note.',
  audioSynthSweep: 'Close the low-pass filter as each note decays. Zero holds the filter open.',
  audioSynthPeak: 'Boost the frequencies near the cutoff for a more liquid sweep.',
  audioSynthFM: 'Strike the oscillator with a short burst of frequency modulation.',
  audioSynthGlide: 'Set the bend time between bass pitches, limited by note length. Acid patterns bend only the linked pairs. Zero steps straight to pitch.',
  audioSynthWow: 'Let the pitches drift together like tape through a slowly turning capstan.',
  audioSynthLength: 'Stretch notes independently of tempo. Acid bass stops before the next step except on slides.',
  audioSynthWidth: 'Spread the upper keys across the stereo field. The bass stays centred.',
  ...acid.advice,
  audioSynthWave: 'Change the bass wave on the next attack. TWIN mixes a saw with a drifting pulse and a second filter. The first stop restores the original bass. X9, BORG, YOLO and M-mm use the built-in Legowelt sample card.',
}
function sound(audioSynthPattern: number, patch: Partial<Synth>): Synth {
  return { ...synthDefaults, audioSynth: 68, audioSynthPattern, ...patch }
}
const soundFor = (score: Sequence, patch: Partial<Synth>) =>
  sound(synthPatterns.indexOf(score), patch)

export const synthPresets = {
  'Orchard dub': sound(0, { audioSynthTone: 1270, audioSynthGlide: 37, audioSynthPeak: 5 }),
  'Rubber step': sound(1, {
    audioSynthTone: 2140,
    audioSynthSweep: 80,
    audioSynthGlide: 87,
    audioSynthPeak: 9.4,
  }),
  'Contrary motion': sound(2, {
    audioSynthFM: 57,
    audioSynthTone: 3260,
    audioSynthGlide: 62,
    audioSynthWidth: 90,
    audioSynthKeys: 75,
  }),
  'Stutter acid': sound(3, {
    audioSynthTone: 3360,
    audioSynthSweep: 91,
    audioSynthPeak: 10.8,
    audioSynthFM: 28,
    audioSynthGlide: 68,
  }),
  'Tape chords': sound(4, {
    audioSynthTone: 1230,
    audioSynthSweep: 18,
    audioSynthKeys: 86,
    audioSynthLength: 1.05,
    audioSynthGlide: 130,
    audioSynthWidth: 84,
    audioSynthWow: 20,
    audioSynthFM: 2,
    audioSynthPeak: 1.7,
  }),
  'Firefly keys': sound(5, {
    audioSynthTone: 2880,
    audioSynthKeys: 89,
    audioSynthLength: 1.12,
    audioSynthWidth: 98,
    audioSynthSweep: 49,
    audioSynthWow: 11,
    audioSynthFM: 29,
  }),
  'Quay steps': sound(6, {
    audioSynthTone: 1280,
    audioSynthKeys: 88,
    audioSynthSweep: 76,
    audioSynthPeak: 6.6,
    audioSynthGlide: 42,
    audioSynthWidth: 43,
    audioSynthWow: 8,
  }),
  'Negative space': sound(7, {
    audioSynthTone: 1070,
    audioSynthKeys: 91,
    audioSynthSweep: 57,
    audioSynthPeak: 5.2,
    audioSynthGlide: 32,
    audioSynthWidth: 39,
    audioSynthLength: 1.15,
    audioSynthWow: 13,
  }),
  'Glass splice': sound(8, {
    audioSynthTone: 2260,
    audioSynthKeys: 83,
    audioSynthSweep: 81,
    audioSynthPeak: 6.8,
    audioSynthGlide: 16,
    audioSynthWidth: 64,
    audioSynthFM: 53,
    audioSynthLength: 1.02,
  }),
  'Opal resolution': sound(9, {
    audioSynthTone: 1420,
    audioSynthKeys: 98,
    audioSynthSweep: 31,
    audioSynthPeak: 2.5,
    audioSynthGlide: 81,
    audioSynthWidth: 68,
    audioSynthFM: 5,
    audioSynthLength: 0.98,
    audioSynthWow: 9,
  }),
  [rainKeys[0].name]: soundFor(rainKeys[0], {
    audioSynthKeys: 91,
    audioSynthTone: 2610,
    audioSynthSweep: 47,
    audioSynthWidth: 69,
    audioSynthPeak: 1.9,
    audioSynthLength: 1.04,
    audioSynthWow: 8,
    audioSynthFM: 37,
    audioSynthGlide: 68,
  }),
  [rainKeys[1].name]: soundFor(rainKeys[1], {
    audioSynthKeys: 95,
    audioSynthTone: 1840,
    audioSynthSweep: 53,
    audioSynthWidth: 54,
    audioSynthPeak: 4.3,
    audioSynthLength: 1.1,
    audioSynthWow: 22,
    audioSynthFM: 18,
    audioSynthGlide: 87,
  }),
  [rainKeys[2].name]: soundFor(rainKeys[2], {
    audioSynthKeys: 100,
    audioSynthTone: 1370,
    audioSynthSweep: 64,
    audioSynthWidth: 72,
    audioSynthPeak: 6.4,
    audioSynthLength: 1.4,
    audioSynthWow: 31,
    audioSynthFM: 39,
    audioSynthGlide: 121,
  }),
  [rainKeys[3].name]: soundFor(rainKeys[3], {
    audioSynthKeys: 100,
    audioSynthTone: 2210,
    audioSynthSweep: 39,
    audioSynthWidth: 92,
    audioSynthPeak: 1.6,
    audioSynthLength: 1.02,
    audioSynthWow: 14,
    audioSynthFM: 24,
    audioSynthGlide: 103,
  }),
  [rainKeys[4].name]: soundFor(rainKeys[4], {
    audioSynthKeys: 96,
    audioSynthTone: 1180,
    audioSynthSweep: 30,
    audioSynthWidth: 85,
    audioSynthPeak: 2.2,
    audioSynthLength: 1.13,
    audioSynthWow: 12,
    audioSynthFM: 4,
    audioSynthGlide: 186,
  }),
  [sleeveKeys[0].name]: soundFor(sleeveKeys[0], {
    audioSynthTone:1780, audioSynthSweep:28, audioSynthKeys:96, audioSynthLength:1.23,
    audioSynthPeak:2.2, audioSynthGlide:127, audioSynthFM:4, audioSynthWidth:79, audioSynthWow:13,
  }),
  [sleeveKeys[1].name]: soundFor(sleeveKeys[1], {
    audioSynthTone:2470, audioSynthSweep:78, audioSynthKeys:82, audioSynthLength:.89,
    audioSynthGlide:42, audioSynthPeak:3.2, audioSynthWidth:74, audioSynthFM:24, audioSynthWow:7,
  }),
  [sleeveKeys[2].name]: soundFor(sleeveKeys[2], {
    audioSynthTone:1290, audioSynthSweep:46, audioSynthKeys:89, audioSynthLength:1.21,
    audioSynthGlide:56, audioSynthPeak:4.3, audioSynthWidth:89, audioSynthFM:18,
  }),
  [sleeveKeys[3].name]: soundFor(sleeveKeys[3], {
    audioSynthTone:1080, audioSynthSweep:72, audioSynthKeys:87, audioSynthLength:1.07,
    audioSynthGlide:68, audioSynthPeak:5.4, audioSynthWidth:83, audioSynthFM:32,
  }),
  [sleeveKeys[4].name]: soundFor(sleeveKeys[4], {
    audioSynthTone:820, audioSynthSweep:86, audioSynthKeys:73, audioSynthLength:1.2,
    audioSynthGlide:98, audioSynthPeak:6.4, audioSynthWidth:64, audioSynthFM:37,
  }),
  [slateDub.name]: soundFor(slateDub, {
    audioSynthTone: 1190,
    audioSynthSweep: 69,
    audioSynthKeys: 74,
    audioSynthPeak: 3.6,
    audioSynthGlide: 65,
    audioSynthFM: 11,
    audioSynthWidth: 71,
    audioSynthWow: 9,
  }),
  [acidPatterns[0].name]: soundFor(acidPatterns[0], {
    audioSynthKeys: 38, audioSynthTone: 2470, audioSynthSweep: 84, audioSynthPeak: 11.7,
    audioSynthGlide: 61, audioSynthFM: 12, audioSynthLength: 1.15,
  }),
  [acidPatterns[1].name]: soundFor(acidPatterns[1], {
    audioSynthKeys: 44, audioSynthTone: 1640, audioSynthSweep: 76, audioSynthPeak: 13.1,
    audioSynthSeed: 76, audioSynthRests: 14, audioSynthSlides: 7, audioSynthAccents: 3,
    audioSynthGlide: 119, audioSynthWow: 17, audioSynthFM: 4, audioSynthLength: 1.6,
  }),
  [acidPatterns[2].name]: soundFor(acidPatterns[2], {
    audioSynthKeys: 19, audioSynthTone: 3830, audioSynthSweep: 95, audioSynthPeak: 14.4,
    audioSynthSeed: 7, audioSynthRests: 6, audioSynthSlides: 2, audioSynthAccents: 6,
    audioSynthGlide: 39, audioSynthFM: 33, audioSynthLength: 0.9,
  }),
  [acidPatterns[3].name]: soundFor(acidPatterns[3], {
    audioSynthKeys: 61, audioSynthTone: 2850, audioSynthSweep: 79, audioSynthPeak: 9.2,
    audioSynthSeed: 204, audioSynthRests: 11, audioSynthSlides: 4, audioSynthAccents: 5,
    audioSynthGlide: 80, audioSynthWow: 8, audioSynthFM: 6, audioSynthLength: 1.35, audioSynthWidth: 85,
  }),
  [infinityKeys[0].name]: soundFor(infinityKeys[0], {
    audioSynthTone:1380, audioSynthSweep:24, audioSynthKeys:89, audioSynthGlide:87, audioSynthPeak:2.1,
    audioSynthFM:5, audioSynthWidth:87, audioSynthWow:8, audioSynthLength:1.11, audioSynthTune:-12,
  }),
  [infinityKeys[1].name]: soundFor(infinityKeys[1], {
    audioSynthTone:1920, audioSynthSweep:59, audioSynthKeys:83, audioSynthGlide:64, audioSynthPeak:2.8,
    audioSynthFM:15, audioSynthWidth:96, audioSynthWow:5, audioSynthLength:1.08, audioSynthTune:-12,
  }),
  [infinityKeys[2].name]: soundFor(infinityKeys[2], {
    audioSynthTone:1630, audioSynthSweep:43, audioSynthKeys:76, audioSynthGlide:91, audioSynthPeak:3,
    audioSynthFM:11, audioSynthWidth:77, audioSynthWow:9, audioSynthLength:1.14, audioSynthTune:-12,
  }),
  [infinityKeys[3].name]: soundFor(infinityKeys[3], {
    audioSynthTone:1150, audioSynthSweep:25, audioSynthKeys:88, audioSynthGlide:127, audioSynthPeak:1.8,
    audioSynthFM:3, audioSynthWidth:95, audioSynthWow:11, audioSynthLength:1.21, audioSynthTune:-12,
  }),
}

// Tiny Acid plays one line. Keep the existing scene scores intact for tours
// and saved arrangements that explicitly include a keyboard part.
export const tinyAcidVoice = { audioSynthKeys: 0, audioSynthWow: 0 } as const

export function synthReader() {
  const variation = acidReader()
  return (s: Synth) => variation(synthPatterns[Math.round(s.audioSynthPattern)] ?? synthPatterns[0], s)
}

export function synthTrigger(s: SoundScene) {
  const lane = s.chainLanes?.audioSynth
  return lane && !isPictureLane(lane) && isTrigger(lane) && ((s.routes?.audioSynth ?? 0) & 16)
    && (s.routeAmounts?.audioSynth?.[16] ?? 1) > 0 && s.sceneDepth !== 0 ? lane : undefined
}

/** A trigger assigned to Synth level clocks the score. Use a separate
 * cursor per deck, so rendering a second deck never consumes a hit. */
export class SceneClock {
  private last: ReturnType<EdgeReader>
  private count = 0
  constructor(private readonly edge?: EdgeReader) {}
  update(s: SoundScene, play: (ordinal: number) => void) {
    const lane = synthTrigger(s)
    const current = lane ? this.edge?.(lane) : undefined
    if (!current) {
      this.last = undefined
      return false
    }
    if (this.last !== current || this.count !== current.count) {
      // Wait one frame if the display snapshot predates this physics tick.
      // Coalesce multiple fast hits and never fire a backlog on resume.
      if (current.age <= 0.16 && !s.audioSynth) return true
      // A count jump from 1 to 5 selects ordinal 4 once. Past 160 ms even a silent
      // edge advances the cursor. A fresh edge can still sound if the level comes
      // up before that deadline.
      this.last = current
      this.count = current.count
      // The counter is one ahead of the zero-based pattern index. Unsigned
      // subtraction maps a wrapped count of 0 back to 4,294,967,295.
      if (current.age <= 0.16) play((current.count - 1) >>> 0)
    }
    return true
  }
}

export function createSequencer(nodes: ReturnType<typeof audioNodes>, sink: AudioNode, edge?: EdgeReader, glass?: NightGlass) {
  const { ctx, gain, filter, pan, set } = nodes
  const master = gain(0),
    keys = gain(0)
  master.connect(sink)
  keys.connect(master)
  let previous = 0
  const events = new SceneClock(edge)
  let triggered = false
  let impact = -1
  const score = synthReader()
  let bass: ReturnType<typeof createAcidBass> | undefined
  function acidBass() {
    bass ??= createAcidBass(nodes, master)
    return bass
  }
  // Each pitch keeps its two oscillator weights and one panner. Keep the
  // whole chord's gate and resonant filter fresh so their tails can ring.
  const pitchPath = noteReserve(ctx, (fm: boolean) => {
    const wave = gain(0.47), base = gain(0.53), place = pan(0)
    wave.connect(place)
    base.connect(place)
    return { wave, base, place, depth: fm ? gain(0) : undefined }
  })
  function note(s: SynthTone, hit: Hit, high: boolean, time: number, tick: number, soft = false, trim = 1) {
    const [, root, steps, accent, ...extra] = hit
    const duration = Math.min(8, steps * tick * s.audioSynthLength)
    const attack = Math.min(soft ? 0.22 : 0.012, duration * (soft ? 0.21 : 0.095))
    const end = time + duration
    const voices = [root, ...extra]
    const level = ((high ? 0.64 : 0.84) * accent * trim) / Math.sqrt(voices.length)
    const amp = gain(0)
    amp.gain.setValueAtTime(0, time)
    amp.gain.linearRampToValueAtTime(level, time + attack)
    amp.gain.exponentialRampToValueAtTime(soft ? level * 0.42 : level * 0.19, time + duration * 0.79)
    amp.gain.exponentialRampToValueAtTime(0.0001, end)

    const top = Math.min(ctx.sampleRate * 0.44, s.audioSynthTone * (high ? 1.26 : 0.85) * accent)
    const shape = filter('lowpass', top)
    shape.Q.value = s.audioSynthPeak
    shape.frequency.setValueAtTime(top, time + attack)
    shape.frequency.exponentialRampToValueAtTime(top * 2 ** (-s.audioSynthSweep * 0.046), end)
    amp.connect(shape).connect(high ? keys : master)

    const wow = wowCurve(s, time, duration)
    for (const [i, step] of voices.entries()) {
      const hz = Math.min(ctx.sampleRate * 0.26, moodPitch(s, s.audioRoot * 2 ** ((step + s.audioSynthTune) / 12)))
      const stereo = high ? (Math.sin(hit[0] * 3.64 + i * 2.49 + 0.72) * s.audioSynthWidth) / 100 : 0
      if (Math.round(s.audioSynthPattern) === 5) glass?.play('harp', amp, time, hz / 261.5, 1.35, stereo, duration)
      const { wave, base, place, depth } = pitchPath(!!s.audioSynthFM, end).path
      place.disconnect()
      place.pan.value = stereo
      place.connect(amp)
      const carrier = ctx.createOscillator(),
        body = ctx.createOscillator()
      if (high) carrier.type = soft ? 'triangle' : 'sawtooth'
      else setBassWave(carrier, s.audioSynthWave, soft)
      const glide = Math.min(duration * 0.62, s.audioSynthGlide * 0.001)
      const second = !high && bassWaveIndex(s.audioSynthWave) === twinWave
        ? twinBass(carrier, wave, time, duration, s.audioSynthTone, s.audioSynthSweep, s.audioSynthPeak) : undefined
      for (const o of second ? [carrier, body, second] : [carrier, body]) {
        const from = !high && previous && glide ? previous : hz
        o.frequency.setValueAtTime(from, time)
        if (from !== hz) o.frequency.exponentialRampToValueAtTime(hz, time + glide)
        o.detune.setValueCurveAtTime(wow, time, duration)
        if (o === body) o.connect(base)
        else if (!second) o.connect(wave)
        o.start(time)
        o.stop(end)
      }
      if (!high) previous = hz
      attackFM(nodes, carrier, s, hz, time, duration, high, depth)
    }
  }
  function pulse(s: SynthTone, step: number, time: number, tick: number) {
    if (triggered || !s.audioSynth) return
    const pattern = score(s)
    // In solo playback even a classic pattern goes straight to the
    // monophonic gate. Never schedule its chord or sampled layers.
    if (pattern.acid || !s.audioSynthKeys) acidBass().pulse(s, pattern, step, time, tick)
    else for (const hit of pattern.bass) if (hit[0] === step % 32) note(s, hit, false, time, tick, pattern.soft)
    if (!s.audioSynthKeys) return
    // A sustained, highly resonant chord can coincide with a full
    // bass accent. Compensate excess boost on the generated keys only.
    const trim = pattern.acid ? 10 ** (-Math.max(0, s.audioSynthPeak - 9) / 20) : 1
    for (const hit of pattern.upper) if (hit[0] === step % 32) note(s, hit, true, time, tick, pattern.soft, trim)
  }
  function update(s: SoundScene) {
    set(master.gain, s.audioSynth * 0.0076)
    set(keys.gain, s.audioSynthKeys / 100)
    if (!s.audioSynth) previous = 0
    bass?.update(s)
    triggered = events.update(s, (ordinal) => {
      const pattern = score(s)
      const hit = pattern.bass[ordinal % pattern.bass.length]
      if (!hit) return
      impact = hit[0]
      const when = ctx.currentTime + 0.005
      if (pattern.acid || !s.audioSynthKeys) acidBass().strike(s, pattern, hit, when, 15 / s.audioTempo)
      else note(s, hit, false, when, 15 / s.audioTempo)
    })
    if (!triggered) impact = -1
  }
  function read() {
    return impact < 0 ? undefined : { time: ctx.currentTime, note: impact }
  }
  return { update, pulse, read }
}
