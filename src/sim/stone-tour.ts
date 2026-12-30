import { type RockMaterial, writeRocks } from '@waterfallsim/studio/scene/placed-rocks'
import type { ReelCue } from '@waterfallsim/studio/scene/reels'
import { percussion } from '@waterfallsim/studio/scene/rhythm'
import { dissolve } from '@waterfallsim/studio/scene/shoot'

// The same blow on eight stones. The water, the light and the size of the stone stay.
// The stone changes under the falling water, and each one answers with an instrument
// of its own. The camera swings around it for four stops and back for four.
const step = 11
const stone = (n: number, material: RockMaterial, voice: (typeof percussion)[number], pitch: number): ReelCue => ({
  scene: 'The Stone Says No',
  ...dissolve(8, 4),
  shot: {
    target: 'View', strength: 0, across: 0, push: 0, yaw: n < 4 ? step : -step, tilt: 0,
    ease: 100, start: 0, finish: 100,
  },
  patch: {
    // The shot supplies the arc. Independent drift would split the two views during the dissolve.
    path: 'Manual',
    rocks: writeRocks([{ shape: 'Round', material, turn: 0 }]),
    frameYaw: -10 + step * Math.min(n, 8 - n),
    // From the side, so that every stone shows its color.
    sun: 120,
    elevation: 34,
    audioSankyoku: 0,
    audioEuclid: 62,
    audioRing1Voice: percussion.indexOf(voice),
    audioRing1Steps: 8,
    audioRing1Pulses: 3,
    audioRing1Pitch: pitch,
    audioRing1Level: 84,
    audioRing2Level: 0,
    audioRing3Level: 0,
  },
})

export const eightWaysToSayNo = {
  name: 'Eight Ways to Say No',
  loop: true,
  cues: [
    stone(0, 'Obsidian', 'Frame drum', -7),
    stone(1, 'Marble', 'Rim', 0),
    stone(2, 'Jade', 'Glass', -5),
    stone(3, 'Copper', 'Sonar', -2),
    stone(4, 'Glacial ice', 'Glass', 7),
    stone(5, 'Rubber', 'Talking drum', -3),
    stone(6, 'Sandstone', 'Shaker', 0),
    stone(7, 'Brushed steel', 'Sonar', 5),
  ],
}
