/**
 * Reduced Jiles–Atherton magnetisation in normalized field units. The flux
 * follows a different minor loop on each reversal. One state per tape track.
 * The bias dial changes effective pinning and the reversible fraction. No
 * ultrasonic bias oscillator is mixed down into the audio band.
 */
export function oxide(rate: number) {
  // Keep the inner integration in locals and store the state once per
  // sample. Updating captured floats allocates in the oversampled loop.
  const state = { h: 0, m: 0, dc: 0, target: 0, slope: 1, c: .8, k: .3, g: 1 }
  let mix = 0, formulation = 0, amount = 0, first = true
  let pinning = .3, reversible = .8, multiplier = 1
  const ramp = 1 / (.008 * rate), smooth = -Math.expm1(-1 / (.014 * rate))
  const alpha = .003, pickup = -Math.expm1(-2 * Math.PI * 10 / rate)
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
      state.c = reversible
      state.k = pinning
      state.g = multiplier
    }
  }
  // L(q)/q for the Langevin equilibrium. The continued fraction through
  // 25, 1/(3 + q²/(5 + ...)), has a finite limit at zero. Evaluate its
  // two polynomials together and reuse the result in 3 L'(q).
  function ratio(q: number) {
    if (Math.abs(q) > 4) return (1 / Math.tanh(q) - 1 / q) / q
    const z = q * q
    const p = 2635284526875 + z * (210822762150 + z * (4714049340 + z * (38798760 + z * (116025 + z * 90))))
    const r = 7905853580625 + z * (1159525191825 + z * (41247931725 + z * (523783260 + z * (2552550 + z * (4095 + z)))))
    return p / r
  }
  function tick(x: number, reference: number) {
    if (mix !== amount) mix += Math.max(-ramp, Math.min(ramp, amount - mix))
    if (!mix) {
      state.h = state.m = state.dc = state.target = 0
      state.slope = 1
      return reference
    }
    state.c += (reversible - state.c) * smooth
    state.k += (pinning - state.k) * smooth
    state.g += (multiplier - state.g) * smooth
    const { c, k, g } = state
    let { h, m, target, slope } = state
    const next = Math.min(8, Math.max(-8, x * g))
    const step = next - h
    if (step) {
      // Integrate in field. Work in the direction of motion so a positive
      // gap always means domains can unpin. Bound the cost of an overload.
      const d = step < 0 ? -1 : 1, distance = Math.abs(step)
      const n = Math.min(32, Math.ceil(distance * 3))
      const u = distance / n, dh = step / n, free = 1 - c
      const midpoint = 1 / (k + .5 * u), coupling = alpha / free, decay = u / k
      for (let i = 0; i < n; i++) {
        h += dh
        const q = 3 * (h + alpha * m)
        const scaled = ratio(q)
        const end = q * scaled
        const D = 3 * (1 - end * end - 2 * scaled)
        const gap = d * (target - m)
        const diff = d * (end - target)
        // The effective field is H + αM. Carry the reversible feedback
        // through the step and predict pinning at the midpoint.
        const susceptibility = 1 / (1 - c * alpha * D)
        const mid = Math.max(0, gap + .5 * free * diff) * midpoint
        const delta = diff + alpha * D * susceptibility * (c * diff + u * mid)
        let irreversible = 0
        if (gap + free * delta > 0) {
          // Use a quadratic path between the two equilibrium values.
          // If starting on the wrong side, solve for the crossing first.
          const bend = .5 * u * (D - slope)
          let part = 1, rise = delta
          if (gap < 0) {
            const missing = -gap / free
            const tangent = delta - bend
            const root = Math.sqrt(Math.max(0, tangent * tangent + 4 * bend * missing))
            const jump = 2 * missing / (tangent + root)
            part = Math.max(0, 1 - jump)
            rise -= missing
          }
          const z = decay * part / (1 - coupling * mid)
          // Exponential relaxation for the moving fraction. The diagonal
          // [6/6] Padé form gives all three integrals over one denominator,
          // without subtracting nearly equal numbers on quiet passages.
          const z2 = z * z
          const odd = z * (332640 + z2 * (10080 + 42 * z2))
          const even = z2 * (75600 + z2 * (840 + z2)) + 665280
          const denom = 1 / (even + odd)
          const weight = 2 * odd
          const offset = 55440 + z2 * (756 + z2)
          const remainder = odd + z2 * offset
          const correction = z * offset
          irreversible = (Math.max(0, gap) * weight +
            free * (rise * remainder - 2 * bend * part * part * correction)) * denom
        }
        const increment = d * susceptibility * (c * diff + irreversible)
        m += increment
        target = end + alpha * D * increment
        slope = D
      }
      state.h = next
      state.m = m
      state.target = target
      state.slope = slope
    }
    // A playback head senses changing flux. Reject remanent DC before
    // wear can translate it into a click during a silent stretch.
    const flux = m / (g * c)
    state.dc += pickup * (flux - state.dc)
    return reference + mix * (flux - state.dc - reference)
  }
  function clear() {
    state.h = state.m = state.dc = state.target = 0
    state.slope = 1
    state.c = reversible
    state.k = pinning
    state.g = multiplier
    mix = amount
  }
  return { set, tick, clear, get magnetization() { return state.m }, get active() { return !!(mix || amount) } }
}
