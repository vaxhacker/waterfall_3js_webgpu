import assert from 'node:assert/strict'
import { burst, recovery } from './recovery.mjs'

// 0.7237 on the measured normalized release control. See README for the protocol.
const nominal200 = 199.986746
const times = [1, 5, 10, 20, 40, 60, 90, 120]
// Burst ms, peak dBFS, release ms, measured positive gain reduction in dB.
// Each sample is four frames past the indicated time, on a carrier peak.
const readings = [
  [5, -6, nominal200, [3.336376, 2.241904, 0.883853, 0, 0, 0, 0, 0]],
  [50, -6, nominal200, [5.835861, 5.328558, 4.846166, 4.054071, 2.793003, 1.782148, 0.513889, 0]],
  [1000, -6, nominal200, [5.992995, 5.824844, 5.614809, 5.195265, 4.358405, 3.524753, 2.280975, 1.046273]],
  [1, 0, nominal200, [6.927975, 4.424918, 3.050028, 0.332206, 0, 0, 0, 0]],
  [8, 0, nominal200, [10.400971, 9.277153, 7.876978, 5.568753, 2.719903, 0.773394, 0, 0]],
  [80, 0, nominal200, [11.90195, 11.554929, 11.19226, 10.601014, 9.657144, 8.807528, 7.536828, 6.2712]],
  [10, -6, 50, [4.086006, 0.602344, 0, 0, 0, 0, 0, 0]],
  [50, -6, 50, [5.39992, 4.055526, 2.79622, 0.905967, 0, 0, 0, 0]],
  [50, -6, 1000, [5.973994, 5.849695, 5.703379, 5.432256, 5.042018, 4.652423, 4.199587, 3.762516]],
]

let maxError = 0
for (const [ms, peak, releaseMs, observed] of readings) {
  const { samples, drop } = burst(ms, peak)
  const { gain, winner } = recovery(samples, samples, { releaseMs })
  for (const [j, time] of times.entries()) {
    const predicted = -20 * Math.log10(gain[drop + 48 * time + 4])
    const error = Math.abs(predicted - observed[j])
    assert.ok(error < 0.00003, `${ms} ms at ${peak} dBFS, release ${releaseMs} ms, +${time} ms gave ${predicted} dB`)
    maxError = Math.max(maxError, error)
  }

  // The model's dominant time constant changes six times, including the return to unity.
  if (ms === 50 && releaseMs === nominal200) {
    const switches = []
    for (let i = drop + 48; i < gain.length; i++) {
      if (winner[i] !== switches.at(-1)) switches.push(winner[i])
    }
    assert.deepEqual(switches, [2, 3, 4, 5, 6, 7, -1])
  }
}

// Independent RMS readings use the panel's nominal +12 dB convention.
const { samples, drop } = burst(16)
for (const [transient, observed] of [[0, -5.04], [0.35, -4.63], [0.5, -4.22], [1, -2.13]]) {
  const { gain } = recovery(samples, samples, { releaseMs: 1000, transient })
  let inputPower = 0, outputPower = 0
  for (let i = drop + 480; i < drop + 640; i++) {
    inputPower += samples[i] ** 2
    outputPower += (4 * samples[i] * gain[i]) ** 2
  }
  const measured = 10 * Math.log10(outputPower / inputPower) - 12
  assert.ok(Math.abs(measured - observed) < 0.005, `Transient ${transient} gave ${measured} dB`)
}

// Stagger the peaks so both are present in every complete 128-frame window.
// Mixing the driven maxima 1 and 4 at 40% link gives the quiet side a target of 2.2.
const left = new Float32Array(12000)
const right = new Float32Array(left.length)
for (let i = 0; i < left.length; i += 96) {
  left[i] = -0.25
  right[i + 48] = 1
}
for (const link of [0, 0.4, 1]) {
  const l = recovery(left, right, { link })
  const r = recovery(right, left, { link })
  assert.ok(Math.abs(l.gain[11000] - 1 / (1 + 3 * link)) < 1e-12)
  assert.ok(Math.abs(r.gain[11000] - 0.25) < 1e-12)
  if (link === 1) assert.deepEqual(l.gain, r.gain)
}
const hit = new Float32Array(512)
hit[200] = -1
const { gain } = recovery(hit)
assert.equal(gain[71], 1)
assert.ok(Math.abs(gain[85] - 1 / (4 * (1 - Math.exp(-14 / 48)))) < 1e-12)
assert.ok(gain[200] > gain[199])
assert.throws(() => recovery([NaN]), RangeError)
assert.throws(() => recovery([1], []), RangeError)
assert.throws(() => recovery([], [], { link: -0.1 }), RangeError)

console.log(`Limiter recovery passed ${readings.length * times.length} tail readings (max error ${maxError.toFixed(7)} dB), four RMS readings, follower transitions and stereo checks.`)
