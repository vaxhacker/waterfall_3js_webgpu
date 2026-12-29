import { manualSensitivity } from '@waterfallsim/studio/scene/music-follow'
import type { ChainPreset } from '@waterfallsim/studio/scene/sidechain-presets'

// The same detectors can be applied to the current picture or loaded with
// their own art direction. No source, device id or permission lives in a recipe.
export const signalCheck: ChainPreset = {
  name: 'Signal check',
  description:
    'For very quiet sources. Even a whisper should move the spray. If the meter stays full, turn Input trim down.',
  patch: {
    chainLow: 22,
    chainHigh: 16500,
    chainGain: 38,
    chainGate: -46,
    chainPeak: 14,
    chainTransient: 0,
    ...manualSensitivity,
    chainCurve: 0.39,
    chainDepth: 76,
    chainAdsr: 0,
    chainThreshold: -32,
    chainHysteresis: 6,
    chainAttack: 8,
    chainHold: 42,
    chainRelease: 240,
    chainDecay: 120,
    chainSustain: 74,
  },
  suggestions: { flow: 0.68, spray: 0.9, tintWaterHue: 0.43, bloom: 0.3 },
}

export const quietVoice: ChainPreset = {
  name: 'Soft speech',
  description:
    'Hums and speech pull a bank of mist apart. A little hold keeps the light steady between words.',
  patch: {
    chainLow: 158,
    chainHigh: 3600,
    chainGain: 28,
    chainGate: -39,
    chainPeak: 12,
    chainTransient: 12,
    ...manualSensitivity,
    chainCurve: 0.56,
    chainDepth: 58,
    chainAdsr: 23,
    chainThreshold: -27,
    chainHysteresis: 8,
    chainAttack: 30,
    chainHold: 120,
    chainRelease: 430,
    chainDecay: 178,
    chainSustain: 62,
  },
  suggestions: { mist: -0.55, shafts: 0.53, vibrance: 0.48, spray: 0.62 },
}
export const subTest: ChainPreset = {
  name: 'Sub pressure',
  description:
    'Listen below 114 Hz. Low notes widen the current, lift the whitewater and push rings out across the pool.',
  patch: {
    chainLow: 27,
    chainHigh: 114,
    chainGain: 0,
    chainGate: -66,
    chainPeak: 9,
    chainTransient: 60,
    chainAdapt: 100,
    chainWindow: 36,
    chainMemory: 1.9,
    chainCurve: 0.96,
    chainDepth: 71,
    chainAdsr: 12,
    chainThreshold: -5,
    chainHysteresis: 7,
    chainAttack: 14,
    chainHold: 29,
    chainRelease: 181,
    chainDecay: 260,
    chainSustain: 83,
  },
  suggestions: { flow: 0.82, ripple: 0.68, foam: 0.57, mistRise: 0.34 },
}
export const topTest: ChainPreset = {
  name: 'Needle drops',
  description:
    'Finger snaps, clicks and cymbals kick up fine flecks of light. Steady treble fades into the background.',
  patch: {
    chainLow: 3550,
    chainHigh: 15400,
    chainGain: 0,
    chainGate: -71,
    chainPeak: 19,
    chainTransient: 94,
    chainAdapt: 100,
    chainWindow: 12,
    chainMemory: 1.1,
    chainCurve: 0.98,
    chainDepth: 64,
    chainAdsr: 14,
    chainThreshold: -5,
    chainHysteresis: 11,
    chainAttack: 4,
    chainHold: 21,
    chainRelease: 94,
    chainDecay: 95,
    chainSustain: 18,
  },
  suggestions: { spray: 0.78, glitterGain: 0.64, glitterSize: 0.43, rippleGlint: 0.48 },
}
export const slowly: ChainPreset = {
  name: 'Slow colour',
  description:
    'Long chords wash colour up the falls. Slow attack, soft curve and a three-second release let the light hang in the air.',
  patch: {
    chainLow: 78,
    chainHigh: 7200,
    chainGain: 11,
    chainGate: -51,
    chainPeak: 3,
    chainTransient: 0,
    ...manualSensitivity,
    chainCurve: 0.63,
    chainDepth: 67,
    chainAdsr: 0,
    chainThreshold: -32,
    chainHysteresis: 9,
    chainAttack: 650,
    chainHold: 320,
    chainRelease: 2980,
    chainDecay: 780,
    chainSustain: 87,
  },
  suggestions: { tintWaterHue: 0.63, bloom: 0.32, mist: 0.46, reflection: -0.22 },
}
export const mastered: ChainPreset = {
  name: 'Loud playback',
  description:
    'For music or a loud video tab. Ignore sustained energy and let the drum accents cut through the mix.',
  patch: {
    chainLow: 45,
    chainHigh: 11000,
    chainGain: 0,
    chainGate: -58,
    chainPeak: 4,
    chainTransient: 81,
    chainAdapt: 100,
    chainWindow: 24,
    chainMemory: 1.4,
    chainCurve: 1.08,
    chainDepth: 83,
    chainAdsr: 9,
    chainThreshold: -5,
    chainHysteresis: 6,
    chainAttack: 10,
    chainHold: 18,
    chainRelease: 140,
    chainDecay: 127,
    chainSustain: 36,
  },
  suggestions: { spray: 0.8, glowInk: 0.52, vibrance: 0.45, mistTwist: 0.22 },
}

export const visualizers = [signalCheck, quietVoice, subTest, topTest, slowly, mastered] as const
