import type { Stroke } from '@waterfallsim/studio/scene/macro-gestures'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// Small groups of controls for one sounding part. Resolve the gate against
// the current scene when the rack first opens. A hand edit can have muted
// an instrument, or put its level in the hands of the sidechain.
type Gate = (s: Settings) => boolean | number
type Part = readonly [active: Gate, ...strokes: Stroke[]]
const water: Gate = s => s.audioRoar || s.audioSpray || s.audioField
const reverb: Gate = s => s.audioTapeBLevel > -60 && s.audioReturnReverbBypass < 0.5
const grains: Gate = s => s.audioGrains
const synth: Gate = s => s.audioSynth || ((s.routes.audioSynth ?? 0) & 16)

export const players = {
  // Surge and ebb move in opposite directions. A fader that clears the
  // pool should slow its swell. Width and damping keep the same room IR.
  surge: [water, ['audioSwell', 28, 1.15], ['audioCycle', -3.5, 0.96]],
  ebb: [water, ['audioSwell', -25, 0.94], ['audioCycle', 5.4, 1.22]],
  bubbles: [s => s.audioDrops && reverb(s), ['audioDrops', 18, 0.82], ['audioDiffusion', 48, 1.2]],
  hall: [reverb, ['audioWidth', 41, 0.91], ['audioDamping', 3200, 1.23]],
  distance: [reverb, ['audioWidth', 38, 0.94], ['audioDamping', -2900, 1.19]],
  // Keep both feedback paths at their authored settings. Only spread
  // existing trails and colour the return when a scene already uses them.
  trails: [s => s.audioOrbit && reverb(s), ['audioOrbit', 17, 1.18], ['audioWidth', 34, 0.94]],

  fire: [s => s.audioFlame || s.audioTimber || s.audioEmbers,
    ['audioFireRate', 0.65, 0.93], ['audioFireWidth', 29, 1.29]],
  hammer: [s => s.oreForge && s.tideWheel && s.tideDrive && s.audioHammer,
    ['audioHammer', 31], ['audioBellWidth', 19]],
  flock: [s => s.birds && s.audioMacaw && s.audioBirdsong,
    ['audioMacawChance', 23, 0.94], ['audioSongPace', 0.43, 0.94]],
  calls: [s => s.birds && s.audioMacaw && s.audioCalls,
    ['audioMacawChance', 23, 0.94], ['audioCallGap', -3.1, 1.2]],
  macaw: [s => s.birds && s.audioMacaw, ['audioMacawChance', 23, 0.94]],
  canopy: [s => s.audioBirdsong, ['audioSongPitch', 3.2, .96], ['audioNatureDistance', -23, 1.15]],
  balance: [s => s.audioRoar >= 12 && s.audioSpray >= 12, ['audioRoar', -14, 1.05], ['audioSpray', 12, .95]],
  birds: [s => s.audioBirdsong, ['audioSongPace', 0.43, 0.94], ['audioSongWidth', 28, 1.3]],
  answers: [s => s.audioBirdsong, ['audioSongGap', -3.9, 1.16], ['audioSongReply', 31, 0.91]],
  crickets: [s => s.audioCrickets,
    ['audioCricketRate', 1.3, 0.96], ['audioCricketSpan', -13, 1.19], ['audioCricketWidth', 24, 1.28]],

  // A slow attack on reversed slices blooms into the next beat. A hard
  // attack on a tuned grain makes a separate pitched strike. Density is
  // for free grains only. A fully metered cloud has its own event clock.
  scatter: [grains, ['audioGrainSize', -135, 0.91], ['audioSpread', 34, 1.31]],
  weave: [grains, ['audioGrainSize', -155, 0.91], ['audioSpread', 30, 1.15]],
  transpose: [grains, ['audioPitch', 7, 1.1], ['audioReverse', 39, 0.96]],
  focus: [grains, ['audioResonance', 22, 0.89], ['audioGrainQ', 20, 1.21]],
  reverse: [grains, ['audioGrainRise', 31, 0.9], ['audioPlayhead', -29, 1.21], ['audioReverse', 52, 1.09]],
  pluck: [grains, ['audioGrainRise', -32, 0.91], ['audioResonance', 37, 1.12], ['audioGrainQ', 13, 1.28]],
  shower: [s => s.audioGrains && s.audioGrainBurst < 100,
    ['audioDensity', 9, 0.94], ['audioGrainRise', -29, 1.15], ['audioPlayhead', 21, 1.29]],
  choir: [s => s.audioChoir, ['audioVowel', 34, 0.97], ['audioDrift', -11, 1.32]],
  drone: [s => s.audioPad, ['audioDetune', 8, 1.09], ['audioDrift', -14, 1.32]],
  chant: [s => s.audioChant, ['audioChantWidth', 26, 1.2], ['audioChantVibrato', 9, 1.34]],
  vowels: [s => s.audioChant, ['audioChantMouth', 36, 0.9], ['audioChantMotion', 28, 1.23],
    ['audioChantBreath', -18, 1.31]],

  // Only phrase timing and timbre change. Leave the score, instrument
  // selection, tempo, tuning of the ensemble and its output trims alone.
  bells: [s => s.audioBells, ['audioBellWidth', 37, 0.96], ['audioSwing', 16, 1.38]],
  accent: [s => s.audioEuclid, ['audioAccent', 32, 0.94], ['audioSwing', 13, 1.38]],
  rings: [s => s.audioEuclid,
    ['audioPanMotion', 35, 0.92], ['audioHumanize', 19, 1.33], ['audioRhythmDecay', 0.43, 1.14]],
  decay: [s => s.audioEuclid, ['audioRhythmDecay', 0.39, 1.1], ['audioSwing', 12]],
  strikes: [s => s.audioEuclid, ['audioAccent', 28, 0.91], ['audioHumanize', 19, 1.13]],
  fills: [s => s.audioBeat, ['audioBreaks', 29, 1.14], ['audioSwing', 14, 1.38]],
  snare: [s => s.audioBeat, ['audioBreakGhost', 32, 0.97], ['audioBreakDecay', 0.37, 1.13]],
  breaks: [s => s.audioBeat, ['audioBreaks', 32, 1.18], ['audioBreakGhost', 28, 0.94], ['audioBreakDecay', 0.31, 1.31]],
  sweep: [synth, ['audioSynthSweep', -31, 0.94], ['audioSynthLength', 0.38, 1.26]],
  attack: [synth, ['audioSynthFM', 31, 1.24], ['audioSynthPeak', 1.6, 0.93]],
  keys: [synth, ['audioSynthWidth', 32, 0.94], ['audioSynthWow', 8.5, 1.32], ['audioSynthFM', 23, 1.09]],
  tape: [s => s.audioMixSynthTapeA > -60 && s.audioSynth,
    ['audioTapeAWow', 22, 1.16], ['audioTapeAWarble', 16, 1.38], ['audioMixSynthTapeA', 6, 0.9]],

  pans: [s => s.audioSteel, ['audioSteelMallet', 30, 0.94], ['audioSteelRing', 0.52, 1.18]],
  // Tone and throb of the sine bass. Its pitch and pattern stay put.
  sines: [s => s.audioPanFord, ['audioPanFordHarmonics', 32, 0.94], ['audioPanFordLength', 42, 1.18]],
  throb: [s => s.audioPanFord, ['audioPanFordPulse', 24, 0.96], ['audioPanFordRate', 1.9, 1.18]],
  drifters: [s => s.audioWf2080, ['audioWf2080Drift', 76, 0.96], ['audioWf2080Bloom', 62, 1.18]],
  // Filters and ensemble of the string machine, not its chords.
  chords: [s => s.audioWf2080, ['audioWf2080Bright', 24, 0.94], ['audioWf2080Sweep', 44, 1.18]],
  // The three slow phrases keep their notes and their timing.
  phrases: [s => s.audioBrin, ['audioBrinLight', 27, 0.94], ['audioBrinDrift', 34, 1.18]],
} as const satisfies Record<string, Part>

export type Player = keyof typeof players
