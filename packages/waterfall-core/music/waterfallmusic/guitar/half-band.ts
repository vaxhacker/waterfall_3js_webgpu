// Same interpolation and decimation as the stereo half-band converter in the engine.
/**
 * Twice the sample rate and back, for effects that bend the wave. What a bend
 * adds above the hearing range then falls outside the sound instead of folding
 * back into it. Two chains of all-pass filters do it: flat to the top, late by
 * only a few samples, and cheap. The dry sound has to take the same way, so
 * that both keep the same phase.
 */

/** The all-pass weights for `count` filters and a gap of `gap` of the higher
 * rate between what passes and what is stopped. The usual elliptic design for
 * a half-band filter made of two all-pass chains. */
export function halfBandWeights(count: number, gap: number) {
  const k = Math.tan(((1 - 2 * gap) * Math.PI) / 4) ** 2
  const root = (1 - k * k) ** 0.25,
    e = (0.5 * (1 - root)) / (1 + root)
  const e4 = e ** 4,
    q = e * (1 + e4 * (2 + e4 * (15 + 150 * e4)))
  const order = 2 * count + 1
  return Float64Array.from({ length: count }, (_, n) => {
    const angle = ((n + 1) * Math.PI) / order
    let top = 0,
      bottom = 0.5
    for (let i = 0; i < 8; i++) {
      const sign = i % 2 ? -1 : 1
      top += sign * q ** (i * (i + 1)) * Math.sin((2 * i + 1) * angle)
      if (i) bottom += sign * q ** (i * i) * Math.cos(2 * i * angle)
    }
    const w = ((top * q ** 0.25) / bottom) ** 2
    const x = Math.sqrt((1 - w * k) * (1 - w / k)) / (1 + w)
    return (1 - x) / (1 + x)
  })
}

// Doubling the rate puts an image of a tone at the old sample rate minus its
// frequency. With a unit 20 kHz sine going from 48 to 96 kHz, the 28 kHz image
// measured −87 dB with eight weights and −28 dB with four. On the 96 to 192 kHz
// step that image is at 76 kHz, where four weights gave −114 dB.
// Share immutable coefficient tables, never filter memories. The first
// stage passes the audible band. The second has extra transition width.
export const baseHalfBand = halfBandWeights(8, 0.025)
// High spends another four sections on the narrowest transition, where
// images of notes near the host Nyquist limit enter the nonlinear stage.
export const fineHalfBand = halfBandWeights(12, 0.025)
export const upperHalfBand = halfBandWeights(4, 0.2)

/** One channel. `up` fills twice as many samples as it takes, `down` the other
 * way round and uses up what it is given. The number of weights is a multiple
 * of four. */
export function halfBand(weights: Float64Array) {
  const count = weights.length
  // What the filters hold, for the way up and the way down: three numbers for two filters in a row.
  const above = new Float64Array(count * 1.5),
    below = new Float64Array(count * 1.5)

  /** Both chains, each on every other sample. `lead` is where the first chain
   * starts. Four filters at a time keep all they hold in local numbers, which
   * is several times as fast as going through the arrays. */
  function chains(sound: Float64Array, frames: number, lead: number, memory: Float64Array) {
    const lag = 1 - lead
    for (let n = 0; n < count; n += 4) {
      const at = n * 1.5
      const w0 = weights[n]!,
        w1 = weights[n + 1]!,
        w2 = weights[n + 2]!,
        w3 = weights[n + 3]!
      let a = memory[at]!,
        b = memory[at + 1]!,
        c = memory[at + 2]!
      let d = memory[at + 3]!,
        e = memory[at + 4]!,
        f = memory[at + 5]!
      for (let i = 0; i < 2 * frames; i += 2) {
        // Each stage is y[n] = x[n−1] + w(x[n] − y[n−1]). Its response (w +
        // z⁻¹)/(1 + w z⁻¹) has equal numerator and denominator magnitudes on the
        // unit circle. What changes is the phase.
        const x = sound[i + lead]!,
          once = a + w0 * (x - b),
          twice = b + w2 * (once - c)
        a = x
        b = once
        c = twice
        sound[i + lead] = twice
        const y = sound[i + lag]!,
          first = d + w1 * (y - e),
          second = e + w3 * (first - f)
        d = y
        e = first
        f = second
        sound[i + lag] = second
      }
      memory[at] = a
      memory[at + 1] = b
      memory[at + 2] = c
      memory[at + 3] = d
      memory[at + 4] = e
      memory[at + 5] = f
    }
  }
  function up(from: Float32Array | Float64Array, start: number, frames: number, to: Float64Array) {
    // Expand backwards so successive doublings can share one buffer at offset zero.
    for (let i = frames - 1; i >= 0; i--) to[2 * i] = to[2 * i + 1] = from[start + i]!
    chains(to, frames, 0, above)
  }
  function down(from: Float64Array, frames: number, to: Float32Array | Float64Array, start: number) {
    // Swapping lead on return sends one copy through A then B and the other
    // through B then A. With no processing between up and down they agree. The
    // eight weights at gap .025 returned unit impulse energy, with the peak at
    // frame 3 and the energy centre at 8. A single dry delay can only match part
    // of that phase response.
    chains(from, frames, 1, below)
    for (let i = 0; i < frames; i++) to[start + i] = 0.5 * (from[2 * i]! + from[2 * i + 1]!)
  }
  function clear() {
    above.fill(0)
    below.fill(0)
  }
  return { up, down, clear }
}
