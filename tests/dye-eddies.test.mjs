import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { globalsLength, m } from './gpu-commands.mjs'

const candy = m.preset(m.presets.findIndex((p) => p.name === 'Ribbon Candy, Still Warm'))
const run = (s, seconds) => {
  const sim = new m.Simulation()
  for (let i = 0; i < seconds / m.STEP; i++) sim.tick(s)
  return sim
}
const list = (data, from) => {
  const eddies = [], n = m.dyeEddyStride
  for (let i = from + n; i < from + m.dyeEddyList && data[i + 2]; i += n) eddies.push([...data.subarray(i, i + 6)])
  return { box: data.subarray(from, from + 4), eddies }
}
const read = (s, sim, active) => {
  const data = m.dyeEddies(s, sim.dye, sim.transit, sim.time, active)
  return { pool: list(data, 0), splash: list(data, m.dyeEddyList), data }
}

test('landing eddies are off unless a scene asks for them', () => {
  const s = { ...candy, dyeCurls: 0 }
  const sim = run(s, 4)
  assert.equal(m.defaults.dyeCurls, 0)
  assert.ok(read(s, sim).data.every((x) => x === 0))
  assert.ok(read(candy, sim, false).data.every((x) => x === 0))
  assert.ok(read({ ...candy, dyeEnabled: false }, sim).data.every((x) => x === 0))
})

test('the candy pool and its splash hold many eddies that turn both ways inside their bounds', () => {
  const { pool, splash } = read(candy, run(candy, 8))
  assert.ok(pool.eddies.length > 80, `${pool.eddies.length} in the pool`)
  assert.ok(splash.eddies.length > 120, `${splash.eddies.length} at the splash`)
  assert.ok(pool.eddies.some((e) => e[4] > 1.3), 'some are folds')
  for (const { box, eddies } of [pool, splash]) {
    assert.ok(eddies.length <= m.dyeEddyLimit)
    assert.ok(eddies.some((e) => e[3] > 1) && eddies.some((e) => e[3] < -1))
    for (const [x, z, round, turn, stretch] of eddies) {
      const radius = round * stretch
      assert.ok(radius >= 0.005 && radius < 0.65, `radius ${radius}`)
      assert.ok(Math.abs(turn) < 9)
      assert.ok(x - radius > box[0] - 1e-3 && x + radius < box[2] + 1e-3)
      assert.ok(z - radius > box[1] - 1e-3 && z + radius < box[3] + 1e-3)
    }
  }
})

test('eddies drift and wind up without a jump, and a held or restored print keeps them', () => {
  const sim = run(candy, 8)
  let before = read(candy, sim)
  for (let n = 0; n < 60; n++) {
    sim.tick(candy)
    const now = read(candy, sim)
    for (const key of ['pool', 'splash']) for (const e of now[key].eddies) {
      // An eddy is new when it lands. Everything wound up has to come from somewhere.
      // The farthest ones open and close by size, too small to see.
      if (Math.abs(e[3]) < 1.6 || e[2] < 0.03) continue
      const near = Math.min(...before[key].eddies.map((b) => Math.hypot(b[0] - e[0], b[1] - e[1]) + 0.05 * Math.abs(b[3] - e[3])))
      assert.ok(near < 0.09, `${key} jump of ${near}`)
    }
    before = now
  }
  const copy = new m.DyeFlow()
  copy.restore(sim.dye.snapshot())
  assert.deepEqual(m.dyeEddies(candy, copy, sim.transit, sim.time), read(candy, sim).data)
})

test('each eddy slider does what it says', () => {
  const sim = run(candy, 8)
  // Compare against fixed values, so that the scene stays free to change.
  const base = { dyeSplash: 70, dyeSplashSize: 0.06, dyeThrow: 0.2, dyeSplashReach: 1.7, dyePairs: 60, dyeCurlCount: 44,
    dyeCurlSize: 1, dyeCurlReach: 12, dyeCurlTurns: 1, dyeCurlStart: 1, dyeFolds: 50 }
  const look = (patch) => read({ ...candy, ...base, ...patch }, sim)
  const mean = (list, k) => list.eddies.reduce((sum, e) => sum + Math.abs(e[k]), 0) / list.eddies.length
  const usual = look({})
  assert.equal(look({ dyeSplash: 0 }).splash.eddies.length, 0)
  assert.equal(look({ dyeCurlCount: 0 }).pool.eddies.length, 0)
  assert.ok(mean(look({ dyeSplashSize: 0.12 }).splash, 2) > 1.5 * mean(usual.splash, 2))
  assert.ok(mean(look({ dyeCurlSize: 2 }).pool, 2) > 1.5 * mean(usual.pool, 2))
  assert.ok(look({ dyeSplashReach: 0.6 }).splash.eddies.length < usual.splash.eddies.length)
  assert.ok(look({ dyeCurlReach: 3 }).pool.eddies.length < usual.pool.eddies.length)
  const wide = ({ box }) => box[2] - box[0]
  assert.ok(wide(look({ dyeThrow: 1 }).splash) > wide(look({ dyeThrow: 0 }).splash) + 0.3)
  assert.ok(Math.abs(mean(look({ dyeCurlTurns: 2 }).pool, 3) / mean(usual.pool, 3) - 2) < 0.1)
  assert.ok(mean(look({ dyeCurlStart: 4 }).splash, 3) < mean(usual.splash, 3))
  assert.ok(look({ dyeFolds: 0 }).pool.eddies.every((e) => e[4] < 1.2))
  assert.notDeepEqual(look({ dyePairs: 0 }).data, usual.data)
})

test('dye lands where the swinging cords touch, only when asked', () => {
  const sim = run(candy, 8)
  const at = (patch, u) => m.dyeCurrent({ ...candy, ...patch }, sim.transit, sim.time).touch(u)
  const still = at({ dyeFoot: 0 }, 0.2), swung = at({}, 0.2)
  assert.deepEqual(still, m.dyeCurrent(candy, sim.transit, sim.time).land(0.2))
  const away = Math.hypot(swung.x - still.x, swung.z - still.z)
  assert.ok(away > 0.02 && away < 0.5, `${away} m`)
  assert.deepEqual(at({ ...m.withLiquid('Water') }, 0.2), at({ ...m.withLiquid('Water'), dyeFoot: 0 }, 0.2))
})

test('the map of each list names every eddy that reaches a place, in order', () => {
  const { data } = read({ ...candy, dyeSplash: 100, dyeCurlCount: 100, dyeSplashSize: 0.15 }, run(candy, 8))
  const n = m.dyeGridSide, depth = m.dyeGridDepth
  let named = 0, all = 0
  for (const from of [0, m.dyeEddyList]) {
    const { box, eddies } = list(data, from)
    const map = m.dyeGrid(data, from, box, new Float32Array(depth * n * n))
    for (let k = 0; k < 4000; k++) {
      const x = box[0] + (box[2] - box[0]) * ((k * 0.754877) % 1), z = box[1] + (box[3] - box[1]) * ((k * 0.569840) % 1)
      const cell = Math.floor(n * (z - box[1]) / (box[3] - box[1])) * n + Math.floor(n * (x - box[0]) / (box[2] - box[0]))
      const names = [...map.subarray(depth * cell, depth * (cell + 1))].filter(Boolean)
      all += eddies.length
      named += names[0] < 0 ? eddies.length : names.length
      if (names[0] < 0) continue
      assert.deepEqual(names, names.toSorted((a, b) => a - b))
      for (const [i, e] of eddies.entries())
        if (Math.hypot(x - e[0], z - e[1]) < e[2] * e[4]) assert.ok(names.includes(i + 1))
    }
  }
  assert.ok(named < all / 8, `a pixel tries ${(named / 8000).toFixed(1)} of ${(all / 8000).toFixed(1)} eddies`)
})

test('the shader reads every eddy without growing the shared uniforms', () => {
  assert.ok(readFileSync('src/gpu/dye.wgsl', 'utf8').includes(`i>${m.dyeEddyLimit}`))
  assert.ok(m.dyeEddyLimit < 256 && m.dyeGridSide ** 2 < 192 * 1.5, 'the rows fit the smallest atlas')
  assert.ok(globalsLength <= 4096)
})
