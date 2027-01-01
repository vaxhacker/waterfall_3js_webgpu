/** A bank of normalized Blackman-windowed sinc phases. Each channel
 * owns its history. Changing the phase count never resets the delay line.
 * Pass the factory explicitly when serializing a processor for a worklet. */
export function peakInterpolator(taps = 24) {
  if (!Number.isInteger(taps) || taps < 1) throw RangeError('Expected a positive integer tap count')
  // Interleave the three quarter-sample phases and the four additional
  // eighths separately. Each group takes one pass through the samples.
  // Plain number arrays are faster in the phase loops on V8. Fill all
  // coefficients here and keep each live delay in a fixed Float64Array.
  const quarters = new Array<number>(taps * 3), eighths = new Array<number>(taps * 4)
  // Anchor every phase to a whole sample. A fractional anchor would
  // place the half phase on sinc(0) for an odd width and miss the peak.
  const startTap = Math.floor((taps - 1) / 2)
  for (let p = 1; p < 8; p++) {
    const phases = p % 2 ? eighths : quarters
    const stride = p % 2 ? 4 : 3
    const start = (p - 1) >> 1
    let sum = 0
    for (let j = 0; j < taps; j++) {
      const x = Math.PI * (j - startTap - p / 8)
      const w = 2 * x / taps
      const c = Math.sin(x) / x * (.42 + .5 * Math.cos(w) + .08 * Math.cos(2 * w))
      phases[start + stride * j] = c
      sum += c
    }
    for (let j = start; j < phases.length; j += stride) phases[j] = phases[j]! / sum
  }
  function channel() {
    let pos = 0
    const delay = new Float64Array(taps * 2)
    // Include the current sample immediately. Fractional phases describe
    // the central interval (12 to 11 frames back for the meter).
    return (x: number, factor: PeakFactor = 4) => {
      pos = pos ? pos - 1 : taps - 1
      delay[pos] = delay[pos + taps] = x
      let peak = Math.abs(x)
      if (factor === 1) return peak
      if (factor === 2) {
        let half = 0
        for (let j = 1, i = pos; j < quarters.length; j += 3) half += quarters[j]! * delay[i++]!
        return Math.max(peak, Math.abs(half))
      }
      let a = 0, b = 0, c = 0
      for (let j = 0, i = pos; j < quarters.length; j += 3) {
        const v = delay[i++]!
        a += quarters[j]! * v
        b += quarters[j + 1]! * v
        c += quarters[j + 2]! * v
      }
      peak = Math.max(peak, Math.abs(a), Math.abs(b), Math.abs(c))
      if (factor === 4) return peak
      let d = 0, e = 0, f = 0, g = 0
      for (let j = 0, i = pos; j < eighths.length; j += 4) {
        const v = delay[i++]!
        d += eighths[j]! * v
        e += eighths[j + 1]! * v
        f += eighths[j + 2]! * v
        g += eighths[j + 3]! * v
      }
      return Math.max(peak, Math.abs(d), Math.abs(e), Math.abs(f), Math.abs(g))
    }
  }
  // Share the exact normalized phases with the optional stereo FIR.
  return { channel, taps, quarters: quarters as readonly number[] }
}

export type PeakFactor = 1 | 2 | 4 | 8
