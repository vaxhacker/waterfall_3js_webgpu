/** Stereo state-variable EQ. Interpolate the positive integrator gain and
 * damping, then form the bell or shelf from the same low and band outputs.
 * Shape changes never reset the two integrator histories. */
export function mistbankEQ(rate: number) {
  const band = new Float64Array(2), low = new Float64Array(2)
  let g = 0, k = 0, dry = 1, mid = 0, bass = 0
  let tg = 0, tk = 0, td = 1, tm = 0, tb = 0
  let targetShape = -1, targetDb = 0, targetCenter = 0, targetOctaves = 0, remaining = 0
  const fade = Math.round(.014 * rate)
  let lastCenter = 0, lastOctaves = 0, damping = 0
  function bellDamping(center: number, frequency: number, octaves: number) {
    if (center === lastCenter && octaves === lastOctaves) return damping
    // At half the boost or cut in dB, the two prewarped frequencies
    // multiply to tan(center)². Solve for a *digital* lower edge x with
    // upper edge ratio*x below Nyquist. The edges can be asymmetric
    // around the peak, especially near the existing .47 * rate limit.
    const ratio = 2 ** octaves
    let lo = center / ratio, hi = Math.min(center, .5 * Math.PI / ratio)
    for (let i = 0; i < 24; i++) {
      const x = (lo + hi) * .5
      if (Math.tan(x) * Math.tan(ratio * x) < frequency * frequency) lo = x
      else hi = x
    }
    const width = frequency / Math.tan((lo + hi) * .5)
    damping = width - 1 / width
    lastCenter = center
    lastOctaves = octaves
    return damping
  }
  function tune(type: number, db: number, hz: number, octaves: number) {
    const shape = Math.round(type)
    const center = Math.PI * Math.min(.47, hz / rate)
    // Each control message carries both EQs. An unrelated edit must let
    // an existing glide finish on its original sample.
    if (shape === targetShape && db === targetDb && center === targetCenter && octaves === targetOctaves) return
    remaining = targetShape < 0 ? 1 : fade
    targetShape = shape
    targetDb = db
    targetCenter = center
    targetOctaves = octaves
    const a = 10 ** (db / 40)
    const frequency = Math.tan(center)
    const shelf = Math.SQRT2 + .56 * (octaves - .5)
    if (shape === 1) {
      tg = frequency
      tk = bellDamping(center, frequency, octaves) / a
      td = 1
      tm = tk * (a * a - 1)
      tb = 0
    } else if (shape === 0) {
      tg = frequency / Math.sqrt(a)
      tk = shelf
      td = 1
      tm = tk * (a - 1)
      tb = a * a - 1
    } else {
      tg = frequency * Math.sqrt(a)
      tk = shelf
      td = a * a
      tm = tk * a * (1 - a)
      tb = 1 - a * a
    }
  }
  function filter(i: number, input: number, inv: number) {
    const v = (band[i]! + g * (input - low[i]!)) * inv
    const u = low[i]! + g * v
    band[i] = 2 * v - band[i]!
    low[i] = 2 * u - low[i]!
    return dry * input + mid * v + bass * u
  }
  const pair = { l: 0, r: 0 }
  function tick(x: number, y: number) {
    if (remaining) {
      g += (tg - g) / remaining
      k += (tk - k) / remaining
      dry += (td - dry) / remaining
      mid += (tm - mid) / remaining
      bass += (tb - bass) / remaining
      remaining--
    }
    const inv = 1 / (1 + g * (g + k))
    pair.l = filter(0, x, inv)
    pair.r = filter(1, y, inv)
    return pair
  }
  return { tune, tick }
}
