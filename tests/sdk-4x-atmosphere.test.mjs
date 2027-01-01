import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { climates, temperateRadius } from '@4xsimulator/sdk/model'
      export { atmosphere, natural, nextTemperature, growthEffect } from '@4xsimulator/sdk/atmosphere'
    `,
    resolveDir: resolve('packages/waterfall-core/extensions/4x'),
  },
  alias: { '@4xsimulator/sdk': resolve('packages/waterfall-core/extensions/4x') },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  footer: { js: '//# sourceURL=4x-atmosphere.js' },
})
const { climates, temperateRadius, atmosphere, natural, nextTemperature, growthEffect } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

const garden = Object.freeze({
  name: 'Equinox', climate: 'Garden', size: 6, richness: 3, orbit: 1, phase: 0,
  owner: 0, population: 50, focus: 'Trade', level: 1, troops: [0],
})
const baseline = atmosphere(garden, 'Gold', 0, 17)

function edited(patch) {
  return { ...garden, surface: { ...natural(garden), temperature: baseline.temperature, ...patch } }
}

test('all climate defaults start in equilibrium and leave ordinary colonies unchanged', () => {
  for (const climate of climates) {
    const p = Object.freeze({ ...garden, climate })
    const env = atmosphere(p, 'Gold', 0, 17)
    assert.equal(env.climate, climate)
    assert.equal(env.temperature, env.target)
    assert.equal(nextTemperature(env), env.temperature)
    assert.equal(growthEffect(p), 0)
    for (const [key, max] of [['water', 100], ['tilt', 90], ['pressure', 500]]) {
      assert.ok(Number.isInteger(env[key]) && env[key] >= 0 && env[key] <= max, climate + ' ' + key)
    }
    assert.equal(env.forcing, 0)
    if (climate === 'Gas giant') assert.equal(env.water, 0)
  }
  assert.ok(natural({ ...garden, climate: 'Ocean' }).water > natural({ ...garden, climate: 'Desert' }).water)
})

test('stellar light follows temperate radius and orbital years follow the system clock', () => {
  for (const [star, orbit] of Object.entries(temperateRadius)) {
    const env = atmosphere({ ...garden, orbit }, star, 0, 17)
    assert.equal(env.flux, 1, star)
    assert.equal(env.target, baseline.target, star)
  }
  const outer = atmosphere({ ...garden, orbit: 4 }, 'Gold', 0, 17)
  const blue = atmosphere(garden, 'Blue', 0, 17)
  assert.equal(baseline.period, 12)
  assert.equal(outer.period, 96)
  assert.equal(blue.period, 6)
  assert.equal(outer.flux, 1 / 16)
  assert.ok(outer.target < baseline.target && baseline.target < blue.target)
})

test('tilt and orbital phase give opposite solstices and repeat each local year', () => {
  const p = edited({ tilt: 60 })
  for (const [turn, expected] of [[0, 0], [3, 60], [6, 0], [9, -60], [1203, 60]]) {
    const env = atmosphere(p, 'Gold', turn, 17)
    assert.ok(Math.abs(env.season - expected) < 1e-8, 'month ' + turn)
    assert.equal(env.target, baseline.target)
  }
  const shifted = atmosphere({ ...p, phase: Math.PI / 2 }, 'Gold', 0, 17)
  assert.ok(Math.abs(shifted.season - 60) < 1e-8)
  assert.equal(atmosphere(edited({ tilt: 0 }), 'Gold', 3, 17).season, 0)
})

test('warming and cooling approach the new equilibrium without jumping or overshooting', () => {
  for (const forcing of [-80, 80]) {
    const p = edited({ forcing })
    const target = baseline.temperature + forcing
    for (let turn = 0; turn < 240; turn++) {
      const env = atmosphere(p, 'Gold', turn, 17)
      assert.equal(env.target, target)
      const next = nextTemperature(env)
      if (turn === 0) assert.notEqual(next, target)
      if (env.temperature === target) assert.equal(next, target)
      else if (forcing > 0) assert.ok(env.temperature < next && next <= target)
      else assert.ok(env.temperature > next && next >= target)
      p.surface.temperature = next
    }
    assert.equal(p.surface.temperature, target)
  }
})

test('water slows the response and denser air raises the equilibrium', () => {
  const env = patch => atmosphere(edited({ forcing: 40, ...patch }), 'Gold', 0, 17)
  assert.ok(nextTemperature(env({ water: 100 })) < nextTemperature(env({ water: 0 })))
  assert.ok(env({ pressure: 500 }).target > env({ pressure: 0 }).target)
})

test('colony growth uses current conditions and combines heat, water, air and tilt penalties', () => {
  assert.equal(growthEffect(edited({ temperature: 28, forcing: 80 })), 2)
  assert.equal(growthEffect(edited({ temperature: 29 })), 1)
  assert.equal(growthEffect(edited({ temperature: 29, water: 10 })), 0)
  assert.equal(growthEffect(edited({ temperature: 29, water: 10, pressure: 40 })), -2)
  assert.equal(growthEffect(edited({ temperature: 29, water: 10, pressure: 40, tilt: 90 })), -3)
})

test('extreme orbits and controls keep each climate within save and growth limits', () => {
  for (const climate of climates) {
    for (const [star, orbit, temperature, pressure, forcing] of [
      ['Pulsar', 100, 500, 0, -80],
      ['Blue', 0.1, -240, 500, 80],
    ]) {
      const water = climate === 'Gas giant' || pressure === 0 ? 0 : 100
      const p = { ...edited({ water, pressure, forcing, temperature, tilt: 90 }), climate, orbit }
      const env = atmosphere(p, star, Number.MAX_SAFE_INTEGER - 1, 0xffffffff)
      assert.equal(env.turn, Number.MAX_SAFE_INTEGER - 1)
      assert.equal(env.seed, 0xffffffff)
      assert.equal(env.temperature, temperature)
      assert.ok(Math.abs(env.season) <= 90)
      assert.ok(Number.isFinite(env.flux) && env.flux > 0)
      assert.ok(Number.isFinite(env.period) && env.period > 0)
      assert.ok(env.target >= -240 && env.target <= 500)
      const next = nextTemperature(env)
      assert.ok(next >= -240 && next <= 500)
      assert.ok(Math.abs(next - env.target) <= Math.abs(temperature - env.target))
      const growth = growthEffect(p)
      assert.equal(growth, climate === 'Gas giant' ? 0 : -3)
    }
  }
})
