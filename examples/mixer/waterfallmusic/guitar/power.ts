// 6V6GT/G, 6L6-GC, EL84 and EL34. Electrode voltages and idle
// currents are per tube. The primary impedance and power are for a pair.
// See docs/audio/POWER-TUBES.md for the fits. Only the reactive circuit
// uses the last two columns (effective gm in siemens and screen capture).
const operatingPoints = [
  [285, 285, 19, 0.035, 0.002, 8000, 14, 0.0036, 21, 470, 0.00396, 0.963],
  [450, 400, 37, 0.058, 0.0028, 5600, 55, 0.0057, 16, 470, 0.00526, 0.738],
  [300, 300, 10.4, 0.036, 0.004, 8000, 17, 0.01, 13, 330, 0.01059, 0.819],
  // biome-ignore lint/suspicious/noApproximativeNumericConstant: 0.434 is the fitted EL34 capture fraction.
  [420, 416.2, 38, 0.03, 0.0044, 3400, 55, 0.0075, 29, 1000, 0.00698, 0.434],
] as const
const points = operatingPoints.map(
  ([plate, screen, bias, ia, ig, raa, watts, referenceGm, knee, rg, gm, capture]) => {
    const base = (ig / ia) * (1 + knee / screen)
    return Object.freeze({
      plate,
      screen,
      bias,
      ia,
      ig,
      raa,
      watts,
      referenceGm,
      knee,
      rg,
      gm,
      capture,
      base,
    })
  },
)

export function powerSpec(tube: number) {
  const point = points[tube]
  if (!point) throw new RangeError('Unknown output tube')
  return point
}

// Family-specific supply impedance, reservoir and cathode bypass capacitance.
// The selected output tubes can change without changing the rest of the amp.
const supplies = [
  Object.freeze({ rs: 270, reservoir: 16e-6, bypass: 25e-6 }),
  Object.freeze({ rs: 85, reservoir: 70e-6, bypass: 0 }),
  Object.freeze({ rs: 180, reservoir: 32e-6, bypass: 220e-6 }),
  Object.freeze({ rs: 95, reservoir: 50e-6, bypass: 0 }),
]

export function supplySpec(family: number) {
  const supply = supplies[family]
  if (!supply) throw new RangeError('Unknown output supply')
  return supply
}

/** Screen current in amperes for one output tube in the reactive circuit.
 * Potential is the grid-driven current before the plate knee. Actual is
 * the solved plate current. Voltages are relative to the cathode.
 */
export function screenCurrent(
  tube: number,
  potential: number,
  actual: number,
  plateVoltage: number,
  screenVoltage: number,
): number {
  if (!(potential > 0 && screenVoltage > 0)) return 0
  const { base, knee, capture } = powerSpec(tube)
  // Normalize the screen branch to the idle current. As the plate falls
  // below the knee, g2 collects part of the missing plate current. The
  // fraction stays bounded even when flyback pins a plate to zero volts.
  const normal = base * potential * (screenVoltage / (screenVoltage + knee))
  const diverted = Math.max(0, potential - Math.max(0, actual))
  const share = screenVoltage / (screenVoltage + Math.max(0, plateVoltage) + knee)
  return normal + capture * share * diverted
}

/** Matched push-pull output pair, one instance per channel at the internal rate.
 * The transformer and speaker follow this stage. A tube change selects a
 * corresponding bias point, supply and primary tap, independent of the preamp.
 */
export function powerPair(rate: number, family: number, tube: number) {
  const { plate, screen, bias, ia, ig, raa, watts, referenceGm: gm, knee, rg } = powerSpec(tube)
  const { rs, reservoir, bypass } = supplySpec(family)
  const idle = 2 * (ia + ig)
  const rk = bypass ? bias / idle : 0
  const charge = -Math.expm1(-1 / (rate * rs * reservoir))
  const decouple = -Math.expm1(-1 / (rate * rg * 8e-6))
  const selfBias = bypass ? -Math.expm1(-1 / (rate * rk * bypass)) : 0
  const halfLoad = raa / 4
  const nominal = Math.sqrt(0.5 * watts * raa)
  const overdrive = (1.5 * ia) / gm
  const screenGrid = (bias + overdrive) / screen
  const screenRatio = ig / ia
  let supplyDrop = 0,
    screenDrop = 0,
    cathode = 0,
    previous = 0

  // Three-halves space-charge law calibrated to the idle point and slope.
  function current(grid: number) {
    const h = Math.max(0, 1 + grid / overdrive)
    return ia * h * Math.sqrt(h)
  }
  function tick(drive: number, loadCurrent: number) {
    // Direct SDK callers supply the previous speaker current. Reject a
    // damaged value before it can persist in the supply reservoir.
    if (!Number.isFinite(Math.fround(drive)) || !Number.isFinite(Math.fround(loadCurrent))) return 0
    // Equal and opposite phase-inverter signals. Conduction at the positive
    // grid limits further swing. Either side can enter cutoff independently.
    const input = Math.abs(drive) * 0.82 * bias
    const onset = bias + cathode - 1
    const excess = Math.max(0, input - onset)
    const shift = cathode + (supplyDrop + screenDrop + cathode) * screenGrid
    const hot = current(Math.min(input, onset) + (2 * excess) / (2 + excess) - shift)
    const cold = current(-input - shift)

    // v = (Raa/4) (Ia(B-v) - Ib(B+v)). On the higher-voltage side take
    // the tangent at B. On the lower side retain the entire V/(V+knee)
    // plate knee, normalized at B. Solve the smaller quadratic root directly.
    const b = plate - supplyDrop - cathode
    const span = b + knee
    const slope = (cold * knee) / (b * span)
    const load = halfLoad / (1 + halfLoad * slope)
    const demand = load * (hot - cold)
    const bend = (load * hot * knee) / b
    const sum = span + demand + bend
    const v = (2 * span * demand) / (sum + Math.sqrt(sum * sum - 4 * span * demand))
    const lowCurrent = cold + slope * v
    const highCurrent = lowCurrent + v / halfLoad
    // Near the knee a fraction of the diverted plate current reaches g2.
    const screens = (hot + cold) * screenRatio + 0.22 * (hot - highCurrent)
    const extra = lowCurrent + highCurrent + screens - idle

    // Correction to nominal primary power from the previous eight-ohm
    // secondary sample, referred back to supply current. Only the slow
    // reservoir sees the load correction, keeping the load line causal.
    const error = (previous * (8 * loadCurrent * nominal - previous)) / (halfLoad * b)
    const draw = Math.max(0, extra + 0.5 * error)
    supplyDrop += charge * (Math.min(0.3 * plate, rs * draw) - supplyDrop)
    screenDrop += decouple * (Math.min(0.3 * screen, rg * (screens - 2 * ig)) - screenDrop)
    cathode += selfBias * (Math.max(-0.5 * bias, Math.min(bias, rk * extra)) - cathode)
    previous = drive < 0 ? -v : v
    return previous / nominal
  }
  return { tick }
}
