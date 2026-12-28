import type { AudioDesign } from './audio-design'
import { grainDials } from './grain-score'
import { addChainRoutes, type Suggestions } from './sidechain-presets'

/** This editor also owns the original recording controls. The live studies
 * include shared mix settings, which keep their original editors. */
export const grainKeys = [
  'audioGrains', 'audioGrainSize', 'audioDensity', 'audioPitch',
  'audioPlayhead', 'audioSpread', 'audioReverse', 'audioResonance',
  ...Object.keys(grainDials.controls) as (keyof typeof grainDials.controls)[],
] as const satisfies readonly (keyof AudioDesign)[]

// Partial mixes leave other instruments, channel strips, master volume,
// transport and permissions alone. Links are a separate, additive gesture.
function study(
  name: string, description: string, changes: Partial<AudioDesign>,
  links: Suggestions & { title: string; description: string },
) {
  const patch = { ...grainDials.defaults, audioGrainLive: 100, audioField: 0, ...changes }
  const routes = addChainRoutes({ routes: {}, routeAmounts: {} }, links)
  return { name, description, patch, links, routes }
}

export const grainStudies = [
  study(
    'Silt choir',
    'Bring the lower octave out of a slow tide. Long, overlapping windows swell under a five-step call.',
    {
      audioResponse: 38, audioRoar: 31, audioSpray: 14, audioDrops: 6, audioSwell: 62, audioCycle: 12.5,
      audioGrains: 74, audioGrainHistory: 3800, audioGrainSize: 482, audioGrainRise: 44, audioGrainHold: 16,
      audioPitch: -12, audioDensity: 18, audioPlayhead: 34, audioSpread: 82, audioReverse: 44, audioResonance: 66, audioGrainQ: 26,
      audioGrainBurst: 28, audioGrainStride: 5, audioGrainRoll: 2,
      audioRoot: 98, audioTempo: 72, audioRoom: 3, audioTapeBLevel: 1.4,
      audioEarly: 14, audioWidth: 128, audioDamping: 4250, audioToneGrainsHigh: -2.5,
    },
    {
      title: 'Breathe mist',
      description: 'Open the mist on bursts and lift the shafts with pitch. Let crest flow scan the sample.',
      suggestions: { mist: 0.12, shafts: 0.17, audioPlayhead: 0.43 },
      lanes: { mist: 22, shafts: 23, audioPlayhead: 4 },
    },
  ),
  study(
    'Switchback',
    'Run all the slices backwards. Three quick pickups cut across a fifteen-step line that slips against the bar.',
    {
      audioResponse: 30, audioRoar: 16, audioSpray: 47, audioDrops: 67, audioSwell: 46, audioCycle: 2.1,
      audioGrains: 78, audioGrainHistory: 750, audioGrainSize: 97, audioGrainRise: 80,
      audioPitch: 7, audioDensity: 19, audioPlayhead: 76, audioSpread: 63, audioReverse: 100, audioResonance: 57, audioGrainQ: 29,
      audioGrainBurst: 100, audioGrainFigure: 1, audioGrainStride: 1, audioGrainRoll: 3,
      audioRoot: 82, audioTempo: 137, audioRoom: 1, audioTapeBLevel: -6.1,
      audioEarly: 20, audioWidth: 110, audioDamping: 5900, audioToneGrainsHigh: -1.5,
    },
    {
      title: 'Skip spray',
      description: 'Toss spray on each attack and brighten it on higher notes. Pull the playhead back on impacts.',
      suggestions: { spray: 0.22, sprayLight: 0.26, audioPlayhead: -0.57 },
      lanes: { spray: 22, sprayLight: 23, audioPlayhead: 12 },
    },
  ),
  study(
    'Flood bells',
    'Play a two-bar melody on narrow bands of water. The hall answers the gaps between the notes.',
    {
      audioResponse: 20, audioRoar: 42, audioSpray: 16, audioDrops: 22, audioSwell: 27, audioCycle: 6.7,
      audioGrains: 88, audioGrainHistory: 2300, audioGrainSize: 329, audioGrainRise: 10, audioGrainHold: 8,
      audioPitch: 0, audioDensity: 14, audioPlayhead: 51, audioSpread: 27, audioReverse: 0, audioResonance: 100, audioGrainQ: 61,
      audioGrainBurst: 100, audioGrainFigure: 2,
      audioRoot: 147, audioTempo: 96, audioRoom: 2, audioTapeBLevel: -3.4,
      audioEarly: 32, audioDelayBeats: 1, audioWidth: 115, audioDamping: 5150, audioToneGrainsHigh: -2,
    },
    {
      title: 'Light the lip',
      description: 'Catch the note envelope on the crest and its pitch in the pool. Airborne spray widens grain scatter.',
      suggestions: { crestGlint: 0.28, rippleGlint: 0.22, audioSpread: 0.46 },
      lanes: { crestGlint: 22, rippleGlint: 23, audioSpread: 6 },
    },
  ),
  study(
    'Frost tape',
    'Hold a short stretch of water. A reversed line swells through the grain cloud. Slide Sample position to scrub.',
    {
      audioResponse: 23, audioRoar: 23, audioSpray: 27, audioDrops: 77, audioSwell: 35, audioCycle: 8.2,
      audioGrains: 81, audioGrainFreeze: 1, audioGrainHistory: 1420, audioGrainSize: 356, audioGrainRise: 65,
      audioGrainHold: 34, audioPitch: -5, audioDensity: 10, audioPlayhead: 19, audioSpread: 12, audioReverse: 91,
      audioResonance: 76, audioGrainQ: 38, audioGrainBurst: 69, audioGrainFigure: 3, audioGrainStride: 3, audioGrainRoll: 2,
      audioRoot: 110, audioTempo: 82, audioRoom: 4, audioTapeBLevel: 0.1,
      audioEarly: 16, audioWidth: 136, audioDamping: 3300, audioToneGrainsHigh: -4,
    },
    {
      title: 'Rings on ice',
      description: 'Draw ripples on bursts and lift bloom on higher pitches. Scan the frozen history with impact energy.',
      suggestions: { ripple: 0.24, bloom: 0.13, audioPlayhead: 0.58 },
      lanes: { ripple: 22, bloom: 23, audioPlayhead: 5 },
    },
  ),
] as const
