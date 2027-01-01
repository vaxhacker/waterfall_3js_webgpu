import type { Sculpture } from '@waterfallsim/studio/graphics/altar-sculpt'

// A trilithon. Let the waterfall show through the opening. Two different
// battered profiles keep the masonry from looking like a machine-cut gate.
export function grove({ pier }: Sculpture) {
  pier(-0.721, -0.11, 0.09, [
    [1.54, 0.378, 0.39, 0.55],
    [1.63, 0.372, 0.389, 0.72],
    [2.21, 0.34, 0.364, 0.78],
    [2.72, 0.283, 0.346, 0.7],
    [2.85, 0.281, 0.34, 0.59],
  ])
  pier(0.738, -0.093, 0.082, [
    [1.54, 0.344, 0.397, 0.61],
    [1.76, 0.34, 0.39, 0.73],
    [2.61, 0.315, 0.312, 0.79],
    [2.85, 0.321, 0.32, 0.63],
  ])
  pier(
    0,
    -0.11,
    0.094,
    [
      [2.831, 1.195, 0.411, 0.49],
      [2.867, 1.236, 0.437, 0.65],
      [3.169, 1.19, 0.414, 0.81],
      [3.211, 1.136, 0.361, 0.92],
    ],
    -0.052,
  )
}
