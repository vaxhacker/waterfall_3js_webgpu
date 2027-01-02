import { ironSpec } from '@waterfallmusic/sdk/guitar/iron'
import { powerSpec, screenCurrent, supplySpec } from '@waterfallmusic/sdk/guitar/power'

/**
 * Vintage output including speaker terminals. Solve the signed voltage at
 * the ideal secondary, with the magnetizing branch across it and the winding
 * in series with the coil. Currents are in A and voltages in V internally.
 * The normalized terminal voltage is the only signal sent to Cabinet.
 */
export function reactiveOutput(
  rate: number,
  family: number,
  tube: number,
  iron: number,
  source: number,
  stiffness: number,
) {
  if (!(source >= 0.1 && source <= 6 && iron >= 0 && iron <= 1))
    throw new RangeError('Invalid reactive output controls')
  if (!(rate > 0 && stiffness > 0) || !Number.isFinite(rate + stiffness))
    throw new RangeError('Invalid speaker coefficients')
  const { capture, base, plate, screen, bias, ia, ig, raa, watts, gm, knee, rg } = powerSpec(tube)
  const core = ironSpec(family)
  const { rs, reservoir, bypass } = supplySpec(family)
  const idle = 2 * (ia + ig)
  const rk = bypass ? bias / idle : 0
  const charge = -Math.expm1(-1 / (rate * rs * reservoir))
  const decouple = -Math.expm1(-1 / (rate * rg * 8e-6))
  const selfBias = bypass ? -Math.expm1(-1 / (rate * rk * bypass)) : 0
  const overdrive = (1.5 * ia) / gm
  const screenGrid = (bias + overdrive) / screen

  // n counts turns from one half-primary to the secondary. At idle the
  // pair has conductance g = 2 n² gp referred to the secondary. Differential
  // feedback adds 2 n gm beta, giving Source Ω once, before winding losses.
  // Set open voltage from the tube's small-signal gain into 8 Ω.
  const n = Math.sqrt(raa / 32)
  const nominal = Math.sqrt(16 * watts)
  const g = (2 * n * n * ia * knee) / (plate * (plate + knee))
  const beta = (1 / source - g) / (2 * n * gm)
  const gain = (0.82 * bias) / (source * (1 / 8 + g))

  // The two series inductors carry the same current. Eliminate cone
  // velocity to obtain the affine companion current i = (u - emf) / Z.
  const copper = iron * core.copper
  const leakage = iron * core.leakage
  const zL = 2 * rate * (0.00036 + leakage)
  const leakShare = leakage / (0.00036 + leakage)
  const zM = 2 * rate * 0.03
  const zK = stiffness / (2 * rate)
  const bl = 7.2
  const mechanical = 1.8 + zM + zK
  const conductance = 1 / (6.4 + copper + zL + (bl * bl) / mechanical)
  const omega = 2 * Math.PI * core.knee
  const integrate = iron ? omega / (2 * rate * nominal) : 0
  const reluctance = (iron * nominal) / (core.magnetizing * omega)
  const coercion = (iron * nominal * core.coercion) / core.copper

  let supplyDrop = 0,
    screenDrop = 0,
    cathode = 0
  let mass = 0,
    spring = 0,
    winding = 0,
    flux = 0,
    memory = 0
  let secondary = 0,
    terminal = 0,
    current = 0,
    speed = 0
  let magnetizing = 0,
    positive = 0,
    negative = 0,
    screens = 0
  let clamp = 0,
    iterations = 0,
    faults = 0

  function tick(drive: number) {
    if (!Number.isFinite(Math.fround(drive))) {
      faults++
      return terminal / nominal
    }
    const b = plate - supplyDrop - cathode
    const grid2 = screen - supplyDrop - screenDrop - cathode
    const shift = cathode + (screen - grid2) * screenGrid
    const onset = bias + cathode - 1
    const span = b + knee
    const limit = b / n
    const history = mass + spring
    const emf = winding - (bl * history) / mechanical
    const command = gain * drive
    let low = -Infinity,
      high = Infinity,
      lastError = Infinity
    let u = Math.max(-limit, Math.min(limit, secondary))
    // KCL is monotone in u. Each plate contributes a nonnegative slope,
    // as do the winding and the magnetizing branch. Never advance a
    // capacitor, inductor or minor loop on a rejected Newton iteration.
    for (let pass = 1; pass <= 32; pass++) {
      const grid = command - beta * u
      // Cathode bias keeps onset positive. Both grids have unit slope
      // until one crosses it, and only that side needs limiting.
      let gridA = grid,
        gridB = -grid,
        slopeA = 1,
        slopeB = 1
      if (Math.abs(grid) > onset) {
        const over = Math.abs(grid) - onset
        const slope = 2 / (2 + over)
        if (grid > 0) {
          gridA = onset + over * slope
          slopeA = slope
        } else {
          gridB = onset + over * slope
          slopeB = slope
        }
      }
      const a = Math.max(0, 1 + (gridA - shift) / overdrive)
      const c = Math.max(0, 1 + (gridB - shift) / overdrive)
      const sa = Math.sqrt(a)
      const sc = Math.sqrt(c)
      const potentialA = ia * a * sa
      const potentialB = ia * c * sc
      const swing = n * u
      const left = Math.max(0, b - swing)
      const right = Math.max(0, b + swing)
      const scaleA = span / (b * (left + knee))
      const scaleB = span / (b * (right + knee))
      const ia1 = potentialA * left * scaleA
      const ia2 = potentialB * right * scaleB
      const i = conductance * (u - emf)

      // Trapezoidal flux, smooth saturation and bounded minor-loop state.
      // The memory update is implicit in its end value, so |z| stays <= 1.
      const change = integrate * (secondary + u)
      const f = flux + change
      const distance = 0.22 + Math.abs(change)
      const z = (0.22 * memory + change) / distance
      const square = 0.06 * f * f
      const curve = 1 + (29 * square) / (1 + square)
      const im = reluctance * f * curve + coercion * z
      const residual = i + im - n * (ia1 - ia2)
      // A reactive kick can demand a negative plate voltage. In that
      // case the ideal rail clamp takes the excess current.
      const clipped = (u === limit && residual < 0) || (u === -limit && residual > 0)
      if (Math.abs(residual) <= 1e-11 || clipped) {
        iterations = pass
        clamp = clipped ? -residual : 0
        positive = ia1
        negative = ia2
        current = i
        speed = (bl * i - history) / mechanical
        terminal = u - copper * i - leakShare * (winding + zL * i)
        secondary = u
        magnetizing = im
        flux = f
        memory = z
        winding = -winding - 2 * zL * i
        mass = -mass - 2 * zM * speed
        spring += 2 * zK * speed

        screens =
          screenCurrent(tube, potentialA, ia1, left, grid2) +
          screenCurrent(tube, potentialB, ia2, right, grid2)
        const extra = ia1 + ia2 + screens - idle
        supplyDrop += charge * (Math.min(0.3 * plate, rs * Math.max(0, extra)) - supplyDrop)
        screenDrop += decouple * (Math.min(0.3 * screen, rg * (screens - 2 * ig)) - screenDrop)
        cathode += selfBias * (Math.max(-0.5 * bias, Math.min(bias, rk * extra)) - cathode)
        return terminal / nominal
      }
      const gp = knee * ((potentialA * scaleA) / (left + knee) + (potentialB * scaleB) / (right + knee))
      const trans = gm * (sa * slopeA * slopeA * left * scaleA + sc * slopeB * slopeB * right * scaleB)
      const df = curve + (58 * square) / ((1 + square) * (1 + square))
      const dz = (1 - Math.sign(change) * z) / distance
      const slope = conductance + n * (n * gp + beta * trans) + integrate * (reluctance * df + coercion * dz)
      if (residual > 0) high = u
      else low = u
      const next = u - residual / slope
      const bounded = Math.max(-limit, Math.min(limit, next))
      // A large drive reversal can alternate between two steep knees.
      // Bisect if the Newton step stalls or leaves a tested bracket.
      const slow = low > -Infinity && high < Infinity && Math.abs(residual) > 0.5 * lastError
      u =
        !slow && bounded > low && bounded < high
          ? bounded
          : (Math.max(-limit, low) + Math.min(limit, high)) / 2
      lastError = Math.abs(residual)
    }
    faults++
    return terminal / nominal
  }

  function inspect() {
    return {
      secondary,
      terminal,
      current,
      speed,
      positive,
      negative,
      screens,
      magnetizing,
      clamp,
      iterations,
      faults,
    }
  }

  // Only a new pair may hand its initial state to the stereo kernel.
  // Once tick has run, the scalar stage owns the entire speaker history.
  function circuit() {
    if (iterations || faults) return
    return {
      kernel: 'reactive' as const,
      fixed: [
        plate,
        screen,
        bias,
        ia,
        knee,
        rg,
        gm,
        ig,
        capture,
        base,
        rs,
        idle,
        rk,
        charge,
        decouple,
        selfBias,
        overdrive,
        screenGrid,
        n,
        nominal,
        beta,
        gain,
        copper,
        zL,
        leakShare,
        zM,
        zK,
        mechanical,
        conductance,
        integrate,
        reluctance,
        coercion,
      ],
      rest: [supplyDrop, screenDrop, cathode, mass, spring, winding, flux, memory, secondary, terminal],
    }
  }
  return { tick, inspect, circuit }
}
