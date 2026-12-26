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
  'weatherCycle',
  'stormClouds',
]

test('regional weather is fully editable, bounded, and never enables flashes', () => {
  assert.ok(locations.length >= 14)
  assert.equal(new Set(locations.map((p) => p.name)).size, locations.length)
  assert.equal(new Set(locations.map((p) => JSON.stringify(p.patch))).size, locations.length)
  for (const { name, patch } of locations) {
    assert.deepEqual(Object.keys(patch).sort(), weather.slice().sort(), name)
    assert.ok(m.weatherTypes.includes(patch.weather))
    assert.equal(patch.lightning, 0)
    assert.equal(patch.weatherCycle, false)
    for (const [key, value] of Object.entries(patch)) {
      if (key === 'weather' || key === 'weatherCycle') continue
      const [, min, max, step] = m.controls[key]
      assert.ok(value >= min && value <= max, name + ' ' + key)
      assert.ok(Math.abs(Math.round((value - min) / step) * step + min - value) < 1e-6, name + ' ' + key)
    }
  }
})

test('regional presets affect air and water, persist in scene data and leave unrelated settings alone', () => {
  const base = { ...m.defaults, lightning: 92, stormClouds: 0, weatherCycle: true, stormPhase: 98, airTemp: 6 }
  for (const { name, patch } of locations) {
    const s = m.applyPatch(base, patch)
    assert.deepEqual(s, { ...base, ...patch }, name)
    assert.equal(m.weatherFrame(s, 0).rain, patch.rain, name + ' overrides the dry interval')
    assert.equal(
      m.rainStrikes(s, 1) > 0,
      s.weather !== 'Clear',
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

test('the station reads the rendered weather field and the current motion rates', () => {
  const keys = new Set([...weather.filter(k => k !== 'veil'), ...m.cycleKeys])
  assert.deepEqual([...m.forecastKeys].sort(), [...keys].sort())
  for (const mode of m.weatherTypes) {
    const s = { ...m.defaults, weather: mode, rain: 63, slant: -3, gravity: 9.81 / 4, fallSpeed: 2 }
    const snow = mode === 'Snow' || mode === 'Blizzard'
    const count = mode === 'Clear' ? 0 : mode === 'Blizzard' ? 28000 : mode === 'Drizzle' ? 2400 : 12500
    const drift = mode === 'Blizzard' || mode === 'Sideways rain' ? 3 : -3
    assert.equal(m.precipitationCount(s), Math.floor(count * .63))
    assert.equal(m.precipitationCount({ ...s, rain: 0 }), 0)
    assert.equal(m.precipitationDrift(s), drift)
    assert.equal(m.precipitationSpeed(s), mode === 'Clear' ? 0 : snow ? 1.28 : 8.7)
    const air = new m.Simulation().airMotion
    air.advance(s, 30, 0, 0)
    air.advance({ ...s, slant: 1, fallSpeed: 1 }, .5, 0, 0)
    const [x, y] = air.snapshot()
    assert.equal(x, 30 * drift + .5 * (drift + 4))
    assert.equal(y, 30.25)
  }
})
