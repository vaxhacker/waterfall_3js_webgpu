import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: ['settings', 'config', 'modulation', 'didgeridoo-design', 'mixer']
      .map((name) => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', minify: true, target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const keys = Object.keys(m.didgeridoo.defaults)

test('Didgeridoo stays silent until raised and has one routable strip and six complete local timbres', () => {
  const d = m.didgeridoo
  assert.equal(m.defaults.audioDidgeridoo, 0)
  assert.deepEqual(m.mixerBuses.filter(({ sources }) => sources.includes('audioDidgeridoo')).map(x => x.id), ['Didgeridoo'])
  for (const key of keys) {
    assert.ok(key.startsWith('audioDidgeridoo') && m.assignable(key))
    assert.ok(d.advice[key].length > 40)
    assert.deepEqual(d.controls[key], m.controls[key])
    assert.equal(d.defaults[key], m.defaults[key])
  }
  assert.equal(Object.keys(m.dronePresets).length, 6)
  for (const patch of Object.values(m.dronePresets)) {
    assert.deepEqual(Object.keys(patch).sort(), keys.filter(k => k !== 'audioDidgeridoo').sort())
    const restored = m.validateSettings({ ...m.defaults, ...patch, audioDidgeridoo: 47 })
    for (const [key, value] of Object.entries(patch)) assert.equal(restored[key], value)
    assert.equal(restored.audioDidgeridoo, 47)
  }
  const mapped = { ...m.defaults, ...m.editMapping(m.defaults, { key: 'audioDidgeridooVowel', bit: 16, amount: 0.6 }) }
  const quiet = m.modulate(mapped, 0, 0), loud = m.modulate(mapped, 0, 0.9)
  assert.notEqual(quiet.audioDidgeridooVowel, loud.audioDidgeridooVowel)
  assert.equal(loud.audioDidgeridoo, 0)
})

test('Drone follows the root by octaves, with independent tuning and tongue position', () => {
  for (const root of [55, 110, 220]) assert.equal(m.dronePitch(root, 0), 55)
  for (let root = 55; root <= 330; root++) {
    const hz = m.dronePitch(root, 0)
    assert.ok(hz >= 50 && hz < 100)
    assert.ok(Math.abs(m.dronePitch(root, 7) / hz - 2 ** (7 / 12)) < 1e-9)
  }
  assert.deepEqual([0, 50, 100].map(m.tongueBand), [950, 1550, 2150])
})

test('The upper vowel keeps moving while the five lower presets retain their original boost', () => {
  for (const [name, patch] of Object.entries(m.dronePresets)) {
    const vowel = patch.audioDidgeridooVowel / 100, lips = patch.audioDidgeridooLips / 100
    const boost = m.tongueBoost(vowel, lips)
    if (name === 'High tongue') assert.ok(boost > 18.5 && boost < 19)
    else assert.equal(boost, 11 + 10 * vowel + 3 * lips)
  }
  for (const lips of [0, 0.5, 1]) {
    for (let i = 1; i <= 100; i++) {
      const a = m.tongueBoost((i - 1) / 100, lips), b = m.tongueBoost(i / 100, lips)
      assert.ok(b > a && b - a <= 0.100001 && b <= 19)
    }
  }
})

test('Every pulse count spreads evenly across a bar with repeatable evolving emphasis', () => {
  for (let count = 1; count <= 16; count++) {
    const hits = []
    for (let i = 0; i < 64; i++) {
      const v = m.tongueAttack(i, count)
      assert.ok(v >= 0 && v <= 1)
      assert.equal(v, m.tongueAttack(i, count))
      if (v) hits.push(i)
    }
    assert.equal(hits.length, count * 4)
    assert.equal(hits[0], 0)
    const gaps = hits.map((step, i) => (hits[i+1] ?? 64) - step)
    assert.ok(Math.max(...gaps) - Math.min(...gaps) <= 1)
  }
  assert.notEqual(m.tongueAttack(4, 4), m.tongueAttack(20, 4))
})
