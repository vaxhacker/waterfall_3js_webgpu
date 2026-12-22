import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './src/ui/ice-forms'
      export { airState } from './src/sim/environment'
      export { defaults, presets } from './src/sim/settings'
      export { instrumentFor } from './src/ui/instrument-catalog'`,
    resolveDir: '.', loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.css': 'text', '.webp': 'dataurl' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const ice = patch => ({ ...m.defaults, freeze: 40, ...patch })
const total = (row, key) => row.reduce((sum, one) => sum + one[key], 0)

test('length and radius each scale the whole row and leave the other alone', () => {
  const row = m.icicleRow(ice({ icicles: 1, iceRidge: 1 }))
  const long = m.icicleRow(ice({ icicles: 1.5, iceRidge: 1 })), thick = m.icicleRow(ice({ icicles: 1, iceRidge: 2 }))
  for (const [i, one] of row.entries()) {
    assert.equal(long[i].radius, one.radius)
    assert.equal(thick[i].length, one.length)
    assert.ok(Math.abs(thick[i].radius - 2 * one.radius) < 1e-9)
    assert.ok(long[i].length >= one.length && long[i].length <= m.drop + .3)
  }
  assert.ok(total(long, 'length') > 1.3 * total(row, 'length'))
})

test('ice starts at the banks and the middle keeps running longest', () => {
  assert.equal(total(m.icicleRow(ice({ freeze: 0 })), 'length'), 0)
  const mean = (freeze, near, far) => {
    let sum = 0
    for (let i = 0; i <= 20; i++) sum += m.openWater(near + (far - near) * i / 20, freeze) / 21
    return sum
  }
  assert.ok(Math.abs(mean(0, 0, .5) - 1) < 1e-9)
  assert.equal(mean(100, 0, .5), 0)
  assert.ok(mean(60, 0, .15) > mean(60, .35, .5) + .1)
})

test('cold exposure puts ice back, and the reason says so', () => {
  const set = ice({ freeze: 0, airTemp: -12, iceHours: 4.1, iceGrowth: 0, routes: {} })
  const say = (s, time = 0, running = true) => m.iceReason(s, m.airState(s, time), time, running)
  const now = m.airState(set, 0)
  assert.ok(now.freeze > 25 && now.freeze < 26)
  assert.equal(say(set), '4.1 h at -12 °C alone freezes 25%')
  assert.equal(say({ ...set, freeze: 45 }), '4.1 h at -12 °C added 7%')
  assert.equal(say({ ...set, freeze: 39, iceHours: 0 }), 'No cold exposure')
  assert.match(say({ ...set, freeze: 39, airTemp: 6 }), /^4\.1 h at 6 °C melted \d+%$/)
  assert.equal(say({ ...set, routes: { freeze: 1 } }), 'Moving with an LFO or sidechain')
  // Time lapse counts from the running clock, and can close the falls alone.
  const lapse = { ...set, airTemp: -28, iceHours: 3, iceGrowth: .72 }
  assert.equal(say(lapse, 100, false), '75.0 h at -28 °C alone freezes 100%, time lapse paused')
})

test('every setting of the Ice waterfall folder belongs to Icicle', () => {
  assert.equal(new Set(m.icicleKeys).size, 14)
  for (const key of m.icicleKeys) assert.equal(m.instrumentFor(key), 'icicle', key)
})
