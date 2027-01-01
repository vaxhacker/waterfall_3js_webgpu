// Empirical magnitude fit to the lower mid band, measured at a 48 kHz host rate.
// Position is a normalized frequency control. Each interval spans a tenth of the dial.
const centersHz = [75, 85, 111, 160, 289, 428, 610, 768, 966, 1190, 1550]
const baseQ = [0.18859333, 0.39807856, 0.70371736]

function bounded(name, value, min, max) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${name} must be between ${min} and ${max}`)
  }
}

// The tangent scale is fitted independently of the host rate.
const warp = hz => Math.tan((Math.PI * hz) / 96000)

export function lowerMid(position, width, gainDb) {
  bounded('position', position, 0, 1)
  bounded('gainDb', gainDb, -14, 14)
  if (!Number.isInteger(width) || width < 0 || width >= baseQ.length) {
    throw new RangeError('width must be 0, 1 or 2')
  }

  const x = 10 * position
  const i = Math.min(Math.floor(x), centersHz.length - 2)
  const centerHz = centersHz[i] + (x - i) * (centersHz[i + 1] - centersHz[i])
  const peakDb = gainDb * (1.10997505 + gainDb * (0.000357383 - 0.0000139761 * gainDb))
  const q = baseQ[width] * Math.exp(0.03989022 * Math.abs(gainDb) + 0.000391929 * gainDb)
  const amplitude = 10 ** (peakDb / 40)
  const center = warp(centerHz)

  function responseDb(hz) {
    bounded('hz', hz, 20, 20000)
    const z = warp(hz) / center
    const realSquared = (1 - z * z) ** 2
    const numerator = realSquared + ((z * amplitude) / q) ** 2
    const denominator = realSquared + (z / (amplitude * q)) ** 2
    return 10 * Math.log10(numerator / denominator)
  }

  return { centerHz, peakDb, q, responseDb }
}

// Four absolute dB measurements at the same frequency and input level.
// Correct for the baseline once, since each isolated reading includes it.
export function interactionDb(neutral, boostOnly, cutOnly, together) {
  return (together - neutral) - ((boostOnly - neutral) + (cutOnly - neutral))
}
