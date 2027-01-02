import type { RigFrame } from '@waterfallmusic/sdk/guitar/design'
import type { RigFilter } from '@waterfallmusic/sdk/guitar/filter'

// Implicit RC diode pair. Solve v + 2 R Is sinh(v / V) + a(v − previous) = input.
// At a fixed rate the inverse is monotone. Compute one table for both channels
// outside process(), sampled more densely near the knee.
export function diodeTable(rate: number) {
  const a = 47000 * 470e-12 * rate,
    n = 1024
  return Float64Array.from({ length: n + 1 }, (_, i) => {
    const target = 256 * (i / n) ** 2
    let lo = 0,
      hi = Math.min(1, target)
    for (let j = 0; j < 30; j++) {
      const v = (lo + hi) / 2
      if ((1 + a) * v + 0.000188 * Math.sinh(v / 0.05) < target) lo = v
      else hi = v
    }
    return (lo + hi) / 2
  })
}

export function pedalStage(rate: number, f: RigFilter, lut: Float64Array) {
  const { smooth, section, db } = f
  const focus = section('band'),
    bass = section('peak'),
    mid = section('peak')
  const treble = section('treble'),
    sub = section('bass'),
    dc = section('high')
  const gain = smooth(),
    flatten = smooth(),
    width = smooth(),
    fuzz = smooth(),
    feedback = smooth()
  const a = 47000 * 470e-12 * rate
  const attack = -Math.expm1(-1 / (0.002 * rate)),
    release = -Math.expm1(-1 / (0.09 * rate))
  let power = 0,
    voltage = 0,
    charge = 0
  dc.set(16)
  function update(s: RigFrame) {
    const type = Math.round(s.audioPedalType),
      band = Math.round(s.audioPedalFreq)
    const w = s.audioPedalWidth / 100
    gain.set(1.6 * db(s.audioPedalGain))
    flatten.set(((1 - s.audioPedalDynamics / 100) * s.audioPedalGain) / 36)
    feedback.set(+(type === 0))
    fuzz.set(+(type === 2))
    focus.set(s.audioPedalFocus, 5 * 0.026 ** w)
    width.set(w ** 5)
    bass.set(100, 0.82 + Math.max(0, s.audioPedalBass) * 0.07, db(s.audioPedalBass))
    mid.set(
      500 * 2 ** band,
      (1.85 - 0.55 * band) * (1 + Math.max(0, s.audioPedalMid) * 0.065),
      db(s.audioPedalMid),
    )
    treble.set(3300, Math.SQRT1_2, db(s.audioPedalTreble))
    sub.set(250, Math.SQRT1_2, db(6 * s.audioPedalSub))
  }
  function tick(input: number) {
    const selected = focus.tick(input)
    const x = selected + width.tick() * (input - selected)
    power += (x * x - power) * (x * x > power ? attack : release)
    const c = flatten.tick(),
      v = (x * (1 + 2 * c)) / Math.sqrt(1 + 48 * c * power)
    const g = gain.tick(),
      b = feedback.tick()
    const u = (g - b) * v + a * voltage
    const index = Math.min(1023.999, 64 * Math.sqrt(Math.abs(u))),
      i = Math.floor(index)
    voltage = Math.sign(u) * (lut[i]! + (index - i) * (lut[i + 1]! - lut[i]!))
    // An ideal feedback pair retains the direct input. The shunt pair
    // limits the whole voltage. Fuzz has a separate leaky bias and gate.
    const clipped = voltage + b * v
    charge += release * (Math.min(1, Math.abs(v * g)) - charge)
    // Keep charging the bias and advancing the smoother in every mode.
    // Only skip the two nonlinear evaluations when Fuzz contributes nothing.
    // Evaluate the original blend at zero to preserve its signed zero.
    const mix = fuzz.tick()
    let y = clipped
    if (mix !== 0 || clipped === 0 || !Number.isFinite(clipped) || !Number.isFinite(power)) {
      const bias = 0.25 - 0.85 * charge,
        gate = power / (power + 0.000018)
      const torn = 0.44 * gate * (Math.tanh(3 * g * v + bias) - Math.tanh(bias))
      y += mix * (torn - clipped)
    }
    return sub.tick(treble.tick(mid.tick(bass.tick(dc.tick(y)))))
  }
  return { update, tick }
}
