import assert from 'node:assert/strict'
import { test } from 'node:test'
import { currents, measure } from './valves/grid.mjs'

function close(actual, reference, tolerance, label) {
  assert.ok(Math.abs(actual - reference) <= tolerance, `${label} got ${actual}, expected ${reference} ± ${tolerance}`)
}

const models = ['RSD-1', 'RSD-2', 'EHX-1']

test('Dempwolf–Zölzer cathode current divides between grid and plate with consistent local slopes', () => {
  const h = 1e-5
  for (const name of models) {
    for (const [u, v] of [[-1, 100], [-2, 250], [0, 150], [0.5, 100]]) {
      const a = currents(name, u, v)
      close(a.grid + a.plate, a.cathode, 1e-17, name)
      const left = currents(name, u - h, v), right = currents(name, u + h, v)
      const low = currents(name, u, v - h), high = currents(name, u, v + h)
      close(a.dg, (right.grid - left.grid) / (2 * h), 1e-11, name)
      close(a.gm, (right.plate - left.plate) / (2 * h), 1e-11, name)
      close(a.ga, (high.plate - low.plate) / (2 * h), 1e-11, name)
      assert.equal(low.grid, high.grid)
    }
  }
})

test('the grid study rejects unsupported voltages and negative plate current near cutoff', () => {
  for (const name of models) {
    // The last pair is inside the nominal voltage limits but gives Ia < 0.
    for (const [u, v] of [[0.1, 19], [-5.1, 150], [3.1, 200], [-1, 301], [-5, 20]])
      assert.throws(() => currents(name, u, v), RangeError)
    assert.throws(() => measure(name, 0, 7.5), /Outside 12AX7 comparison domain/)
  }
})

test('the loaded 12AX7 models agree with ngspice 42 on operating point, charge and pilot recovery', () => {
  // Independent circuit runs at 2 V peak. See docs/audio/GRID-STUDY.md.
  // Idle V, then [before V, after V, integrated grid nC, Cin change nC, loss dB]
  // at each end of the input-capacitance range.
  const reference = [
    ['Music', 180.496, [4.1843, 3.9005, 42.439, 16.527, 0.6100], [4.0827, 4.0860, 28.064, 2.495, -0.0071]],
    ['RSD-1', 181.192, [4.5157, 4.3040, 44.416, 16.326, 0.4170], [4.3987, 4.4089, 30.747, 2.488, -0.0200]],
    ['RSD-2', 178.469, [4.4083, 4.2293, 40.258, 15.166, 0.3601], [4.2966, 4.3074, 27.362, 2.281, -0.0219]],
    ['EHX-1', 178.901, [3.8449, 3.7504, 42.738, 16.365, 0.2161], [3.7585, 3.7704, 29.179, 2.515, -0.0273]],
  ]
  for (const [name, idle, ...probes] of reference) {
    for (const [recovery, [before, after, grid, input, loss]] of probes.entries()) {
      const a = measure(name, recovery)
      const label = `${name} at ${100 * recovery}%`
      close(a.idle, idle, 0.005, label)
      close(a.before, before, 0.001, label)
      close(a.after, after, 0.001, label)
      close(a.gridCharge * 1e9, grid, 0.02, label)
      close(a.inputChange * 1e9, input, 0.02, label)
      close(a.loss, loss, 0.002, label)
      close(a.balance, 0, 1e-13, label)
      if (!recovery) assert.ok(a.positiveSamples > 0, label)
      const finer = measure(name, recovery, 2, 384000)
      close(finer.loss, a.loss, 0.001, label)
      close(finer.gridCharge * 1e9, a.gridCharge * 1e9, 0.01, label)
      close(finer.balance, 0, 1e-13, label)
    }
  }
})
