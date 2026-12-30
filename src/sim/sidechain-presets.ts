import { assignable } from '@waterfallsim/studio/scene/destinations'
import { manualSensitivity } from '@waterfallsim/studio/scene/music-follow'
import { visualizers } from '@waterfallsim/studio/scene/visualizer'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { ChainDesign } from '@waterfallsim/studio/scene/sidechain'

export type ChainPreset = {
  name: string
  description: string
  patch: ChainDesign
  suggestions: Partial<Record<Parameter, number>>
  lanes?: Settings['chainLanes']
}

export const voicePreset: ChainPreset = {
  name: 'Voice',
  description: 'Follow spoken phrases. A gentle rise softens consonants and a hold bridges syllables.',
  patch: {
    chainLow: 135,
    chainHigh: 3500,
    chainGain: 15,
    chainGate: -39,
    chainPeak: 18,
    chainTransient: 8,
    ...manualSensitivity,
    chainCurve: 0.69,
    chainAdsr: 46,
    chainThreshold: -24,
    chainHysteresis: 8,
    chainAttack: 47,
    chainHold: 105,
    chainRelease: 285,
    chainDepth: 28,
    chainDecay: 210,
    chainSustain: 66,
  },
  suggestions: { flow: 0.74, spray: 0.86 },
}

// A preset changes only the detector. The suggested connections take a
// separate action, so auditioning another response keeps the same destinations.
export const chainPresets: readonly ChainPreset[] = [
  ...visualizers,
  {
    name: 'Kick',
    description: 'Catch the thump of the bass drum while steady bass notes recede.',
    patch: {
      chainLow: 28,
      chainHigh: 155,
      chainGain: 0,
      chainGate: -68,
      chainPeak: 9,
      chainTransient: 93,
      chainAdapt: 100,
      chainWindow: 24,
      chainMemory: 1.5,
      chainCurve: 1.04,
      chainAdsr: 20,
      chainThreshold: -5,
      chainHysteresis: 5,
      chainAttack: 9,
      chainHold: 28,
      chainRelease: 132,
      chainDepth: 74,
      chainDecay: 122,
      chainSustain: 14,
    },
    suggestions: { flow: 0.78, mist: -0.24 },
  },
  {
    name: 'Snare',
    description: 'Listen for the sharp crack above the kick. A short hold keeps each hit visible.',
    patch: {
      chainLow: 740,
      chainHigh: 4400,
      chainGain: 14,
      chainGate: -32,
      chainPeak: 58,
      chainTransient: 93,
      ...manualSensitivity,
      chainCurve: 1.16,
      chainAdsr: 84,
      chainThreshold: -18,
      chainHysteresis: 4,
      chainAttack: 4,
      chainHold: 42,
      chainRelease: 125,
      chainDepth: 40,
      chainDecay: 95,
      chainSustain: 7,
    },
    suggestions: { spray: 0.86, foam: 0.48 },
  },
  {
    name: 'Hi-hats',
    description: 'Isolate bright ticks and release quickly enough to separate fast patterns.',
    patch: {
      chainLow: 5200,
      chainHigh: 18000,
      chainGain: 19,
      chainGate: -43,
      chainPeak: 62,
      chainTransient: 76,
      ...manualSensitivity,
      chainCurve: 0.88,
      chainAdsr: 34,
      chainThreshold: -22,
      chainHysteresis: 3,
      chainAttack: 3,
      chainHold: 9,
      chainRelease: 68,
      chainDepth: 23,
      chainDecay: 62,
      chainSustain: 10,
    },
    suggestions: { bloom: 0.54, rippleGlint: 0.8 },
  },
  {
    name: 'Bass duck',
    description: 'Negative depth makes positive routes dip with each bass hit and ease back up.',
    patch: {
      chainLow: 24,
      chainHigh: 122,
      chainGain: 12,
      chainGate: -37,
      chainPeak: 15,
      chainTransient: 54,
      ...manualSensitivity,
      chainCurve: 0.72,
      chainAdsr: 72,
      chainThreshold: -16,
      chainHysteresis: 6,
      chainAttack: 12,
      chainHold: 52,
      chainRelease: 265,
      chainDepth: -38,
      chainDecay: 180,
      chainSustain: 35,
    },
    suggestions: { flow: 0.66, foam: 0.36 },
  },
  voicePreset,
  {
    name: 'Hand clap',
    description: 'Turn a clap or finger snap into one pulse with a fast attack and no sustain.',
    patch: {
      chainLow: 930,
      chainHigh: 8400,
      chainGain: 11,
      chainGate: -26,
      chainPeak: 88,
      chainTransient: 100,
      ...manualSensitivity,
      chainCurve: 1.24,
      chainAdsr: 100,
      chainThreshold: -16,
      chainHysteresis: 3,
      chainAttack: 2,
      chainHold: 155,
      chainRelease: 305,
      chainDepth: 42,
      chainDecay: 255,
      chainSustain: 0,
    },
    suggestions: { ripple: 0.94, spray: 0.61 },
  },
  {
    name: 'Whisper',
    description: 'Lift quiet breaths close to the mic. Raise the noise floor if the room moves the meter.',
    patch: {
      chainLow: 680,
      chainHigh: 10500,
      chainGain: 30,
      chainGate: -45,
      chainPeak: 12,
      chainTransient: 32,
      ...manualSensitivity,
      chainCurve: 0.58,
      chainAdsr: 12,
      chainThreshold: -36,
      chainHysteresis: 9,
      chainAttack: 110,
      chainHold: 75,
      chainRelease: 485,
      chainDepth: 24,
      chainDecay: 320,
      chainSustain: 58,
    },
    suggestions: { mist: 0.74, shafts: 0.46 },
  },
  {
    name: 'Talk-over',
    description:
      'Share a playing tab and add the audio routes to lower drone and field levels during speech.',
    patch: {
      chainLow: 170,
      chainHigh: 2900,
      chainGain: 20,
      chainGate: -31,
      chainPeak: 25,
      chainTransient: 0,
      ...manualSensitivity,
      chainCurve: 0.45,
      chainAdsr: 60,
      chainThreshold: -22,
      chainHysteresis: 8,
      chainAttack: 18,
      chainHold: 275,
      chainRelease: 580,
      chainDepth: 48,
      chainDecay: 190,
      chainSustain: 78,
    },
    suggestions: { audioPad: -0.8, audioField: -0.5 },
  },
  {
    name: 'Plucked strings',
    description: 'Emphasize the pick striking a string and let a little of the ringing note through.',
    patch: {
      chainLow: 310,
      chainHigh: 6200,
      chainGain: 12,
      chainGate: -47,
      chainPeak: 42,
      chainTransient: 67,
      ...manualSensitivity,
      chainCurve: 0.79,
      chainAdsr: 56,
      chainThreshold: -23,
      chainHysteresis: 6,
      chainAttack: 16,
      chainHold: 34,
      chainRelease: 410,
      chainDepth: 27,
      chainDecay: 265,
      chainSustain: 19,
    },
    suggestions: { rippleSize: 0.72, rippleEcho: 0.48 },
  },
  {
    name: 'Deep drone',
    description: 'Track sustained low notes with a long swell. Brief percussion barely moves the water.',
    patch: {
      chainLow: 35,
      chainHigh: 345,
      chainGain: 16,
      chainGate: -56,
      chainPeak: 0,
      chainTransient: 0,
      ...manualSensitivity,
      chainCurve: 0.63,
      chainAdsr: 0,
      chainThreshold: -32,
      chainHysteresis: 10,
      chainAttack: 640,
      chainHold: 95,
      chainRelease: 1780,
      chainDepth: 38,
      chainDecay: 900,
      chainSustain: 72,
    },
    suggestions: { swell: 0.72, reflection: -0.35 },
  },
  {
    name: 'Tide',
    description: 'Listen for long changes in waves or rain. Let each swell fade over several seconds.',
    patch: {
      chainLow: 80,
      chainHigh: 7200,
      chainGain: 17,
      chainGate: -60,
      chainPeak: 3,
      chainTransient: 26,
      ...manualSensitivity,
      chainCurve: 0.74,
      chainAdsr: 0,
      chainThreshold: -26,
      chainHysteresis: 12,
      chainAttack: 1150,
      chainHold: 180,
      chainRelease: 2850,
      chainDepth: 32,
      chainDecay: 1310,
      chainSustain: 64,
    },
    suggestions: { foam: 0.62, mist: 0.4 },
  },
  {
    name: 'Full mix',
    description:
      'Follow the overall rhythm of a full track. A broad band and gentle fall smooth out busy passages.',
    patch: {
      chainLow: 48,
      chainHigh: 13000,
      chainGain: 0,
      chainGate: -62,
      chainPeak: 8,
      chainTransient: 48,
      chainAdapt: 100,
      chainWindow: 36,
      chainMemory: 2.4,
      chainCurve: 1.16,
      chainAdsr: 0,
      chainThreshold: -16,
      chainHysteresis: 6,
      chainAttack: 68,
      chainHold: 40,
      chainRelease: 265,
      chainDepth: 57,
      chainDecay: 275,
      chainSustain: 52,
    },
    suggestions: { flow: 0.68, shafts: 0.46 },
  },
]

type Routing = Pick<Settings, 'routes' | 'routeAmounts'> & Partial<Pick<Settings, 'chainLanes'>>
export type Suggestions = Pick<ChainPreset, 'suggestions' | 'lanes'>
export const waterfallMotion: Suggestions = { suggestions: { mist: 0.55, spray: 0.72 } }
export const waterfallSound: Suggestions = { suggestions: { audioTapeBLevel: 0.84, audioDamping: -0.32 } }
export const splitFalls: Suggestions = {
  suggestions: { crestGlint: 0.87, ripple: 0.82, shafts: 0.68 },
  lanes: { crestGlint: 1, ripple: 2, shafts: 3 },
}
type SceneSuggestion = Suggestions & { title: string; description?: string }
export const naturalFalls: SceneSuggestion = {
  title: 'Natural falls',
  description: 'Flow deepens the roar, wind raises the spray hiss and objects landing in water make a plunk. Turn on sound to listen.',
  suggestions: { audioRoar: 0.85, audioSpray: 0.6, audioDrops: 0.65 },
  lanes: { audioRoar: 4, audioSpray: 8, audioDrops: 12 },
}
export const sceneSuggestions: readonly SceneSuggestion[] = [
  naturalFalls,
  {
    title: 'Water keys',
    suggestions: { audioSynth: 0.58, audioSynthTone: 0.47, audioTapeBLevel: 0.59 },
    lanes: { audioSynth: 12, audioSynthTone: 4, audioTapeBLevel: 6 },
  },
  {
    title: 'Storm echoes',
    suggestions: { audioGrains: 0.44, audioToneGrainsHigh: -0.41, audioMixGrainsTapeA: 0.76 },
    lanes: { audioGrains: 7, audioToneGrainsHigh: 8, audioMixGrainsTapeA: 16 },
  },
  {
    title: 'Fire choir',
    suggestions: { audioChoir: 0.52, audioVowel: 0.62, audioBells: 0.33 },
    lanes: { audioChoir: 10, audioVowel: 10, audioBells: 17 },
  },
]

export function suggestedRoutes(s: Routing, { suggestions }: Suggestions) {
  return (Object.entries(suggestions) as [Parameter, number][])
    .filter(([key]) => assignable(key) && !((s.routes[key] ?? 0) & 16))
    .map(([key, amount]) => ({ key, amount }))
}

export function addChainRoutes(s: Routing, preset: Suggestions): Required<Routing> {
  const routes = { ...s.routes }
  const routeAmounts = { ...s.routeAmounts }
  const chainLanes = { ...s.chainLanes }
  for (const { key, amount } of suggestedRoutes(s, preset)) {
    routes[key] = (routes[key] ?? 0) | 16
    routeAmounts[key] = { ...routeAmounts[key], 16: amount }
    const lane = preset.lanes?.[key]
    if (lane) chainLanes[key] = lane
    else delete chainLanes[key]
  }
  return { routes, routeAmounts, chainLanes }
}
