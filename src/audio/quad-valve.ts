import type { triode } from '@waterfallsim/studio/audio/triode'

// Matched linear-phase interpolation and decimation. Two stages plus a
// 9 ms sampler and a 10 ms compressor still fit the 25 ms delay bank.
export const valveDelay = (host: number) => Math.min(64, 2 * Math.floor(host * .00125))

/** Polyphase Blackman-windowed sinc. Phase 0 is an exact delayed impulse.
 * The remaining three phases sum to unity individually. Share this table
 * across the ears and both sockets. Build it outside the render callback. */
export function valveTable(host: number) {
  const length = valveDelay(host)
  const h = new Float64Array(length * 3)
  for (let p = 1; p < 4; p++) {
    let norm = 0
    const at = (p - 1) * length
    for (let i = 0; i < length; i++) {
      const x = Math.PI * (i - length / 2 + p / 4)
      const w = .42 + .5 * Math.cos(2 * x / length) + .08 * Math.cos(4 * x / length)
      const value = w * Math.sin(x) / x
      norm += value
      h[at + i] = value
    }
    for (let i = 0; i < length; i++) h[at + i] = h[at + i]! / norm
  }
  return h
}

/** One ear of a 4× stage. Each phase advances the actual grid and plate
 * solution, including phase zero. Disabled sockets cost only a delay tap. */
export function quadValve(host: number, h: Float64Array, circuit: typeof triode) {
  const stage = circuit(host * 4)
  const n = h.length / 3, half = n / 2
  const input = new Float64Array(128), output = new Float64Array(512)
  let frame = 0, tail = 0, refill = 0, length = 0
  function tick(x: number) {
    const j = frame++
    input[j & 127] = x
    // Both FIR histories are zero until the first nonzero input. Keep
    // ticking all four valve phases so changes and fades still advance.
    if (!length && x !== 0) length = n
    if (stage.active) tail = n + 1
    // When recalled after a gap, let the entire decimator refill before
    // admitting its samples. Old high-rate history must never return.
    if (!tail) {
      refill = 2 * n
      return input[(j - n) & 127]!
    }
    tail--
    output[4 * (j & 127)] = stage.tick(input[(j - half) & 127]!)
    let a = 0, b = 0, c = 0
    // The decimator uses only older frames. Read the phase coefficients
    // once for both directions, keeping both sums in their original order.
    let sum = length ? output[4 * ((j - half) & 127)]! : 0
    for (let k = 0; k < length; k++) {
      const v = input[(j - k) & 127]!, at = 4 * ((j - 1 - k) & 127)
      const p = h[k]!, q = h[n + k]!, r = h[2 * n + k]!
      a += p * v
      b += q * v
      c += r * v
      sum += p * output[at + 3]! + q * output[at + 2]! + r * output[at + 1]!
    }
    const base = (j & 127) * 4
    output[base + 1] = stage.tick(a)
    output[base + 2] = stage.tick(b)
    output[base + 3] = stage.tick(c)
    if (refill) {
      const dry = input[(j - n) & 127]!
      return dry + Math.max(0, 1 - --refill / n) * (.25 * sum - dry)
    }
    return .25 * sum
  }
  return { tick, set: stage.set, meter: stage.meter, probe: stage.probe, get active() { return stage.active } }
}
