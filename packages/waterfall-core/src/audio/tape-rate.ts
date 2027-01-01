/** Integer-factor interpolator and decimator for nonlinear stages. One set
 * of coefficients can be shared by every channel at this factor. The time
 * unit of the delay is an input frame, even inside a high-rate processor.
 *
 * A Blackman-windowed sinc has an exact zero at each non-central whole
 * frame. Transpose its phases for decimation to avoid computing samples
 * that would be discarded. Each pass takes 'half' input frames. In the output
 * phase p the fractional phase is -p, hence the reversed sample order. */
export function tapeRate(factor: number, half: 4 | 8 | 16 | 32 = factor === 8 ? 32 : 16) {
  const width = half * 2, mask = width - 1
  const table = new Float64Array(width * factor)
  for (let p = 0; p < factor; p++) {
    let sum = 0
    for (let j = 0; j < width; j++) {
      const t = Math.PI * (j - half + p / factor)
      const window = .42 + .5 * Math.cos(t / half) + .08 * Math.cos(2 * t / half)
      const v = t === 0 ? 1 : window * Math.sin(t) / t
      table[p * width + j] = v
      sum += v
    }
    // Exact unity at DC is important when cascading two converters.
    for (let j = 0; j < width; j++) table[p * width + j]! /= sum
  }

  // Process four taps per iteration for all phase widths.
  // Carry the sum across phases in the original order to preserve rounding.
  function accumulate(sum: number, samples: Float64Array, first: number, weight: number) {
    const end = weight + width
    for (; weight < end; weight += 4, first += 4) {
      sum += samples[first]! * table[weight]!
      sum += samples[first + 1]! * table[weight + 1]!
      sum += samples[first + 2]! * table[weight + 2]!
      sum += samples[first + 3]! * table[weight + 3]!
    }
    return sum
  }

  function channel() {
    // Write each sample twice so every filter sees a contiguous window,
    // even when its newest sample falls at the end of the ring.
    const stride = 2 * width
    const input = new Float64Array(stride), output = new Float64Array(factor * stride)
    let pos = 0
    function push(x: number) {
      pos = (pos - 1) & mask
      input[pos] = input[pos + width] = x
    }
    function sample(phase: number) {
      if (!phase) return input[pos + half]!
      return accumulate(0, input, pos, phase * width)
    }
    function store(phase: number, x: number) {
      const index = phase * stride + pos
      output[index] = output[index + width] = x
    }
    function read() {
      // At m = n*factor the p>0 terms come from the *previous*
      // input interval. This leaves the impulse exactly centered.
      let v = output[pos + half]!
      for (let p = 1; p < factor; p++) {
        const base = p * stride + pos + 1, weight = (factor - p) * width
        v = accumulate(v, output, base, weight)
      }
      return v / factor
    }
    function clear() { input.fill(0); output.fill(0); pos = 0 }
    return { push, sample, store, read, clear }
  }
  return { channel, factor, delay: 2 * half }
}
