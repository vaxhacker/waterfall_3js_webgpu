/**
 * Reduced Jiles–Atherton magnetisation in normalized field units. The flux
 * follows a different minor loop on each reversal. One state per tape track.
 * The bias dial changes effective pinning and the reversible fraction. No
 * ultrasonic bias oscillator is mixed down into the audio band.
 */
export function oxide(rate: number) {
  let h = 0, m = 0, mix = 0, formulation = 0, amount = 0, first = true
  let pinning = .3, reversible = .8, multiplier = 1, c = .8, k = .3, g = 1
  const ramp = 1 / (.008 * rate), smooth = -Math.expm1(-1 / (.014 * rate))
  const alpha = .003, pickup = -Math.expm1(-2 * Math.PI * 10 / rate)
  let dc = 0
  function set(stock: number, bias: number, depth: number) {
    formulation = Math.round(stock)
    amount = formulation && depth > 0 ? Math.min(1, depth * 5) : 0
    if (formulation) {
      const ferric = formulation === 1
      pinning = (ferric ? .32 : .21) * (1 - .26 * bias)
      reversible = (ferric ? .69 : .78) + .08 * bias
      multiplier = .35 + (ferric ? 8 : 5.6) * depth * depth
    }
    if (first) {
      first = false
      mix = amount
      c = reversible
      k = pinning
      g = multiplier
    }
  }
  function curve(x: number) {
    // Langevin function. The expansion avoids cancellation near zero.
    return Math.abs(x) < .04 ? x * (1 / 3 + x * x * (-1 / 45 + x * x * (2 / 945))) : 1 / Math.tanh(x) - 1 / x
  }
  function tick(x: number, reference: number) {
    if (mix !== amount) mix += Math.max(-ramp, Math.min(ramp, amount - mix))
    if (!mix) {
      h = m = dc = 0
      return reference
    }
    c += (reversible - c) * smooth
    k += (pinning - k) * smooth
    g += (multiplier - g) * smooth
    const next = Math.min(8, Math.max(-8, x * g))
    const step = next - h
    if (step) {
      // Integrate in field rather than time. Split large steps so the
      // anhysteretic target is nearly linear during each exponential step.
      const n = Math.min(32, Math.ceil(Math.abs(step) * 4))
      const dh = step / n
      let target = curve(3 * (h + alpha * m))
      for (let i = 0; i < n; i++) {
        h += dh
        const end = curve(3 * (h + alpha * m))
        const diff = end - target
        const gap = target - m
        const signed = dh > 0 ? gap : -gap
        if (signed < 0 && (gap + (1 - c) * diff) * dh <= 0) {
          // Moving away from the equilibrium curve, only reversible motion.
          m += c * diff
        } else {
          // If the path crosses the curve only the remaining field travels
          // in the direction of irreversible motion.
          const part = signed >= 0 ? 1 : Math.max(0, 1 + gap / ((1 - c) * diff))
          const width = k - alpha * Math.max(0, signed) / (1 - c)
          const z = Math.abs(dh) * part / width
          const rise = -Math.expm1(-z)
          m = end - (signed >= 0 ? gap * (1 - rise) : 0) - (1 - c) * diff * part * (z ? rise / z : 1)
        }
        target = end
      }
      h = next
    }
    // A playback head senses changing flux. Reject remanent DC before
    // wear can translate it into a click during a silent stretch.
    const flux = m / (g * c)
    dc += pickup * (flux - dc)
    return reference + mix * (flux - dc - reference)
  }
  return { set, tick, get magnetization() { return m }, get active() { return !!(mix || amount) } }
}
