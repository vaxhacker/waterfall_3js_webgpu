import { scenes as photoFalls } from '@waterfallsim/studio/scene/photo-falls'
import type { ReelCue } from '@waterfallsim/studio/scene/reels'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { ShotMove } from '@waterfallsim/studio/scene/shot'
import { scenes as singleDrops } from '@waterfallsim/studio/scene/single-drops'

export const scenes = [...photoFalls, ...singleDrops]

// Every fall is higher than the one before. The water stays where it is in the
// picture and the land around it changes. One drum counts how long the water is in
// the air: it strikes once for each fall, every second and a half in the garden and
// every seven seconds at the last one. The higher the fall, the deeper the drum and
// the later the answer from the rocks.
const drum = {
  tempo: 60, audioTempo: 60, audioResponse: 18,
  audioEuclid: 60, audioHumanize: 0, audioAccent: 0, audioRhythmDecay: 1.6,
  audioRing1Voice: 1, audioRing1Pulses: 1, audioRing1Rotation: 0, audioRing1Level: 90,
  audioRing2Pulses: 0, audioRing3Pulses: 0,
} satisfies Partial<Settings>

/** Four steps of the drum are one second. */
const lands = (seconds: number, pitch: number, answer: number): Partial<Settings> => ({
  audioRing1Steps: seconds * 4, audioRing1Pitch: pitch, audioPredelay: answer,
})

const move = (target: ShotMove['target'], change: Partial<ShotMove>): ShotMove => ({
  target, strength: 100, across: 0, push: 0, yaw: 0, tilt: 0, ease: 100, start: 0, finish: 100, ...change,
})
const stop = (scene: string, leave: Omit<ReelCue, 'scene' | 'shot' | 'patch'>, shot: ShotMove, patch: Partial<Settings>): ReelCue => ({
  scene, ...leave, shot, patch: { ...drum, ...patch },
})
/** Hold the falling water in place at matchX and matchY and let the next cliff grow around it. */
const around = (hold: number, matchX = 50, matchY = 52) => ({
  hold, mode: 'Match', out: 2, in: 2, matchFrom: 2, matchTo: 2, matchX, matchY, matchZoom: 60, matchBlend: 100,
}) as const

export const cues: ReelCue[] = [
  stop('Nobody Planted the Poppies', around(12), move('View', { push: -8, yaw: 4 }), lands(1.5, 12, 20)),
  stop('It Brings Its Own Light', around(14), move('View', { push: 14, yaw: -8 }), lands(1.75, 9, 40)),
  stop('Three Streams Before Dark', around(14), move('View', { push: 10, yaw: -12 }), lands(2, 7, 70)),
  stop('The Sun Stays on the Rim', around(15), move('View', { push: 12, yaw: 10 }), lands(3.75, 2, 160)),
  stop('Straight Down the Green Wall', around(17), move('View', { push: 12, yaw: -7 }), lands(4.25, 0, 220)),
  stop('The Cliff Is Still Warm', around(18), move('View', { push: 8, yaw: 12 }), lands(4.5, -2, 240)),
  stop('The Swifts Sleep Behind It', { hold: 24, mode: 'Fade', out: 2.4, in: 2, fadeLight: 0, fadeCurve: 1.4 }, move('View', { push: 14, yaw: 12 }), lands(7, -5, 380)),
]
