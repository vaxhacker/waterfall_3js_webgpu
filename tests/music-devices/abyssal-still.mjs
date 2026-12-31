// Abyssal Engine with nothing in the way of one voice, for checks that measure a
// single part of it. A new device starts on a full program instead: recordings
// against oscillators over four bars, with loops, two delays and a long room.
export const still = {
  // One pass that starts over, so a render of a few steps is complete.
  repeats: 0,
  // Recordings in both banks, side by side.
  oscA: 0,
  oscB: 0,
  blend: 0,
  ringGain: 144,
  chord: 3,
  toneA: 60,
  toneB: 60,
  // A pan and the plate instead of the two delays and the long room.
  spin: 0,
  room: 0,
}
// Every strand at the pitch it has in the original.
const semitones = [0, -12, 7, 12, 0, -5, 12, 14]
for (let i = 0; i < 8; i++) Object.assign(still, { ['w' + i]: 0, ['s' + i]: semitones[i], ['f' + i]: 0 })
// The Mix page: both banks full, the blend at its first choice, the tape forward.
for (const [k, level] of [100, 100, 0, 100, 0, 50, 100, 100].entries())
  Object.assign(still, { ['v' + (32 + k)]: level, ['len' + (32 + k)]: 0 })
