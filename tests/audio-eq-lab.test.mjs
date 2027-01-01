import assert from 'node:assert/strict'
import { test } from 'node:test'

test('Measured equalizer curves constrain gain, bandwidth and bass interaction', async () => {
  await import('./audio-lab/equalizers/check.mjs')
})

test('Equalizer impulse measurements exercise the shipped signal path', async () => {
  await import('./audio-lab/eq-probe/check.mjs')
})

test('Compare the processor and the lower-mid reference at the same relative frequency', async () => {
  const { lowerMid } = await import('./audio-lab/equalizers/model.mjs')
  const { measure } = await import('./audio-lab/eq-probe/measure.mjs')
  const ref = lowerMid(0.8, 1, 10)
  const eq = measure('console', { bHz: 1000, b: 10, bQ: 1 }, [1000, 1500])
  // Remove the difference in center gain. Compare the change up to the shoulder.
  const referenceDrop = ref.peakDb - ref.responseDb(ref.centerHz * 1.5)
  const boardDrop = eq.db(1000) - eq.db(1500)
  assert.ok(Math.abs(referenceDrop - 2.47217) < 0.001, `Reference drop was ${referenceDrop} dB`)
  assert.ok(Math.abs(boardDrop - 7.18464) < 0.001, `Processor drop was ${boardDrop} dB`)
  console.log('Shoulder drop at 1.5 times center (dB)', { referenceDrop, boardDrop })
})
