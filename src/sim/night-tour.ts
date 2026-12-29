import { sceneIR } from '@waterfallsim/studio/scene/field-mic-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Cue } from '@waterfallsim/studio/scene/tours'

// The station broadcasts ten bars per stop at 100 BPM. The incoming deck
// starts on bar ten. Every exit, including the return to the dam, is one bar.
type Take = 'spillway' | 'cistern' | 'breakwater'
const tape = { spillway: 7, cistern: 8, breakwater: 9 }
function stop(scene: string, take: Take, model: number, rail: number, across: number, mix: Partial<Settings>): Cue & { patch: Partial<Settings> } {
  return {
    scene, mode: 'Soft morph', hold: 21.6, out: 1.2, in: 1.2, feather: 92, warp: 10, swirl: 0,
    patch: {
      intro: 0, tempo: 100, audioTempo: 100,
      audioField: 52, audioFieldTake: tape[take], audioFieldIn: 0, audioFieldOut: 100,
      audioFieldAttack: 0, audioFieldRelease: 0, audioFieldRigEnable: 1,
      audioFieldRigMix: 72, audioFieldRigSpace: sceneIR, audioFieldRigWet: 31,
      audioFieldMic1Model: model, audioFieldMic1Rail: rail, audioFieldMic1Across: across,
      audioRoot: 98, audioRoar: 17, audioSpray: 11, audioDrops: 6,
      audioGrainLive: 0, audioGrainSize: 226, audioDensity: 11, audioSpread: 32,
      audioGrains: 0, audioBells: 0, audioBeat: 0, audioPad: 0, audioChoir: 0,
      audioEuclid: 0, audioSynth: 0, audioHammer: 0, audioMixGrainsTapeA: mix.audioGrains ? -11 : -60, audioSwing: 11,
      ...mix,
    },
  }
}

export const nightTour = {
  name: 'Night Glass FM',
  loop: true,
  cues: [
    // Tune in at a neon spillway. The leaves take over the triggering.
    stop('Midnight Spillway', 'spillway', 8, 0, 29, {
      audioPad: 32, audioBeat: 29, audioSynth: 27, audioGrains: 15, audioPitch: -12, audioPlayhead: 22,
      skyDrift: .4, path: 'Drift',
    }),
    stop('The Bell in the Leaf', 'cistern', 4, 2, 61, {
      audioField: 47, audioFieldRigWet: 18, audioSynthPattern: 5, audioGrains: 21, audioPitch: -5,
      audioPlayhead: 49, audioPad: 14, audioRoot: 196,
    }),
    // The hammer is still clocked by the visible machine, never the sequencer.
    stop('The Drowned Forge', 'spillway', 1, 1, 36, {
      audioHammer: 63, audioBellWidth: 78, audioMixBellsTapeA: -9, audioPad: 17, audioBeat: 32, audioField: 35,
      audioEuclid: 29, audioRing1Voice: 3, audioRing1Steps: 16, audioRing1Pulses: 3, audioRing1Level: 71,
      audioRing2Voice: 6, audioRing2Steps: 13, audioRing2Pulses: 2, audioRing2Level: 60, audioRing3Level: 0,
    }),
    stop('Nothing on Channel Three', 'cistern', 9, 1, 50, {
      audioSynth: 33, audioSynthPattern: 5, audioSynthKeys: 66, audioBeat: 39, audioGrains: 26,
      audioReverse: 72, audioPlayhead: 75, audioPitch: 0, audioRoot: 147, audioFieldRigWet: 43,
    }),
    // Lose the carrier. The same drop stretches out under the rings and
    // returns through a submerged microphone in the reef.
    stop('Saturn · Between the Rings', 'cistern', 7, 0, 77, {
      audioFieldRigWet: 54, audioPad: 38, audioChoir: 24, audioBells: 32, audioGrains: 28,
      audioGrainSize: 472, audioPitch: -12, audioReverse: 91, audioPlayhead: 56, skyDrift: .54,
    }),
    stop('The Dreaming Reef', 'breakwater', 10, 1, 42, {
      audioFieldRigMix: 84, audioField: 67, audioChoir: 36, audioPad: 25, audioGrains: 19,
      audioPitch: -17, audioPlayhead: 82, audioRoot: 147, skyDrift: -.32,
    }),
    stop('The Drowned Arcade', 'breakwater', 8, 2, 56, {
      audioField: 57, audioBells: 38, audioFieldRigWet: 39, audioPad: 24,
      audioGrains: 12, audioPitch: -7, audioPlayhead: 13, audioBeat: 17, skyDrift: .18,
    }),
  ],
}
