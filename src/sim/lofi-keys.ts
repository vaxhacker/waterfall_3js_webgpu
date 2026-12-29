import type { Sequence } from '@waterfallsim/studio/scene/sequencer'

// Two-bar parts from The Rain Camera. The final exposure plays the first
// part again with a longer release and a much darker sound.
export const rainKeys = [
  {
    name: 'Milkweed',
    soft: true,
    bass: [
      [0, 0, 11, 0.74],
      [12, 2, 3.4, 0.47],
      [16, 5, 10, 0.68],
      [26, 7, 5, 0.52],
    ],
    // Roll open the major third, then let the ninth fall back to the sixth.
    // The second bar lifts a sharp fourth out of the same field of pitches.
    upper: [
      [0, 24, 6.2, 0.92],
      [1, 28, 5.1, 0.76],
      [7, 26, 4.1, 0.92],
      [10, 21, 6, 0.67, 31],
      [18, 23, 6.4, 0.83, 28],
      [23, 19, 4.1, 0.65, 26],
      [27, 21, 4.8, 0.88, 24],
    ],
  },
  {
    name: 'Pocket sun',
    bass: [
      [0, 0, 5, 1],
      [6, 7, 1.6, 0.62],
      [9, 12, 2.8, 0.78],
      [12, 10, 3.3, 0.8],
      [16, 5, 5.4, 0.92],
      [22, 10, 1.5, 0.58],
      [25, 9, 3, 0.86],
      [29, 7, 2.4, 0.67],
    ],
    // Steal a little space from the last note before each downbeat.
    upper: [
      [2, 28, 2.6, 1, 31],
      [5, 26, 3.6, 0.69],
      [10, 19, 3.4, 0.83, 31],
      [14, 33, 1.5, 0.65],
      [18, 19, 3.7, 0.96, 29],
      [22, 33, 1.3, 0.72],
      [25, 17, 3.1, 0.89, 31],
      [30, 26, 1.4, 0.6],
    ],
  },
  {
    name: 'Bent aerial',
    bass: [
      [0, 0, 5, 0.98],
      [7, 7, 1.1, 0.47],
      [9, 5, 4.6, 0.79],
      [15, 12, 1.6, 0.57],
      [17, 3, 3.9, 0.9],
      [22, 2, 1.4, 0.69],
      [24, 5, 6, 0.87],
    ],
    // Four offbeats. Keep a high ninth hanging over the first three
    // chords while the inner line climbs a semitone at a time.
    upper: [
      [3, 15, 4.1, 0.92, 19, 22, 26],
      [9, 31, 1.3, 0.61],
      [11, 17, 3.6, 0.84, 20, 24, 26],
      [19, 15, 4.3, 1, 21, 22, 26],
      [25, 27, 1.3, 0.56],
      [27, 17, 4, 0.78, 22, 24, 29],
    ],
  },
  {
    name: 'Two panes',
    soft: true,
    bass: [
      [0, 0, 12.7, 0.78],
      [14, -5, 4.2, 0.55],
      [19, -3, 7.4, 0.63],
      [27, -5, 4.7, 0.4],
    ],
    // Two hands trail each other. The long seventh and raised fourth
    // colour the tonic before the left hand settles a fourth below it.
    upper: [
      [0, 16, 9, 0.93, 19],
      [4, 14, 8.3, 0.72, 23],
      [11, 21, 5, 0.83],
      [13, 18, 4, 0.57],
      [16, 14, 10, 0.96, 19],
      [21, 16, 7.3, 0.86, 21],
      [28, 14, 4, 0.57, 19],
    ],
  },
  {
    name: 'Hollow keys',
    soft: true,
    bass: [
      [0, 0, 14, 0.71],
      [16, -2, 11, 0.62],
    ],
    // Leave the beginning to the vowel. The upper pair resolves only
    // after the bass has slipped down a whole tone.
    upper: [
      [4, 19, 11, 0.86, 22, 29],
      [11, 27, 5, 0.64],
      [17, 14, 10.8, 0.87, 21, 26],
      [24, 19, 7.7, 0.69, 24],
    ],
  },
] as const satisfies readonly Sequence[]
