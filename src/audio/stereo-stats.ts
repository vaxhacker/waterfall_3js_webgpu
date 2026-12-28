export function stereoStats(left: Float32Array, right: Float32Array, start = 0) {
  let peakL = 0, peakR = 0, ll = 0, rr = 0, lr = 0
  for (let i = start; i < left.length; i++) {
    const l = left[i]!, r = right[i]!
    peakL = Math.max(peakL, Math.abs(l))
    peakR = Math.max(peakR, Math.abs(r))
    ll += l * l
    rr += r * r
    lr += l * r
  }
  const frames = left.length - start
  return {
    peakL, peakR, peak: Math.max(peakL, peakR),
    // Opposite unit sines give zero in a mono sum but √((.5 + .5)/2) ≈ .707 here.
    // Silencing one side brings this stereo RMS down to .5.
    rms: Math.sqrt((ll + rr) / (2 * frames)),
    // The same sums give the power of (L + R)/2 and (L − R)/2.
    // At a perfect null rounding can put the result just below zero.
    midRms: Math.sqrt(Math.max(0, ll + rr + 2 * lr) / (4 * frames)),
    sideRms: Math.sqrt(Math.max(0, ll + rr - 2 * lr) / (4 * frames)),
    // Dividing by the two channel norms gives +1 for identical signals and -1 for
    // inverted copies. If either side is silent the angle is undefined. A displayed
    // zero would suggest two uncorrelated signals.
    correlation: ll && rr ? Math.max(-1, Math.min(1, lr / Math.sqrt(ll * rr))) : undefined,
  }
}
