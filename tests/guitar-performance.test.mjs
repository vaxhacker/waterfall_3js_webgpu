import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compare, options, parity } from './valves/performance.mjs'

test('the local performance comparison requires a baseline and bounded, whole runs', () => {
  assert.throws(() => options([]))
  const base = ['--baseline', 'HEAD~1']
  const expected = { baseline: 'HEAD~1', rate: 48000, quality: 0, pairs: 7, blocks: 96 }
  assert.deepEqual(options(base), { ...expected, mono: false, wasm: false })
  assert.deepEqual(options([...base, '--mono', '--wasm']), { ...expected, mono: true, wasm: true })
  for (const args of [
    ['--mono=true'], ['--baseline=--help'], ['--quality', '3'], ['--rate', '8000'], ['--pairs', '2'],
    ['--pairs', '3.5'], ['--blocks', ''], ['--blocks', '1025'], ['--bogus'],
  ]) assert.throws(() => options([...base, ...args]))
})

test('parity inspects each finite float on both sides including the sign of zero', () => {
  const a = [Float32Array.of(0, 1), Float32Array.of(1, -0.25)]
  const b = [Float32Array.of(-0, 1), Float32Array.of(1, 0.25)]
  assert.deepEqual(parity(a, a), { samples: 4, changed: 0, maxAbsError: 0 })
  assert.deepEqual(parity(a, b), { samples: 4, changed: 2, maxAbsError: 0.5 })
  b[1][1] = NaN
  assert.throws(() => parity(b, b), /Non-finite/)
  assert.throws(() => parity(a, [a[0], new Float32Array(1)]), /length/)
})

test('alternating passes include warmup samples but time only paired steady state', () => {
  const order = []
  function stream(name, times) {
    const output = [Float32Array.of(1), Float32Array.of(1)]
    return {
      output,
      pass() {
        order.push(name)
        output[1][0] = Number(name === 'B' && times.length === 6)
        return times.shift()
      },
    }
  }
  const a = stream('A', [999, 999, 10, 20, 40, 80])
  const b = stream('B', [999, 999, 20, 10, 10, 80])
  const report = compare(a, b, 4)
  assert.equal(order.join(''), 'ABBAABBAABBA')
  assert.deepEqual(report.parity, { samples: 12, changed: 1, maxAbsError: 1 })
  assert.deepEqual(report.medianCpuMsPerStereoSecond, { baseline: 30, candidate: 15 })
  // Pair savings are -100, +50, +75 and 0. A ratio of medians would give 50%.
  assert.equal(report.medianPairedSavingsPercent, 25)
  assert.equal(report.fasterPairs, 2)
})
