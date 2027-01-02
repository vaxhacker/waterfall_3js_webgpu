// Copper resistance in ohms, leakage and magnetizing inductance in H.
// A unit peak sine at knee Hz would drive an ideal core to unit flux.
const transformers = (
  [
    [0.98, 95e-6, 7.5e-3, 110, 0.042],
    [0.42, 60e-6, 5.5e-3, 66, 0.025],
    [0.76, 73e-6, 6.4e-3, 93, 0.032],
    [0.51, 67e-6, 5.2e-3, 75, 0.026],
  ] as const
).map(([copper, leakage, magnetizing, knee, coercion]) =>
  Object.freeze({ copper, leakage, magnetizing, knee, coercion }),
)

export function ironSpec(family: number) {
  const transformer = transformers[family]
  if (!transformer) throw new RangeError('Unknown transformer')
  return transformer
}

/** Lumped output transformer, referred to a nominal eight-ohm secondary.
 * Each channel owns its flux and minor-loop history. The family values are
 * design estimates for the four circuits, in order of the circuit selector.
 */
export function outputIron(rate: number, family: number, amount: number) {
  const mix = Math.max(0, Math.min(1, amount))
  if (!mix) return { tick: (x: number) => x }

  const { copper, leakage, magnetizing, knee, coercion } = ironSpec(family)
  const load = 8
  const divider = load / (load + copper)
  const voltsToFlux = 2 * Math.PI * knee
  const step = voltsToFlux / rate
  const reluctance = (copper * divider) / (magnetizing * voltsToFlux)
  const pole = (load + copper) / (load + copper + 2 * rate * leakage)
  let flux = 0,
    memory = 0,
    winding = 0

  // Inverse magnetization curve. As flux rises, incremental inductance
  // drops. A finite limiting slope bounds the stiffness on overload.
  function drop(b: number, z: number) {
    const square = 0.06 * b * b
    return reluctance * b * (1 + (29 * square) / (1 + square)) + coercion * z
  }
  // dz = (dB - z |dB|) / 0.22. History depends on flux travel, including
  // reversals. Limit the trapezoidal increment to the remaining travel.
  function move(db: number) {
    const distance = Math.abs(db)
    return memory + (db - distance * memory) / Math.max(distance, 0.22 + 0.5 * distance)
  }
  function tick(x: number) {
    // A malformed SDK sample must not write NaN into the flux or winding.
    if (!Number.isFinite(Math.fround(x))) return 0
    // Midpoint integration of core EMF. Only changing flux induces output,
    // so the core can retain remanence in silence without emitting DC.
    const drive = divider * x
    const half = 0.5 * step * (drive - drop(flux, memory))
    const emf = drive - drop(flux + half, move(half))
    const db = step * emf
    memory = move(db)
    flux += db

    // Series leakage into the nominal load, discretized by trapezoidal rule.
    const delta = pole * (emf - winding)
    const wet = winding + delta
    winding = wet + delta
    return (1 - mix) * x + mix * wet
  }
  return { tick }
}
