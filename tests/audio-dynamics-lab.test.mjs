import assert from 'node:assert/strict'
import { test } from 'node:test'

test('Limiter recovery follows burst duration and stereo peaks', async () => {
  await import('./audio-lab/limiter/check.mjs')
})

test('The warmer detector accounts for look-ahead and Auto timing', async () => {
  await import('./audio-lab/warmer/check.mjs')
})

test('A signed burst and its inversion have equal gain reduction', async () => {
  const { burst, recovery } = await import('./audio-lab/limiter/recovery.mjs')
  const { render } = await import('./audio-lab/warmer/model.mjs')
  const { samples } = burst(50)
  const inverted = samples.map(sample => -sample)
  const gains = recovery(samples).gain
  const otherGains = recovery(inverted).gain
  const warm = render(samples, { driveDb: 12 })
  const otherWarm = render(inverted, { driveDb: 12 })
  assert.ok(gains.some(value => value < 0.75))
  assert.ok(warm.some(value => Math.abs(value) > 0.5))
  assert.ok(gains.every((value, i) => value === otherGains[i]))
  assert.ok(warm.every((value, i) => value === -otherWarm[i]))
})
