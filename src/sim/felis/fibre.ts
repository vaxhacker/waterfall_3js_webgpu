// Steady response of a damped guide to a periodic breeze. Solving the
// second-order equation per frequency makes reverse scrubbing deterministic.
// Frequencies and damping are artistic controls, not measured cat constants.
export function response(phase: number, ratio: number, damping: number) {
  const a = 1 - ratio * ratio, b = 2 * damping * ratio
  return (a * Math.sin(phase) - b * Math.cos(phase)) / (a * a + b * b)
}
export function guide(time: number, x: number, z: number, length: number, wet: number, wind: number) {
  const frequency = 18 / (.55 + length * (1 + .6 * wet))
  const damping = .62 + .31 * wet
  const breeze = response(time * 4 - .31 * x, 4 / frequency, damping)
  const ripple = response(time * 9 + .6 * z, 9 / frequency, damping)
  return wind * (.52 + .28 * breeze + .14 * ripple) / (1 + .5 * wet)
}
