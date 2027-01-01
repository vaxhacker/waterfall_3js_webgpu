import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  absWorkingDir: resolve('packages/waterfall-core/music'),
  entryPoints: ['@waterfallmusic/sdk/guitar/preamp'],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
})
const { cascade } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

const rate = 192000
const drive = 1.2 * 10 ** (18 / 20)
const db = ratio => 20 * Math.log10(ratio)
const families = [0, 1, 2, 3]
const valves = [0, 1]
const stage = (family, valve, direct, recovery = 0) =>
  cascade(rate, family, valve, 18, 1, 0.6, 0.6, recovery, direct)

test('vintage inputs default to Coupled and only that circuit uses Recovery', () => {
  for (const family of families) for (const valve of valves) {
    const legacy = cascade(rate, family, valve, 18, 1, 0.6, 0.6)
    const coupled = stage(family, valve, false)
    const fast = stage(family, valve, false, 1)
    const direct = stage(family, valve, true)
    const parked = stage(family, valve, true, 1)
    let change = 0
    for (let i = 0; i < 2048; i++) {
      const x = Math.sin(i * 0.03)
      const y = coupled.tick(x)
      assert.equal(legacy.tick(x), y)
      change = Math.max(change, Math.abs(fast.tick(x) - y))
      assert.equal(direct.tick(x), parked.tick(x))
    }
    assert.ok(change > 1e-4)
  }
})

function magnitude(n, hz, sample) {
  let c = 0, s = 0
  for (let i = 0; i < n; i++) {
    const angle = 2 * Math.PI * hz * i / rate
    const y = sample(Math.sin(angle))
    c += Math.cos(angle) * y
    s += Math.sin(angle) * y
  }
  return Math.hypot(c, s)
}

// A 75 mV probe begins at the final zero crossing of a 7.5 V burst.
// Subtract the same burst's tail before comparing to the probe from rest.
function afterBurst(family, valve, direct, hz, cycles, sign) {
  const probe = stage(family, valve, direct)
  const tail = stage(family, valve, direct)
  const quiet = stage(family, valve, direct)
  const n = Math.round(rate * cycles / hz)
  for (let i = 0; i < n; i++) {
    const x = sign * 7.5 / drive * Math.sin(2 * Math.PI * cycles * i / n)
    probe.tick(x)
    tail.tick(x)
  }
  const h1 = fn => magnitude(rate / 50, 1000, sine => fn(0.075 / drive * sine))
  return db(h1(x => probe.tick(x) - tail.tick(0)) / h1(quiet.tick))
}

test('Direct preserves a quiet attack after overload while the second grid still has memory', () => {
  for (const family of families) for (const valve of valves) {
    const direct = afterBurst(family, valve, true, 1000, 35, 1)
    const coupled = afterBurst(family, valve, false, 1000, 35, 1)
    const label = [family, valve, direct, coupled]
    assert.ok(Math.abs(direct) < 0.5 && Math.abs(direct) < Math.abs(coupled), label)
    if (valve === 0) assert.ok(coupled < -10)
  }
  // US narrow, 12AX7. The interstage 100 nF link and conducting grids
  // still distinguish which half-cycle ends a 55 Hz burst.
  const gains = [1, -1].map(sign => afterBurst(0, 0, true, 55, 3, sign))
  assert.ok(Math.abs(gains[0] + 0.30) < 0.1 && Math.abs(gains[1] + 1.80) < 0.1, gains)
})

test('Direct retains more 30 Hz signal than either end of the coupled Recovery range', () => {
  for (const valve of valves) {
    function tone(direct, recovery) {
      const amp = stage(0, valve, direct, recovery)
      const tick = sine => amp.tick(0.0075 / drive * sine)
      for (let i = -rate / 4; i < 0; i++) tick(Math.sin(2 * Math.PI * 30 * i / rate))
      return magnitude(rate / 10, 30, tick)
    }
    const direct = tone(true, 0)
    const regular = db(direct / tone(false, 0))
    const fast = db(direct / tone(false, 1))
    assert.ok(regular > 0.2 && regular < 0.35, regular)
    assert.ok(fast > 3.3 && fast < 3.7, fast)
  }
})

test('Direct lets a DC input change bias while the output capacitor blocks the offset', () => {
  for (const family of families) for (const valve of valves) {
    const direct = stage(family, valve, true)
    const levels = []
    for (const x of [2 / drive, -2 / drive]) {
      for (const bad of [NaN, Infinity, -Infinity, Number.MAX_VALUE]) assert.equal(direct.tick(bad), 0)
      let peak = 0, tail = 0
      for (let i = 0; i < rate / 2; i++) {
        const y = Math.abs(direct.tick(x))
        peak = Math.max(peak, y)
        if (i >= rate / 2 - 192) tail = Math.max(tail, y)
      }
      assert.ok(peak > 0.01 && peak < 5 && tail < 0.002, [family, valve, x, peak, tail])
      // Add a quiet pilot while holding each DC voltage. A first grid
      // isolated from the offset would return to the same operating point.
      levels.push(magnitude(rate / 50, 1000, sine => direct.tick(x + 0.0075 / drive * sine)))
    }
    assert.ok(db(levels[0] / levels[1]) > 0.5, [family, valve, ...levels])
  }
})
