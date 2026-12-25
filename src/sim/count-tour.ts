import { scenes as photoFalls } from './photo-falls'
import type { ReelCue } from './reels'
import type { Settings } from './settings'
import type { ShotMove } from './shot'
import { scenes as singleDrops } from './single-drops'

export const scenes = [...photoFalls, ...singleDrops]

// Eleven falls, each higher than the one before. A single drum counts how long
// the water is in the air: it strikes once for every fall, three times a second
// in the garden and every eight seconds in Fiordland. The root goes down as the
// falls go up. Nobody has ever heard Angel Falls land, so there the drum is out.
const drum = {
  tempo: 60, audioTempo: 60, audioResponse: 18,
  audioEuclid: 60, audioHumanize: 0, audioAccent: 0, audioRhythmDecay: 1.6,
  audioRing1Voice: 1, audioRing1Pulses: 1, audioRing1Rotation: 0, audioRing1Level: 90,
  audioRing2Pulses: 0, audioRing3Pulses: 0,
} satisfies Partial<Settings>

/** The seconds from the lip to the pool, in steps of a quarter. */
const lands = (seconds: number, pitch: number): Partial<Settings> => ({ audioRing1Steps: seconds * 4, audioRing1Pitch: pitch })

const move = (target: ShotMove['target'], change: Partial<ShotMove>): ShotMove => ({
  target, strength: 100, across: 0, push: 0, yaw: 0, tilt: 0, ease: 100, start: 0, finish: 100, ...change,
})
const stop = (scene: string, leave: Omit<ReelCue, 'scene' | 'shot' | 'patch'>, shot: ShotMove, patch: Partial<Settings>): ReelCue => ({
  scene, ...leave, shot, patch: { ...drum, ...patch },
})
const morph = (hold: number, out = 2, into = 2) => ({ hold, mode: 'Soft morph', out, in: into, feather: 60, warp: 12, swirl: 0 }) as const

export const cues: ReelCue[] = [
  stop('Trumpet Vine, Late Afternoon', morph(10), move('View', { push: 12, yaw: -10 }), lands(0.75, 12)),
  stop('It Brings Its Own Light', morph(11), move('View', { push: 14, yaw: 8 }), lands(1.25, 9)),
  stop('Three Streams Before Dark', morph(11), move('View', { push: 10, yaw: 12 }), lands(1.75, 7)),
  stop('A Hole in the Dry Grass', morph(12), move('View', { push: 16, yaw: -12 }), lands(3.5, 5)),
  stop('The Sun Stays on the Rim', morph(13), move('View', { push: 12, yaw: 10 }), lands(3.75, 2)),
  stop('Straight Down the Green Wall', morph(13), move('View', { push: 10, tilt: 6 }), lands(4.25, 0)),
  stop('The Cliff Is Still Warm', morph(13), move('View', { push: 10, yaw: -14 }), lands(4.5, -2)),
  stop('The Swifts Sleep Behind It', morph(15), move('View', { push: 14, yaw: 12 }), lands(6.75, -5)),
  stop('The Day It Rained on the Red Rock', morph(14), move('View', { push: 12, yaw: -10 }), lands(7.5, -7)),
  stop('Three Leaps Down from Lake Quill', morph(16), move('View', { push: 14, yaw: 8 }), { ...lands(8, -10), audioRing1Pulses: 3 }),
  stop('The River Turns to Rain', morph(18, 3, 3), move('View', { push: 10, tilt: 8 }), { audioRing1Pulses: 0 }),
]
