import type { TubeCircuit } from '@waterfallmusic/sdk/guitar/tubes'

/**
 * Two RC-coupled common-cathode stages, in volts and amperes. Both plates
 * draw from one reservoir. As the second grid conducts it loads the first
 * plate through the actual divider, before either plate is level matched.
 * The Studio triode has a fixed termination, so use its Koren plate law
 * here with a different load line. Own the capacitor state per channel.
 */
export function cascade(
  rate: number,
  family: number,
  valve: number,
  gainDb: number,
  cathode: number,
  sag: number,
  amount: number,
  recovery = 0,
  direct = false,
) {
  const au = valve === 1
  const invMu = 1 / (au ? 21.5 : 100),
    kp = au ? 84 : 600,
    scale = 2 / (au ? 1180 : 1060),
    ex = au ? 1.3 : 1.4
  const rp = au ? 22000 : 100000,
    rk = (au ? 1200 : 1500) * cathode
  const feed = (au ? 1650 : 9000) * sag
  const reservoir = 1 / (1 + feed * rate * (au ? 44e-6 : 9.4e-6))
  const bypassA = 1 / (1 + rk * rate * [25e-6, 25e-6, 22e-6, 680e-9][family]!)
  const bypassB = 1 / (1 + rk * rate * [25e-6, 25e-6, 1.5e-6, 680e-9][family]!)
  const drive = 1.2 * 10 ** (gainDb / 20)

  // Positive plate current and its local slopes. See src/audio/triode.ts.
  // The grid slope only sets the Miller capacitances at idle.
  const slopes = { gm: 0, ga: 0 }
  function plateCurrent(grid: number, plate: number, atIdle = false) {
    const w = 1 / Math.sqrt(300 + plate * plate)
    const t = kp * (invMu + grid * w)
    const e = t > 30 ? 0 : Math.exp(t)
    const h = (t > 30 ? t : Math.log1p(e)) / kp
    const s = t > 30 ? 1 : e / (1 + e)
    const field = plate * h
    const current = scale * field ** ex
    const slope = field > 1e-30 ? (ex * current) / field : 0
    if (atIdle) slopes.gm = slope * plate * s * w
    slopes.ga = slope * (h - s * grid * plate * plate * w * w * w)
    return current
  }

  // At idle the coupling capacitors are open and the halves draw equal
  // current. Start with those charges so the first sample has no supply pop.
  let lo = 0,
    hi = 275 / (2 * feed + rp + rk)
  for (let i = 0; i < 44; i++) {
    const dc = (lo + hi) / 2
    if (plateCurrent(-dc * rk, 275 - dc * (2 * feed + rp + rk), true) > dc) lo = dc
    else hi = dc
  }
  const idleRail = 275 - 2 * feed * lo,
    idleCathode = rk * lo,
    idlePlate = idleRail - rp * lo

  // Backward Euler companion resistances for each RC branch. Estimate
  // the two Miller capacitances from the loaded gains at the bias point.
  const pot = [1e6, 1e6, 500000, 470000][family]!
  const tap = 0.018 + amount * [0.115, 0.055, 0.085, 0.14][family]!
  const top = pot * (1 - tap),
    bottom = pot * tap
  const load = 470000
  const gainA = slopes.gm / (slopes.ga + 1 / rp + 1 / pot),
    gainB = slopes.gm / (slopes.ga + 1 / rp + 1 / load)
  const miller = (gain: number) => rate * (2.3e-12 + (1 + gain) * (au ? 2.2e-12 : 2.4e-12))
  const ma = miller(gainA),
    mb = miller(gainB)
  // Direct shorts only the series input capacitor. Its zero companion
  // resistance also keeps the stored drop at zero, so Recovery has no
  // effect. The 34 kΩ source, grid leak, Miller shunt and V2 link remain.
  const normalized = Number.isFinite(recovery) ? Math.max(0, Math.min(1, recovery)) : 0
  const inputC = 22e-9 * (4.7 / 22) ** normalized
  const source = 34000,
    inputZ = direct ? 0 : 1 / (inputC * rate),
    inputR = source + inputZ
  const firstR = 1 / (1 / inputR + 1 / 1e6 + ma)
  const couplingZ = 1 / (rate * [100e-9, 47e-9, 2.2e-9, 2.2e-9][family]!)
  const brightG = rate * [0, 47e-12, 100e-12, 220e-12][family]!
  const upper = 1 / (1 / top + brightG),
    lower = 1 / (1 / bottom + mb)
  const divider = upper + couplingZ + lower,
    fraction = lower / divider
  const secondR = lower * (1 - fraction)
  const outputZ = 1 / (rate * 33e-9),
    outputR = load + outputZ
  const ra = 1 / (1 / rp + 1 / divider),
    rb = 1 / (1 / rp + 1 / outputR)
  const linear = (drive * gainA * tap * gainB) / (1 + source / 1e6)
  const pad = Math.hypot(1 / linear, 0.18 / Math.min(idleRail - idlePlate, idlePlate - idleCathode))
  const outputScale = pad * load
  const gridRA = firstR + 2000,
    gridRB = secondR + 2000
  const reflected = (fraction * fraction) / gridRB
  const brightFactor = upper * brightG,
    historyFactor = mb * lower

  // Solve Vpk + Rth * (Ip + reflected grid current) = open-circuit Vpk.
  // The next grid sees a fraction of the plate swing. Its 2 kΩ conducting
  // branch reflects that fraction of its current back through the divider.
  function solve(grid: number, open: number, r: number, last: number, knee: number, slope: number) {
    // Below cutoff only the reflected branch can still draw current.
    if (open <= knee && open <= 0) return open
    if (open <= r * slope * Math.max(0, -knee)) return (open + r * slope * knee) / (1 + r * slope)
    let left = 0,
      right = open,
      v = Math.min(open, Math.max(0, last))
    for (let i = 0; i < 24; i++) {
      const error = v + r * (plateCurrent(grid, v) + slope * Math.max(0, v - knee)) - open
      if (Math.abs(error) < 1e-7) break
      if (error < 0) left = v
      else right = v
      const next = v - error / (1 + r * (slopes.ga + (v > knee ? slope : 0)))
      v = next >= left && next <= right ? next : (left + right) / 2
    }
    return v
  }

  // Keep the two stages' changing voltages together for this channel.
  const state = {
    rail: idleRail,
    ka: idleCathode,
    kb: idleCathode,
    pa: idlePlate,
    pb: idlePlate,
    coupling: idlePlate,
    output: idlePlate,
    input: 0,
    bright: 0,
    gridA: 0,
    gridB: 0,
    quiet: true,
  }
  function tick(x: number) {
    // The cascade can also be driven directly, outside the Amp filter.
    if (!Number.isFinite(Math.fround(x)) || (state.quiet && !x)) return 0
    state.quiet = false
    const { ka, kb, rail } = state
    const sourceV = drive * x - state.input
    const first = firstR * (sourceV / inputR + ma * state.gridA)
    const igA = Math.max(0, first - ka) / gridRA
    state.gridA = first - firstR * igA
    state.input += (inputZ * (sourceV - state.gridA)) / inputR

    const history = historyFactor * state.gridB
    const bypass = brightFactor * state.bright
    const offset = state.coupling + bypass + history
    const supply = rail / rp
    const openA = ra * (supply + offset / divider) - ka
    const knee = offset + (kb - history) / fraction - ka
    state.pa = ka + solve(state.gridA - ka, openA, ra, state.pa - ka, knee, reflected)
    const second = history + fraction * (state.pa - offset)
    const igB = Math.max(0, second - kb) / gridRB
    state.gridB = second - secondR * igB
    const link = (state.pa - offset) / divider + fraction * igB
    state.coupling += couplingZ * link
    state.bright = bypass + upper * link

    const openB = rb * (supply + state.output / outputR) - kb
    state.pb = kb + solve(state.gridB - kb, openB, rb, state.pb - kb, 0, 0)
    const out = (state.pb - state.output) / outputR
    state.output += outputZ * out

    // Hold the slow cathode and rail voltages for this oversampled step.
    // Their next values follow the actual plate, grid and load currents.
    const ia = (rail - state.pa) / rp,
      ib = (rail - state.pb) / rp
    state.ka += bypassA * (rk * (ia - link + igA) - ka)
    state.kb += bypassB * (rk * (ib - out + igB) - kb)
    state.rail += reservoir * (275 - feed * (ia + ib) - rail)
    return outputScale * out
  }
  /** The same circuit for the WebAssembly kernel. Divisors go in as factors. */
  function circuit(): TubeCircuit | undefined {
    // The kernel starts silent. A previously driven socket can still
    // have a tail, so let its current solver finish it.
    if (!state.quiet) return
    const { rail, ka, kb, pa, pb, coupling, output, input, bright, gridA, gridB } = state
    return {
      kernel: 'cascade',
      fixed: [
        kp,
        invMu,
        scale,
        ex,
        1 / rp,
        rk,
        feed,
        reservoir,
        bypassA,
        bypassB,
        drive,
        inputZ,
        1 / inputR,
        firstR,
        1 / gridRA,
        ma,
        historyFactor,
        brightFactor,
        ra,
        rb,
        1 / divider,
        fraction,
        1 / fraction,
        secondR,
        1 / gridRB,
        reflected,
        couplingZ,
        upper,
        1 / outputR,
        outputZ,
        outputScale,
        ra * reflected,
      ],
      rest: [rail, ka, kb, pa, pb, coupling, output, input, bright, gridA, gridB],
    }
  }
  return { tick, circuit }
}
