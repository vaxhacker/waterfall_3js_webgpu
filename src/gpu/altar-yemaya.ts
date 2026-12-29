import type { Sculpture } from '@waterfallsim/studio/graphics/altar-sculpt'

// One lidded stone vessel. A narrow shadow separates the two halves.
// The grips grow out of the shoulder and return to it below the rim.
export function yemaya({ lathe, tube }: Sculpture) {
  lathe(
    0,
    0,
    [
      [1.545, 0.431, 0.61],
      [1.616, 0.44, 0.76],
      [1.65, 0.4, 0.86],
      [1.67, 0.391, 0.51],
      [1.761, 0.585, 0.6],
      // biome-ignore lint/suspicious/noApproximativeNumericConstant: vessel radius in metres
      [1.86, 0.707, 0.71],
      [1.988, 0.806, 0.73],
      [2.13, 0.869, 0.744],
      [2.256, 0.889, 0.78],
      [2.382, 0.878, 0.76],
      [2.475, 0.833, 0.74],
      [2.502, 0.789, 0.89],
      [2.531, 0.778, 0.44],
      [2.558, 0.854, 0.55],
      [2.61, 0.854, 0.81],
      [2.654, 0.807, 0.89],
      [2.723, 0.773, 0.81],
      [2.822, 0.686, 0.78],
      [2.894, 0.554, 0.75],
      [2.946, 0.388, 0.78],
      [2.966, 0.224, 0.78],
      [3.012, 0.153, 0.5],
      [3.12, 0.173, 0.73],
      [3.16, 0.134, 0.9],
    ],
    64,
  )
  for (const side of [-1, 1]) {
    tube(
      [
        [0.766 * side, 2.101, 0],
        [0.972 * side, 2.117, 0],
        [1.082 * side, 2.203, 0],
        [1.125 * side, 2.341, 0],
        [1.097 * side, 2.445, 0],
        [1.007 * side, 2.497, 0],
        [0.81 * side, 2.456, 0],
      ],
      [0.12, 0.088, 0.082, 0.082, 0.08, 0.085, 0.101],
      0.71,
      16,
    )
  }
}
