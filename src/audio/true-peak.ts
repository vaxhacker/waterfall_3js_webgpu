/** A bank of normalized Blackman-windowed sinc phases. Each channel
 * owns its history. Changing the phase count never resets the delay line.
 * Pass the factory explicitly when serializing a processor for a worklet. */
export function peakInterpolator(taps = 24) {
  if (!Number.isInteger(taps) || taps < 1) throw RangeError('Expected a positive integer tap count')
  // Pack the seven fractions 1/8 ... 7/8 together for each tap. At 8×
  // we now read the delay once. At 4× take columns 1, 3, 5 and at 2×
  // just column 3. Each phase still accumulates from newest to oldest.
  const phases: number[] = [], sums = new Float64Array(7)
  // Anchor every phase to a whole sample. A fractional anchor would
  // place the half phase on sinc(0) for an odd width and miss the peak.
  const startTap = Math.floor((taps - 1) / 2)
  for (let j = 0; j < taps; j++) {
    for (let p = 1; p < 8; p++) {
      const x = Math.PI * (j - startTap - p / 8)
      const w = 2 * x / taps
      const c = Math.sin(x) / x * (.42 + .5 * Math.cos(w) + .08 * Math.cos(2 * w))
      phases.push(c)
      sums[p - 1] = sums[p - 1]! + c
    }
  }
  for (let i = 0; i < phases.length; i++) phases[i] = phases[i]! / sums[i % 7]!
  function channel() {
    let pos = 0, tail = 0
    const delay = new Float64Array(taps * 2)
    // Include the current sample immediately. Fractional phases describe
    // the central interval (12 to 11 frames back for the meter).
    return (x: number, factor: PeakFactor = 4) => {
      // Even at 1×, drain both copies before resting. After that, the
      // next attack can start at any position with any phase count.
      if (x !== 0) tail = taps
      else if (tail === 0) return 0
      else tail--
      pos = pos ? pos - 1 : taps - 1
      delay[pos] = delay[pos + taps] = x
      const peak = Math.abs(x)
      if (factor === 1) return peak
      if (factor === 2) {
        let half = 0
        for (let j = 3, i = pos; j < phases.length; j += 7) half += phases[j]! * delay[i++]!
        return Math.max(peak, Math.abs(half))
      }
      let a = 0, b = 0, c = 0
      if (factor === 4) {
        for (let j = 0, i = pos; j < phases.length; j += 7) {
          const v = delay[i++]!
          a += phases[j + 1]! * v
          b += phases[j + 3]! * v
          c += phases[j + 5]! * v
        }
        return Math.max(peak, Math.abs(a), Math.abs(b), Math.abs(c))
      }
      let d = 0, e = 0, f = 0, g = 0
      for (let j = 0, i = pos; j < phases.length; j += 7) {
        const v = delay[i++]!
        a += phases[j]! * v
        b += phases[j + 1]! * v
        c += phases[j + 2]! * v
        d += phases[j + 3]! * v
        e += phases[j + 4]! * v
        f += phases[j + 5]! * v
        g += phases[j + 6]! * v
      }
      return Math.max(peak, Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d), Math.abs(e), Math.abs(f), Math.abs(g))
    }
  }
  return { channel, taps }
}

export type PeakFactor = 1 | 2 | 4 | 8
