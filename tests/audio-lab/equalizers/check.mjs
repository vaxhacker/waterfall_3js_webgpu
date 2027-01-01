import assert from 'node:assert/strict'
import { bassAtHz, frequenciesHz, gainCases, positionCases } from './measurements.mjs'
import { interactionDb, lowerMid } from './model.mjs'

function score(name, cases, rmsLimit, peakLimit) {
  let max = 0
  let sumSquares = 0
  for (const [position, width, gain, ...measured] of cases) {
    const bell = lowerMid(position, width, gain)
    assert.equal(measured.length, frequenciesHz.length)
    for (const [i, hz] of frequenciesHz.entries()) {
      const error = Math.abs(bell.responseDb(hz) - measured[i])
      assert.ok(error < peakLimit, `${error} dB error at ${hz} Hz for ${position}, width ${width}, ${gain} dB`)
      sumSquares += error ** 2
      max = Math.max(max, error)
    }
  }
  const rms = Math.sqrt(sumSquares / (cases.length * frequenciesHz.length))
  assert.ok(rms < rmsLimit, `${name} RMS error reached ${rms} dB`)
  console.log(`${cases.length} reserved ${name} settings • RMS ${rms.toFixed(6)} dB • max ${max.toFixed(6)} dB`)
}

assert.equal(gainCases.length, 16)
assert.equal(positionCases.length, 7)
score('gain', gainCases, 0.002, 0.005)
score('frequency', positionCases, 0.001, 0.0013)

for (const [dial, hz] of [[0, 75], [0.8, 966], [1, 1550]]) {
  const bell = lowerMid(dial, 1, 10)
  assert.equal(bell.centerHz, hz)
  assert.ok(Math.abs(bell.responseDb(hz) - bell.peakDb) < 1e-10)
  assert.equal(lowerMid(dial, 1, 0).responseDb(hz), 0)
}
assert.throws(() => lowerMid(1.1, 1, 4), RangeError)
assert.throws(() => lowerMid(0.5, 1.5, 4), RangeError)
assert.throws(() => lowerMid(0.5, 1, 15), RangeError)
assert.throws(() => lowerMid(0.5, 1, 4).responseDb(NaN), RangeError)

// Independent stages with a shared +1 dB trim give a zero interaction.
assert.equal(interactionDb(1, 5, -1, 3), 0)
function coupling(hz, boost, cut, expected) {
  const m = bassAtHz[hz]
  const b = boost / 5
  const c = cut / 5
  const delta = interactionDb(m[0][0], m[b][0], m[0][c], m[b][c])
  assert.ok(Math.abs(delta - expected) < 0.00001, `Unexpected ${delta} dB interaction at ${hz} Hz`)
  return delta
}
const mild = coupling(60, 5, 5, 2.957871)
const full = coupling(60, 10, 10, 15.891204)
coupling(60, 5, 10, 11.980059)
coupling(60, 10, 5, 4.648420)
coupling(180, 10, 10, 10.737068)
coupling(1000, 10, 10, -1.675462)
console.log(`60 Hz interaction • 5/5 adds ${mild.toFixed(3)} dB • 10/10 adds ${full.toFixed(3)} dB`)
