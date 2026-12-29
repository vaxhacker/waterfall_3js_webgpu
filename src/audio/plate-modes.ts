import type { variableClock } from '@waterfallsim/studio/audio/variable-clock'

/**
 * Simply supported steel plate under uniform edge tension. The shape at
 * the driver and each pickup sets the excitation and stereo radiation.
 * The modal grid is fixed in physical units and shared by all instances.
 */
export function plateModes() {
  const width = 1.92, height = 1.14, thickness = .00058
  const density = 7850, poisson = .29, tension = 4800
  const stiffness = 200e9 * thickness ** 3 / (12 * (1 - poisson ** 2))
  const modes: number[] = []
  for (let a = 1; a <= 40; a++) for (let b = 1; b <= 28; b++) {
    const k2 = Math.PI ** 2 * ((a / width) ** 2 + (b / height) ** 2)
    const hz = Math.sqrt((stiffness * k2 + tension) * k2 / (density * thickness)) / (2 * Math.PI)
    if (hz < 78 || hz > 390) continue
    const shape = (u: number, v: number) => Math.sin(Math.PI * a * u) * Math.sin(Math.PI * b * v)
    modes.push(hz, shape(.37, .574), shape(.196, .228), shape(.81, .689))
  }
  return new Float64Array(modes)
}

/** Full low mode bank at 4 kHz. The pickup velocities pass through the
 * same causal converter as the hall. The high tail has its own tank. */
export function platePickup(host: number, modes: Float64Array, converter: typeof variableClock) {
  const rate = 4000, clock = converter(host, 1)
  const count = modes.length / 4, base = new Float64Array(count), losses = new Float64Array(count)
  const coeff = new Float64Array(count * 5)
  const state = new Float64Array(count * 2)
  const result = { l: 0, r: 0 }
  const spacing = Math.max(1, Math.round(.0017 * host))
  const cable = new Float32Array(spacing)
  const hp = -Math.expm1(-2 * Math.PI * 108 / host)
  let dc = 0, frame = 0, head = 0
  for (let i = 0; i < count; i++) {
    const hz = modes[4 * i]!
    base[i] = 2 * Math.cos(2 * Math.PI * hz / rate)
    // Let the low ring follow the decay dial. Flexural loss increases
    // with frequency and the upper diffusion tank has its own damping.
    losses[i] = (hz / 1000) ** 2
    coeff[5 * i + 3] = modes[4 * i + 2]!
    coeff[5 * i + 4] = modes[4 * i + 3]!
  }
  function tune(decay: number, dark: number) {
    // The pickup gain sets the balance with the upper tank. Normalize
    // each pole pair so a long decay does not also amplify every strike.
    const pickup = .12
    const time = -Math.log(1000) / (rate * decay)
    for (let i = 0; i < count; i++) {
      const r = Math.exp(time * (1 + dark * .12 + losses[i]!))
      coeff[5 * i] = r * base[i]!
      coeff[5 * i + 1] = r * r
      coeff[5 * i + 2] = modes[4 * i + 1]! * Math.sqrt(1 - r * r) * pickup
    }
  }
  function strike(input: number) {
    let l = 0, r = 0
    for (let j = 0, k = 0; j < coeff.length; j += 5, k += 2) {
      const previous = state[k]!
      const displacement = coeff[j + 2]! * input + coeff[j]! * previous - coeff[j + 1]! * state[k + 1]!
      state[k + 1] = previous
      state[k] = displacement
      const velocity = displacement - previous
      l += coeff[j + 3]! * velocity
      r += coeff[j + 4]! * velocity
    }
    result.l = l
    result.r = r
    return result
  }
  function tick(l: number, r: number) {
    const input = cable[head]!, x = (l + r) * .5
    dc += hp * (x - dc)
    cable[head] = x - dc
    if (++head === spacing) head = 0
    return clock.tick(frame++, input, 0, rate, .58, 0, 0, 0, 0, strike)
  }
  return { tune, tick }
}
