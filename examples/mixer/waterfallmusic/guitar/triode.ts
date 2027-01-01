/**
 * One common-cathode stage at the INTERNAL sample rate. One instance per ear
 * and per physical stage. The same solver as the engine valve. Voltages, farads, amperes and ohms throughout.
 *
 * Koren's plate law (eq. 4, table 1), smooth positive grid current, cathode
 * bypass, interelectrode capacitances, coupling networks and a resistive
 * supply with a reservoir. Circuit values and tests in docs/audio/VALVES.md.
 */
export function triode(rate: number, recovery = 0) {
  // Shorten the grid return time by reducing the input coupling capacitance.
  // Recovery is a fraction. Zero keeps the original 22 nF circuit exactly.
  const fraction = Number.isFinite(recovery) ? Math.max(0, Math.min(1, recovery)) : 0
  const ci = 22e-9 * (4.7 / 22) ** fraction
  const B = 275,
    rs = 10000,
    rg = 1e6,
    rl = 470000
  const co = 33e-9,
    ck = 10e-6,
    cgk = 2.3e-12
  const slew = -Math.expm1(-1 / (0.008 * rate))
  const ramp = 1 / (0.006 * rate)
  let mu = 0,
    ex = 0,
    kg = 0,
    kp = 0,
    rp = 0
  let gi = 0,
    go = 0,
    gb = 0,
    gg = 0,
    gp = 0,
    inv = 0
  let aa = 0,
    bb = 0,
    dd = 0,
    ug = 0,
    vp = 0,
    bridge = 0,
    bTap = 0
  let u = 0,
    v = 0,
    cathode = 0,
    supply = B,
    inputCap = 0,
    outputCap = 0
  // Slightly damped trapezoidal integration. At theta = .5 a stiff
  // capacitor can alternate signs for many samples after overload.
  // Each history stores v + (1 - theta) * i / (rate * C). Keep u
  // and v separately for the next Newton step.
  const step = 1 / 0.501,
    frequency = step * rate
  let chargeU = 0,
    chargeV = 0
  let idleU = 0,
    idleV = 0,
    idleK = 0,
    idleSupply = B,
    gain = 1
  let scale = 1,
    target = 1,
    pad = 1
  let kind = 0,
    wanted = 0,
    amount = 0,
    first = true,
    quiet = true
  let bias = 1,
    sag = 0,
    newBias = 1,
    newSag = 0,
    until = 0
  // Reuse the exact currents and derivatives at the previous solution.
  // The next step usually starts at these same two voltages. A retune
  // or an overload estimate changes them and needs a fresh evaluation.
  let valid = false,
    heldGrid = 0,
    heldPlate = 0
  let heldGr = 0,
    heldGm = 0,
    heldGa = 0
  let last = 0,
    previousInput = 0,
    evaluations = 0
  const meter = { plate: 0, current: 0, grid: 0, supply: B, residual: 0, iterations: 0, faults: 0 }
  const leak = Math.exp(-1 / (0.12 * rate))
  function matrix(f: number) {
    valid = false
    const au = kind === 2
    mu = au ? 21.5 : 100
    ex = au ? 1.3 : 1.4
    kg = au ? 1180 : 1060
    kp = au ? 84 : 600
    rp = au ? 22000 : 100000
    const rk = (au ? 1200 : 1500) * bias,
      rb = (au ? 3300 : 18000) * sag
    const cb = au ? 22e-6 : 4.7e-6
    gi = (ci * f) / (1 + rs * ci * f)
    go = (co * f) / (1 + rl * co * f)
    bTap = (rb * cb * f) / (1 + rb * cb * f)
    gb = 1 / (rp + rb / (1 + rb * cb * f))
    gg = gi + 1 / rg
    gp = go + gb
    inv = 1 / (gg + gp + 1 / rk + ck * f)
    ug = cgk * f
    vp = (au ? 1e-12 : 0.9e-12) * f
    bridge = (au ? 2.2e-12 : 2.4e-12) * f
    aa = gg * (1 - gg * inv) + ug + bridge
    bb = -gg * gp * inv - bridge
    dd = gp * (1 - gp * inv) + vp + bridge
  }

  // Eliminate the common cathode potential from the three nodal equations.
  // Solve for grid-cathode and plate-cathode voltage with damped Newton steps.
  // Only commit charge after both KCL residuals are below tolerance.
  function solve(x: number, f: number) {
    const b0 = B + bTap * (supply - B)
    const g0 = gi * (x - inputCap),
      p0 = go * outputCap + gb * b0
    const k0 = (g0 + p0 + ck * f * cathode) * inv
    const rhsG = g0 - gg * k0 + ug * chargeU + bridge * (chargeU - chargeV)
    const rhsP = p0 - gp * k0 + vp * chargeV + bridge * (chargeV - chargeU)
    let a = u,
      b = v
    // After overload the previous grid voltage can be on the other
    // side of the conduction knee. Start there with the passive circuit
    // and a piecewise-linear grid. Newton still solves both full laws.
    if (f && Math.abs(rhsG - bb * b - aa * a - Math.max(0, a) / 2000) > aa * 0.5) {
      valid = false
      const passive = rhsG * dd - bb * rhsP
      a = passive / ((aa + (passive > 0 ? 1 / 2000 : 0)) * dd - bb * bb)
      const upper = (rhsP - bb * a) / dd
      // A conducting grid can pull the plate close to the cathode.
      // Start within 1 V in that case. With no plate current the passive
      // plate voltage is the upper bound.
      b = a > 0.5 ? Math.min(upper, 1) : upper
      a = (rhsG - bb * b) / (aa + (rhsG > bb * b ? 1 / 2000 : 0))
    }
    for (let i = 0; i < 24; i++) {
      let ig = 0,
        gr = 0,
        ip = 0,
        gm = 0,
        ga = 0
      if (!i && valid) {
        ig = heldGrid
        gr = heldGr
        ip = heldPlate
        gm = heldGm
        ga = heldGa
      } else {
        const z = a / 0.045
        if (z > 30) {
          ig = a / 2000
          gr = 1 / 2000
        } else if (z >= -30) {
          const e = Math.exp(z)
          ig = (0.045 / 2000) * Math.log1p(e)
          gr = e / (2000 * (1 + e))
        }
        if (b > 0) {
          const w = 1 / Math.sqrt(300 + b * b)
          const t = kp * (1 / mu + a * w)
          const e = t > 30 ? 0 : Math.exp(t)
          const h = (t > 30 ? t : Math.log1p(e)) / kp
          const sig = t > 30 ? 1 : e / (1 + e)
          const field = b * h
          ip = (2 / kg) * field ** ex
          const slope = field > 1e-30 ? (ex * ip) / field : 0
          gm = slope * b * sig * w
          ga = slope * (h - sig * a * b * b * w * w * w)
        }
      }
      const fg = aa * a + bb * b + ig - rhsG,
        fp = bb * a + dd * b + ip - rhsP
      const err = Math.max(Math.abs(fg), Math.abs(fp))
      if (err < (f ? 2e-11 : 5e-15)) {
        u = a
        v = b
        const k = k0 - (gg * u + gp * v) * inv
        const grid = u + k,
          plate = v + k
        const rail = plate + rp * gb * (b0 - plate)
        meter.plate = plate
        meter.supply = rail
        meter.current = ip
        heldGrid = ig
        if (!f) {
          cathode = k
          supply = rail
          gain = ((gm / (ga + 1 / rp + 1 / rl)) * rg) / (rg + rs)
          return 0
        }
        valid = true
        evaluations = i + 1
        heldGr = gr
        heldPlate = ip
        heldGm = gm
        heldGa = ga
        meter.iterations = Math.max(meter.iterations, i)
        meter.residual = Math.max(meter.residual, err)
        meter.grid = Math.max(ig, meter.grid * leak)
        // Advance only after the current balance converges. The series
        // networks include the driver and the output load.
        chargeU += step * (u - chargeU)
        chargeV += step * (v - chargeV)
        cathode += step * (k - cathode)
        supply = bTap ? supply + step * (rail - supply) : B
        previousInput = inputCap
        inputCap += (step * (x - grid - inputCap)) / (1 + rs * ci * f)
        const out = rl * go * (plate - outputCap)
        outputCap += (step * (plate - outputCap)) / (1 + rl * co * f)
        last = -out
        return last
      }
      const ag = aa + gr,
        ap = bb + gm,
        d = dd + ga
      const det = ag * d - bb * ap
      const du = (d * fg - bb * fp) / det,
        dv = (ag * fp - ap * fg) / det
      const damp = Math.max(1, Math.abs(dv) / 100, a < 0 && du < a - 0.6 ? -du / (0.6 - a) : 1)
      a -= du / damp
      b -= b > 0.1 ? Math.min(dv / damp, 0.85 * b) : dv / damp
    }
    // Preserve the last converged state on a rejected sample. A malformed
    // frame must never poison the remaining audio graph.
    meter.faults++
    return last
  }

  function level() {
    pad = Math.sqrt(1 + ((0.18 * scale) / idleK) ** 2) / (scale * gain)
  }
  function tune(reset: boolean) {
    // Moving a resistance also moves the DC operating point. Carry the AC
    // component of each charge across that change instead of making a click.
    const du = reset ? 0 : u - idleU,
      dv = reset ? 0 : v - idleV
    const hu = reset ? 0 : chargeU - idleU,
      hv = reset ? 0 : chargeV - idleV
    const dk = reset ? 0 : cathode - idleK,
      db = reset ? 0 : supply - idleSupply
    const di = reset ? 0 : inputCap + idleU + idleK
    const dout = reset ? 0 : outputCap - idleV - idleK
    matrix(0)
    u = kind === 2 ? -5 : -1.5
    v = 155
    solve(0, 0)
    idleU = u
    idleV = v
    idleK = cathode
    idleSupply = supply
    inputCap = -u - cathode + di
    outputCap = v + cathode + dout
    chargeU = u + hu
    chargeV = v + hv
    u += du
    v += dv
    cathode += dk
    supply += db
    matrix(frequency)
    level()
  }
  function switchTo() {
    kind = wanted
    scale = target
    bias = newBias
    sag = newSag
    quiet = true
    evaluations = 0
    meter.grid = last = until = 0
    if (kind) tune(true)
  }
  /** 0 returns the caller's reference. 1 is 12AX7, 2 is 12AU7.
   * Bias is a multiplier of the cathode resistor. Sag is a fraction. */
  function set(model: number, driveDb: number, resistance: number, reservoir: number) {
    // Ignore a malformed edit as a unit, before changing any ramp targets.
    if (
      !Number.isFinite(model) ||
      !Number.isFinite(driveDb) ||
      !Number.isFinite(resistance) ||
      !Number.isFinite(reservoir)
    )
      return
    wanted = model >= 1.5 ? 2 : model >= 0.5 ? 1 : 0
    newBias = Math.min(2, Math.max(0.5, resistance))
    newSag = Math.min(1, Math.max(0, reservoir))
    target = 1.2 * 10 ** (Math.max(0, Math.min(36, driveDb)) / 20)
    if (first || (!kind && wanted)) {
      switchTo()
      amount = first && kind ? 1 : 0
    }
    first = false
  }
  function tick(x: number, reference = x) {
    if (!kind) return Number.isFinite(reference) ? reference : 0
    if (!Number.isFinite(x)) {
      meter.faults++
      const wet = pad * last
      return amount < 1 && Number.isFinite(reference) ? reference + amount * (wet - reference) : wet
    }
    if (!Number.isFinite(reference)) reference = x
    if (wanted !== kind) {
      amount = Math.max(0, amount - ramp)
      if (!amount) {
        switchTo()
        return reference
      }
    } else if (amount < 1) amount = Math.min(1, amount + ramp)
    if (scale !== target) {
      scale = Math.abs(target - scale) < 1e-7 ? target : scale + (target - scale) * slew
      level()
    }
    if ((bias !== newBias || sag !== newSag) && --until <= 0) {
      until = 32
      const k = -Math.expm1(-until / (0.025 * rate))
      bias = Math.abs(newBias - bias) < 1e-5 ? newBias : bias + k * (newBias - bias)
      sag = Math.abs(newSag - sag) < 1e-5 ? newSag : sag + k * (newSag - sag)
      tune(false)
    }
    if (quiet && !x) return (1 - amount) * reference
    quiet = false
    const out = pad * solve(scale * Math.min(8, Math.max(-8, x)), frequency)
    return amount === 1 ? out : reference + amount * (out - reference)
  }
  function clear() {
    switchTo()
    amount = kind ? 1 : 0
  }
  // Last accepted socket state, in SI units. The integration history is a
  // prediction. Interpolate the two histories to recover the actual capacitor
  // voltage. At idle there is no extrapolation or audio iteration.
  function inspect() {
    if (!kind) return
    const inputVoltage = evaluations ? previousInput + (inputCap - previousInput) / step : inputCap
    return {
      gridCathode: u,
      plateCathode: v,
      cathode: meter.plate - v,
      gridCurrent: heldGrid,
      inputVoltage,
      inputCharge: ci * inputVoltage,
      inputCapacitance: ci,
      iterations: evaluations,
    }
  }
  // Inspect only on request, outside the sample loop. A stereo socket
  // reports its louder grid peak (mA), mean B+ (V) and drop from bias (V).
  function probe(other: typeof meter, row: Float32Array, offset = 0) {
    if (!kind) return row.fill(0, offset, offset + 4)
    const rail = 0.5 * (meter.supply + other.supply)
    row[offset] = kind
    row[offset + 1] = 1000 * Math.max(meter.grid, other.grid)
    row[offset + 2] = rail
    row[offset + 3] = idleSupply - rail
    return row
  }
  return {
    set,
    tick,
    clear,
    meter,
    probe,
    inspect,
    get active() {
      return !!kind
    },
  }
}
