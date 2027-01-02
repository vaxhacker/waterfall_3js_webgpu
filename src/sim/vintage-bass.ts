import type { Section } from '@waterfallsim/studio/scene/vintage-filter'

// Quiet, 48 kHz bass sweeps relative to the neutral board, at the 60 Hz tap.
// Each row holds three Cut settings (0, 5, 10) for one Lift setting. Fit the
// two controls jointly. At full Lift the deepest Cut barely touches 60 Hz,
// but at zero Lift it takes more than 17 dB out of the same frequency.
type Shape = readonly [
  shelfHalfDb: number,
  shelfHz: number,
  zeroQ: number,
  poleQ: number,
  dipDb: number,
  dipHz: number,
  dipQ: number,
]

const shapes: readonly (readonly Shape[])[] = [
  // Lift 0
  [
    [0, 110, 0.37, 0.37, 0, 660.91, 0.41334],
    [-2.62435, 132.51, 0.35425, 0.27457, -2.73083, 660.91, 0.41334],
    [-7.9108, 173.41, 0.71997, 0.28927, 0, 660.91, 0.41334],
  ],
  // Lift 5
  [
    [2.6307, 122, 0.25786, 0.34922, 0, 787.44, 0.47841],
    [1.3956, 113.38, 0.28532, 0.3475, -3.27386, 787.44, 0.47841],
    [-0.04906, 82.34, 0.33172, 0.357, -5.89356, 487.48, 0.60314],
  ],
  // Lift 7
  [
    [3.80507, 48.15, 0.13817, 0.2624, 0, 756.83, 0.47939],
    [3.73537, 66.6, 0.21796, 0.34461, -3.72033, 756.83, 0.47939],
    [3.10303, 73.06, 0.28971, 0.4124, -7.3576, 527.49, 0.7088],
  ],
  // Lift 10
  [
    [8.48541, 58.98, 0.29826, 0.49912, 0, 658.66, 0.45143],
    [8.1925, 60.82, 0.31785, 0.50195, -4.27452, 658.66, 0.45143],
    [7.95367, 127.35, 0.48373, 0.40705, -9.896, 472.89, 0.74653],
  ],
]

// Additional measurements inside the original grid. Interpolate the
// correction to zero at the edges of each cell and at the other knots.
const offsets = [
  [-1.794677, 160.433272, 0.418548, 0.378141, -3.977016, 599.474005, 0.483623],
  [4.106702, 67.496646, 0.208302, 0.341447, -1.790168, 883.190175, 0.403936],
] as const

// Bilinear transform of (s² + nz s + z²) / (s² + np s + p²), with s
// normalized by twice the sample rate. Positive pole frequency and damping
// keep both poles inside the unit circle throughout a dial sweep.
function section(z: number, nz: number, p: number, np: number): Section {
  const denominator = 1 + np + p * p
  return [
    (1 + nz + z * z) / denominator,
    (2 * (z * z - 1)) / denominator,
    (1 - nz + z * z) / denominator,
    (2 * (p * p - 1)) / denominator,
    (1 - np + p * p) / denominator,
  ]
}

export function calibratedBass(lift: number, dip: number, hz: number, shift: number, rate: number): Section[] {
  if (!lift && !dip) return []
  const row = lift < 5 ? 0 : lift < 7 ? 1 : 2
  const col = dip < 5 ? 0 : 1
  const amount = row === 0 ? lift / 5 : row === 1 ? (lift - 5) / 2 : (lift - 7) / 3
  const cut = dip / 5 - col
  const lower = shapes[row]!
  const upper = shapes[row + 1]!
  const blend = (i: 0 | 1 | 2 | 3 | 4 | 5 | 6, u: number, v: number) => {
    const from = lower[col]![i] * (1 - v) + lower[col + 1]![i] * v
    const to = upper[col]![i] * (1 - v) + upper[col + 1]![i] * v
    return from + (to - from) * u
  }
  const interpolate = (i: 0 | 1 | 2 | 3 | 4 | 5 | 6) => {
    const base = blend(i, amount, cut)
    if (row === 0 && col === 1) {
      const weight = Math.min(amount / .6, (1 - amount) / .4, cut / .4, (1 - cut) / .6)
      return base + weight * (offsets[0][i] - blend(i, .6, .4))
    }
    if (col === 0 && row > 0) {
      const weight = Math.min(row === 1 ? amount : 1 - amount, cut / .6, (1 - cut) / .4)
      return base + weight * (offsets[1][i] - blend(i, row === 1 ? 1 : 0, .6))
    }
    return base
  }
  // The fit uses analog frequencies in Hz. Scale the two corners together
  // for other taps. Shift moves the hollow, leaving the shelf in place.
  const scale = (Math.PI * hz) / (60 * rate)
  const shelf = interpolate(1) * scale
  const ratio = 10 ** (interpolate(0) / 40)
  const z = shelf * ratio
  const p = shelf / ratio
  const sections = [section(z, z / interpolate(2), p, p / interpolate(3))]
  const depth = interpolate(4)
  if (depth) {
    const center = interpolate(5) * scale * 2 ** (0.503 * shift)
    const q = interpolate(6) * 2 ** (-shift * (0.229 + 0.062 * shift))
    const gain = 10 ** ((depth * 2 ** (shift * (0.365 - 0.101 * shift))) / 40)
    sections.push(section(center, (center * gain) / q, center, center / (gain * q)))
  }
  return sections
}
