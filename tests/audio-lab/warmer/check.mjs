import assert from 'node:assert/strict'
import { detectorTargets, render } from './model.mjs'
import { burst, difference } from './probe.mjs'

// Measured dB relative to the driven input at 1, 5 and 20 ms after the drop.
// The controls and signal levels describe independent synthetic experiments.
const common = {
  sampleRate: 48000,
  driveDb: 24,
  speed: 100,
  release: 1,
  auto: true,
  frames: 144,
  high: 14,
  low: 0.2,
}
const measurements = [
  [{ auto: false }, [-22.04403, -18.79621, -7.05211]],
  [{}, [-21.47426, -19.7252, -17.96036]],
  [{ frames: 34, high: 15, low: 0.1, release: 4 }, [-22.81281, -21.86058, -21.22912]],
  [{ frames: 1200, high: 11, low: 0.25, release: 4 }, [-20.29984, -20.16315, -19.92946]],
  [{ frames: 204, high: 3.9, low: 0.08, driveDb: 12 }, [-10.60062, -9.13082, -7.31744]],
  [{ sampleRate: 44100, frames: 352, speed: 25, release: 4 }, [-16.75026, -10.36869, -0.63921]],
  [
    { sampleRate: 96000, frames: 1220, high: 7, low: 0.05, driveDb: 18, speed: 75, release: 2 },
    [-15.44328, -14.1842, -12.35767],
  ],
]

let worstDb = 0
for (const [overrides, values] of measurements) {
  const options = { ...common, ...overrides }
  const { sampleRate, driveDb } = options
  const leadFrames = Math.floor((1.5 * sampleRate) / 128) * 128
  const input = burst(options)
  const output = render(input, { ...options, leadFrames })
  assert.equal(output.length, input.length)
  assert.ok(output.every(v => Math.abs(v) <= 1))
  for (const [k, ms] of [1, 5, 20].entries()) {
    const i = sampleRate / 2 + Math.round((sampleRate * ms) / 1000)
    const gain = 20 * Math.log10(Math.abs(output[i] / input[i]) / 2 ** (driveDb / 6))
    const error = Math.abs(gain - values[k])
    assert.ok(
      error < 0.02,
      `${JSON.stringify(options)} at ${ms} ms gave ${gain} dB, expected ${values[k]} dB`,
    )
    worstDb = Math.max(worstDb, error)
  }
}

// A larger earlier peak in the special region masks this later one on approach.
// At 48 kHz the two peaks occupy phases 211 and 198 in successive cycles.
for (const [sampleRate, period, ahead] of [
  [44100, 256, 53],
  [48000, 256, 58],
  [96000, 512, 116],
]) {
  const boundary = 2 * period - 63
  const hit = boundary + 5
  const levels = new Float64Array(hit + 1)
  levels[hit] = 2
  const start = hit - ahead
  const first = detectorTargets(levels, { sampleRate })
  assert.ok(first.slice(start).every(v => v === 2))
  levels[boundary - period + 18] = 3
  const target = detectorTargets(levels, { sampleRate })
  assert.equal(target[start - 1], 0)
  assert.equal(target[start], 2)
  assert.ok(target.slice(start + 1, boundary).every(v => v === 0))
  assert.ok(target.slice(boundary).every(v => v === 2))
  assert.deepEqual(target, detectorTargets(levels, { sampleRate, leadFrames: period }))
  assert.deepEqual(first.slice(start), detectorTargets(levels, { sampleRate, leadFrames: 128 }).slice(start))
  assert.deepEqual(
    first.slice(start),
    detectorTargets(levels, { sampleRate, phaseAware: false }).slice(start),
  )
}

// At 96 kHz the 116-frame region extends into the next 512-frame cycle.
const wrapped = new Float64Array(1040)
wrapped[458] = 3
wrapped[1030] = 2
const wrappedPeak = detectorTargets(wrapped, { sampleRate: 96000 })
assert.equal(wrappedPeak[914], 2)
assert.equal(wrappedPeak[915], 0)
assert.equal(wrappedPeak[961], 2)

// Silence before frame zero can already expose a nonzero first sample.
const loudStart = burst({ ...common, frames: 24, high: 13, low: 1.5 })
const lead = 256
const padded = new Float32Array(lead + loudStart.length)
padded.set(loudStart, lead)
const direct = render(loudStart, { ...common, leadFrames: lead })
const explicit = render(padded, common).subarray(lead)
assert.equal(difference(direct, explicit).maximum, 0)
assert.ok(difference(render(loudStart, common), direct).maximum > 0.02)
assert.throws(() => render(loudStart, { sampleRate: 32000 }), RangeError)

console.log(
  `Warmer · ${measurements.length * 3} measured levels, worst error ${worstDb.toFixed(5)} dB. Timing at 3 rates passed.`,
)
