/** Integer-factor interpolator and decimator for nonlinear stages. One set
 * of coefficients can be shared by every channel at this factor. The time
 * unit of the delay is an input frame, even inside a high-rate processor.
 *
 * A Blackman-windowed sinc has an exact zero at each non-central whole
 * frame. Transpose its phases for decimation to avoid computing samples
 * that would be discarded. Both passes take 16 or 32 frames each. In the output
 * phase p the fractional phase is -p, hence the reversed sample order. */
export function tapeRate(factor: number) {
  const half = factor === 8 ? 32 : 16, width = half * 2, mask = width - 1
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

  function channel() {
    const input = new Float64Array(width), output = new Float64Array(factor * width)
    let pos = 0
    function push(x: number) {
      pos = (pos + 1) & mask
      input[pos] = x
    }
    function sample(phase: number) {
      if (!phase) return input[(pos - half) & mask]!
      let v = 0
      const base = phase * width
      for (let j = 0; j < width; j++) v += input[(pos - j) & mask]! * table[base + j]!
      return v
    }
    function store(phase: number, x: number) {
      output[phase * width + pos] = x
    }
    function read() {
      // At m = n*factor the p>0 terms come from the *previous*
      // input interval. This leaves the impulse exactly centered.
      let v = output[(pos - half) & mask]!
      for (let p = 1; p < factor; p++) {
        const base = p * width, weight = (factor - p) * width
        for (let j = 0; j < width; j++) v += output[base + ((pos - 1 - j) & mask)]! * table[weight + j]!
      }
      return v / factor
    }
    function clear() { input.fill(0); output.fill(0); pos = 0 }
    return { push, sample, store, read, clear }
  }
  return { channel, delay: 2 * half }
}
