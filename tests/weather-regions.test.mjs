import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'

const locations = m.regionalWeather
const weather = [
  'weather',
  'rain',
  'slant',
  'fallSpeed',
  'flakes',
  'fluff',
  'wind',
  'gust',
  'gustPeriod',
  'breeze',
  'mistDrift',
  'mist',
  'veil',
  'haze',
  'wetness',
  'lightning',
]

test('regional weather is fully editable, bounded, and never enables flashes', () => {
  assert.ok(locations.length >= 14)
  assert.equal(new Set(locations.map((p) => p.name)).size, locations.length)
  assert.equal(new Set(locations.map((p) => JSON.stringify(p.patch))).size, locations.length)
  for (const { name, patch } of locations) {
    assert.deepEqual(Object.keys(patch).sort(), weather.slice().sort(), name)
    assert.ok(m.weatherTypes.includes(patch.weather))
    assert.equal(patch.lightning, 0)
    for (const [key, value] of Object.entries(patch)) {
      if (key === 'weather') continue
      const [, min, max, step] = m.controls[key]
      assert.ok(value >= min && value <= max, name + ' ' + key)
      assert.ok(Math.abs(Math.round((value - min) / step) * step + min - value) < 1e-6, name + ' ' + key)
    }
  }
})

test('regional presets affect air and water, persist in scene data and leave unrelated settings alone', () => {
  const base = { ...m.defaults, lightning: 92 }
  for (const { name, patch } of locations) {
    const s = m.applyPatch(base, patch)
    assert.deepEqual(s, { ...base, ...patch }, name)
    assert.equal(
      m.rainStrikes(s, 1) > 0,
      ['Rain', 'Sideways rain', 'Drizzle', 'Hail'].includes(s.weather),
      name,
    )
    assert.ok(Number.isFinite(m.gustAtOrigin(s, 12.4)), name)
    const saved = m.validateSettings(JSON.parse(JSON.stringify(s)))
    for (const key of weather) assert.equal(saved[key], s[key], name + ' ' + key)
    for (const other of locations) {
      assert.deepEqual({ ...other.patch, ...patch }, patch)
    }
  }
})

test('every scene accepts a regional weather change without a camera, theme, sound or liquid change', () => {
  for (let i = 0; i < m.presets.length; i++) {
    const base = m.preset(i)
    const { patch } = locations[i % locations.length]
    const next = m.applyPatch(base, patch)
    for (const key of Object.keys(base)) {
      if (!weather.includes(key)) assert.deepEqual(next[key], base[key], m.presets[i].name + ' ' + key)
    }
  }
})
