import { type RockMaterial, writeRocks } from './placed-rocks'
import type { ReelCue } from './reels'
import { percussion } from './rhythm'
import { dissolve } from './shoot'

// The same blow on eight stones. The water, the light and the size of the stone stay.
// The stone changes under the falling water, and each one answers with an instrument
// of its own. The camera swings around it for four stops and back for four.
const step = 11
const stone = (n: number, material: RockMaterial, voice: (typeof percussion)[number], pitch: number): ReelCue => ({
  scene: 'The Stone Says No',
  ...dissolve(8, 4),
  shot: {
    target: 'View', strength: 0, across: 0, push: n % 2 ? -10 : 10, yaw: n < 4 ? step : -step, tilt: 0,
    ease: 100, start: 0, finish: 100,
  },
  patch: {
    rocks: writeRocks([{ shape: 'Round', material, turn: 0 }]),
    frameYaw: -22 + step * Math.min(n, 8 - n),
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
    stone(1, 'Mossy basalt', 'Water tap', -5),
    stone(2, 'Marble', 'Rim', 0),
    stone(3, 'Copper', 'Sonar', -2),
    stone(4, 'Jade', 'Glass', -5),
    stone(5, 'Sandstone', 'Talking drum', -3),
    stone(6, 'Glacial ice', 'Glass', 7),
    stone(7, 'Brushed steel', 'Sonar', 5),
  ],
}
