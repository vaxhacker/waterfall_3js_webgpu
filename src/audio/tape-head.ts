/** Reproduce head in spatial units. A recorded sinusoid travels v/f µm
 * per cycle. The same head therefore behaves differently at every speed.
 * This module owns only the geometry so a bench, recorder or echo can
 * reuse it without taking a dependency on the settings catalog. */
export function tapeHead(rate: number) {
  // Sample the physical response at 33 frequencies. A 33-tap symmetric
  // kernel retains the first 16 cosine terms. Evaluate the cosines once
  // and use symmetry to halve the cost of each playback sample.
  const radius = 16, bins = 32
  const basis = new Float64Array((radius + 1) * (bins + 1))
  for (let j = 0; j <= radius; j++) for (let i = 0; i <= bins; i++) {
    basis[j * (bins + 1) + i] = Math.cos(Math.PI * i * j / bins) *
      (i && i !== bins ? 1 : .5) * (.54 + .46 * Math.cos(Math.PI * j / radius)) / bins
  }
  const target = new Float64Array(radius + 1), response = new Float64Array(bins + 1)
  const hz = rate / (2 * bins)
  const cache = new Float64Array(7)
  let settled = false, skew = 0
  function sinc(x: number) { return x ? Math.sin(x) / x : 1 }
  function loss(k: number, gap: number, spacing: number, depth: number) {
    // Average a decaying field over the entire magnetic layer. expm1
    // preserves precision as wavelength tends to infinity at low pitch.
    const z = k * depth
    return sinc(.5 * k * gap) * Math.exp(-spacing * k) * (z ? -Math.expm1(-z) / z : 1)
  }
  function tune(ips: number, gap: number, spacing: number, depth: number,
    width: number, minutes: number, aligned: boolean) {
    if (settled && cache[0] === ips && cache[1] === gap && cache[2] === spacing &&
      cache[3] === depth && cache[4] === width && cache[5] === minutes && cache[6] === +aligned) return
    cache[0] = ips
    cache[1] = gap
    cache[2] = spacing
    cache[3] = depth
    cache[4] = width
    cache[5] = minutes
    cache[6] = +aligned
    const speed = ips * 25400
    const tilt = Math.tan(minutes * Math.PI / 10800)
    // Use the projected track width for cancellation within a track.
    // Adjacent centers are assumed to be one width plus a 0.5 mm guard.
    const aperture = 1000 * width * tilt
    skew = (width + .5) * 1000 * tilt * rate / speed
    for (let i = 0; i <= bins; i++) {
      const k = 2 * Math.PI * hz * i / speed
      // The reference response already includes nominal alignment.
      // Divide out just the nominal shape and bound the boost near nulls.
      const reference = aligned ? Math.max(.125, loss(k, 3, .2, 11)) : 1
      response[i] = Math.min(3, loss(k, gap, spacing, depth) / reference) * sinc(.5 * k * aperture)
    }
    for (let j = 0; j <= radius; j++) {
      let sum = 0
      for (let i = 0; i <= bins; i++) sum += basis[j * (bins + 1) + i]! * response[i]!
      target[j] = sum
    }
    settled = true
  }
  function channel() {
    const history = new Float64Array(64), weights = new Float64Array(radius + 1)
    const follow = -Math.expm1(-1 / (.01 * rate))
    let p = 0, first = true
    function tick(x: number) {
      if (first) { weights.set(target); first = false }
      history[p] = x
      const center = p - radius
      p = (p + 1) & 63
      let sum = 0
      for (let j = 0; j <= radius; j++) {
        const w = weights[j]! + follow * (target[j]! - weights[j]!)
        weights[j] = w
        sum += w * (history[(center - j) & 63]! + (j ? history[(center + j) & 63]! : 0))
      }
      return sum
    }
    function clear() { history.fill(0); first = true }
    return { tick, clear }
  }
  return { tune, channel, delay: radius, get skew() { return skew } }
}
