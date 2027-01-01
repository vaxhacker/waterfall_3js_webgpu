// Representative per-driver constants for Open, Studio, Twin, Stack and Bass.
// The captured or synthetic cabinet supplies the small-signal acoustics.
const drivers = [
  // resonance Hz, mass kg, Bl T·m, stroke m, full-scale V, bending mode Hz
  [118, 0.021, 7.0, 0.0013, 16, 2650],
  [94, 0.031, 8.0, 0.0016, 19, 2150],
  [86, 0.033, 8.5, 0.0017, 16, 1820],
  [102, 0.034, 8.2, 0.0016, 14, 1700],
  [54, 0.042, 9.8, 0.0034, 18, 1230],
] as const

/** One driver per channel. Excursion in metres, temperature rise in kelvins.
 * Feed the result through the selected cabinet response exactly once. */
export function speakerMotion(rate: number, speaker: number, amount: number) {
  const [hz, mass, bl, stroke, volts, bend] = drivers[speaker] ?? drivers[1]
  const cold = 6.4,
    drag = 2.4,
    spring = mass * (2 * Math.PI * hz) ** 2
  const force = (volts * bl) / cold,
    damping = (bl * bl) / cold
  const half = 0.5 / rate,
    impulse = half / mass
  const heat = -Math.expm1(-1 / (rate * 2.4))
  const mix = Math.min(1, Math.max(0, amount))
  let position = 0,
    speed = 0,
    temperature = 0

  // A bending mode stiffens and loses energy as the cone flexes. Subtract
  // its linear twin so a quiet sweep keeps the original IR's resonances.
  const g = Math.tan((Math.PI * bend) / rate)
  function mode(dynamic: boolean) {
    let flex = 0,
      velocity = 0
    return (drive: number, travel: number) => {
      const energy = flex * flex + velocity * velocity
      const strain = dynamic ? energy / (1 + energy) + 0.4 * travel : 0
      const k = 1 + 0.3 * strain,
        loss = 0.32 + 0.24 * strain
      const v = (velocity + g * (0.32 * drive - k * flex)) / (1 + g * (loss + g * k))
      velocity = 2 * v - velocity
      flex += 2 * g * v
      return v
    }
  }
  const bent = mode(true),
    linear = mode(false)

  function tick(x: number) {
    if (mix === 0) return x
    const u = position / stroke,
      travel = (u * u) / (1 + u * u)
    const motor = bl * (1 - 0.48 * travel)
    const stiffness = spring * (1 + 0.82 * travel)
    const resistance = cold * (1 + 0.0039 * temperature)
    const load = (motor * motor) / resistance
    const voltage = volts * Math.max(-4, Math.min(4, x))

    // Midpoint step for mass, spring and electrical damping. Hold Bl and K
    // over one sample and eliminate current using V = R i + Bl v.
    const v =
      (speed + impulse * ((motor * voltage) / resistance - stiffness * position)) /
      (1 + impulse * (drag + load + half * stiffness))
    const z = position + half * v
    speed = 2 * v - speed
    position += 2 * half * v
    const current = (voltage - motor * v) / resistance
    // Single thermal mass, 5 K/W. Limit the model before destructive heating.
    temperature = Math.min(220, temperature + heat * (5 * resistance * current * current - temperature))

    // Express only the excess motor, back-EMF and suspension force as an
    // equivalent input. The cold, linear piston would give zero correction.
    const excess =
      (motor / resistance - bl / cold) * voltage + (damping - load) * v - (stiffness - spring) * z
    const drive = voltage / volts + excess / force
    const breakup = bent(drive, travel) - linear(drive, travel)
    return x + mix * (excess / force + 0.36 * breakup)
  }
  return {
    tick,
    get temperature() {
      return temperature
    },
    get excursion() {
      return position
    },
  }
}
