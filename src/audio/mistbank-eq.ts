/** Stereo state-variable EQ. Interpolate the positive integrator gain and
 * damping, then form the bell or shelf from the same low and band outputs.
 * Shape changes never reset the two integrator histories. */
export function mistbankEQ(rate: number) {
  const band = new Float64Array(2), low = new Float64Array(2)
  let g = 0, k = 0, dry = 1, mid = 0, bass = 0
  let tg = 0, tk = 0, td = 1, tm = 0, tb = 0
  let first = true, remaining = 0
  const fade = Math.round(.014 * rate)
  function tune(type: number, db: number, hz: number, octaves: number) {
    const a = 10 ** (db / 40)
    const shape = Math.round(type)
    const frequency = Math.tan(Math.PI * Math.min(.47, hz / rate))
    const width = 2 ** (.5 * octaves)
    const shelf = Math.SQRT2 + .56 * (octaves - .5)
    if (shape === 1) {
      tg = frequency
      tk = (width - 1 / width) / a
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
    remaining = first ? 1 : fade
    first = false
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
