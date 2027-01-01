import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

const { outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/src/sim/light-edit.ts'],
  bundle: true, format: 'esm', write: false,
})
const { nudgeLight, placeLight, lampExample } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

test('each lamp pad changes only its declared axes and obeys the exact control limits', () => {
  for (const id of m.fixtures) {
    const xy = (x, z) => placeLight(id, 'source', x, z)
    assert.deepEqual(xy(1.24, -3.36), { [`${id}X`]: 1.2, [`${id}Z`]: -3.4 })
    assert.deepEqual(xy(-300, 200), { [`${id}X`]: -18, [`${id}Z`]: 20 })
    assert.deepEqual(placeLight(id, 'height', 0, -28), { [`${id}Y`]: 22 })
    assert.deepEqual(placeLight(id, 'height', 0, 4), { [`${id}Y`]: -2 })
    assert.deepEqual(placeLight(id, 'bearing', 0, 0), {})
    assert.deepEqual(placeLight(id, 'tilt', NaN, 35), {})
    assert.deepEqual(placeLight(id, 'source', 1, Infinity), {})
    const s = { ...m.defaults, [`${id}X`]: 0, [`${id}Z`]: -1.3, [`${id}Y`]: 21.7 }
    assert.deepEqual(nudgeLight(s, id, 'source', 'ArrowUp', false), { [`${id}Z`]: -1.4 })
    assert.deepEqual(nudgeLight(s, id, 'source', 'ArrowRight', true), { [`${id}X`]: 1 })
    assert.deepEqual(nudgeLight(s, id, 'height', 'ArrowUp', true), { [`${id}Y`]: 22 })
    assert.deepEqual(nudgeLight(s, id, 'tilt', 'Home', false), { [`${id}Tilt`]: -90 })
    assert.deepEqual(nudgeLight(s, id, 'bearing', 'End', false), { [`${id}Azimuth`]: 180 })
    assert.equal(nudgeLight(s, id, 'tilt', 'Tab', false), undefined)
  }
})

test('dragging either dial aims the renderer upstream, across the banks or vertically', () => {
  for (const [i, id] of m.fixtures.entries()) {
    for (const [x, y, angle] of [[0, -20, 0], [20, 0, 90], [-20, 0, -90], [0, 20, 180]]) {
      const bearing = placeLight(id, 'bearing', x, y)
      assert.deepEqual(bearing, { [`${id}Azimuth`]: angle })
      for (const [u, v, tilt] of [[20, 0, 0], [20, 20, -45], [0, -20, 90], [0, 20, -90]]) {
        const patch = placeLight(id, 'tilt', u, v)
        assert.deepEqual(patch, { [`${id}Tilt`]: tilt })
        const values = m.lampUniforms({ ...m.defaults, ...bearing, ...patch })
        const [dx, dy, dz] = values.slice(12 * i + 4)
        const length = Math.hypot(u, v)
        assert.ok(Math.abs(dx - x / 20 * u / length) < 1e-9)
        assert.ok(Math.abs(dy + v / length) < 1e-9)
        assert.ok(Math.abs(dz - y / 20 * u / length) < 1e-9)
      }
    }
  }
})

test('the illustrative failure trace agrees with renderer power for every lamp, including reduced motion', () => {
  for (const [i, id] of m.fixtures.entries()) {
    const s = {
      ...m.defaults, tubeMotion: 1, tubeFlicker: .18, tubeFailures: 1, tubeFault: 1,
      tubeRate: .75, tubeFaultTime: 9, tubeOut: .31, tubeMinimum: .01,
      [`${id}Ballast`]: 80, [`${id}Power`]: 47,
    }
    const trace = lampExample(s, id, false)
    assert.ok(trace.starting)
    assert.equal(trace.seconds, 9)
    assert.ok(Math.min(...trace.levels) < .23)
    assert.ok(Math.max(...trace.levels) > .96)
    for (const [k, level] of trace.levels.entries()) {
      const restartTurns = k / (trace.levels.length - 1)
      const pack = m.fixtureData(s, { restartTurns, ballastTurns: restartTurns * trace.seconds * s.tubeRate })
      assert.equal(pack[i * 12 + 3], level * 47)
    }
    for (const steady of [lampExample(s, id, true), lampExample({ ...s, [`${id}Ballast`]: 0 }, id, false)]) {
      assert.ok(!steady.starting)
      assert.ok(steady.levels.every(level => level === 1))
    }
  }
})
