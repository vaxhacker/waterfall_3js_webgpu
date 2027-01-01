/** Numerical reference for the optional tape formulations, in normalized
 * field units. Direct scalar ODE solution independent of the worklet's
 * coupled exponential integrator. See docs/audio/VALVES.md. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/src/audio/oxide.ts'], platform: 'node', bundle: true, minify: true, format: 'esm', write: false,
})
const { oxide } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

// Jiles–Atherton differential susceptibility. Chowdhury, DAFx-19,
// equation 18 with H as independent variable on each monotone section.
function reference(stock, bias, step = .002) {
  const alpha = .003, k = (stock === 1 ? .32 : .21) * (1 - .26 * bias)
  const c = (stock === 1 ? .69 : .78) + .08 * bias
  function rate(field, m, direction) {
    const q = 3 * (field + alpha * m)
    const near = Math.abs(q) < .025
    const target = near ? q * (1 / 3 + q*q * (-1 / 45 + q*q * (2 / 945 - q*q / 4725))) : 1 / Math.tanh(q) - 1 / q
    const slope = near ? 1 + q*q * (-.2 + q*q * (2 / 63 - q*q / 225)) : 3 * (1 / (q*q) - 1 / Math.sinh(q) ** 2)
    const gap = target - m
    const moving = gap * direction > 0 ? (1 - c) * gap / ((1 - c) * direction * k - alpha * gap) : 0
    return (moving + c * slope) / (1 - c * alpha * slope)
  }
  let old = 0, moment = 0
  return field => {
    const n = Math.ceil(Math.abs(field - old) / step)
    if (!n) return moment
    const width = (field - old) / n, direction = Math.sign(width)
    for (let i = 0; i < n; i++) {
      const x = old + i * width
      const a = rate(x, moment, direction)
      const b = rate(x + width / 2, moment + width * a / 2, direction)
      const d = rate(x + width / 2, moment + width * b / 2, direction)
      const e = rate(x + width, moment + width * d, direction)
      moment += width * (a + 2*b + 2*d + e) / 6
    }
    old = field
    return moment
  }
}

test('both coatings follow an independent RK4 solve from quiet reversals to deep saturation', () => {
  for (const stock of [1, 2]) for (const bias of [-1, 0, 1]) {
    const drive = stock === 1 ? 8.35 : 5.95
    for (const peak of [.1, .5, 2, 5, 8]) for (const period of [8, 16, 32, 128, 512]) {
      const magnet = oxide(96000), solve = reference(stock, bias)
      const fine = peak === 2 && period === 16 ? reference(stock, bias, .0005) : undefined
      magnet.set(stock, bias, 1)
      let error = 0, power = 0, max = 0
      for (let i = 0; i <= period * 2; i++) {
        const field = peak * Math.sin(2 * Math.PI * i / period)
        const expected = solve(field)
        if (fine) assert.ok(Math.abs(fine(field) - expected) < 2e-7)
        magnet.tick(field / drive, 0)
        const miss = magnet.magnetization - expected
        error += miss * miss
        power += expected * expected
        max = Math.max(max, Math.abs(miss))
      }
      const info = { stock, bias, peak, period, max, db: 10 * Math.log10(error / power) }
      assert.ok(max < .0001 && info.db < -80, JSON.stringify(info))
    }
  }
})

test('nested tape loops retain polarity and the state is independent of the traversal speed', () => {
  const fields = [0, 2, .1, .6, .15, .32, .12, .19, .13, .19, 0, -2, 0, 8, -8, 5, -1e-8, 0]
  for (const stock of [1, 2]) {
    const drive = stock === 1 ? 8.35 : 5.95
    const a = oxide(64000), b = oxide(192000)
    a.set(stock, -.5, 1)
    b.set(stock, -.5, 1)
    const solve = reference(stock, -.5)
    for (const field of fields) {
      a.tick(field / drive, 0)
      b.tick(-field / drive, 0)
      assert.ok(Math.abs(a.magnetization - solve(field)) < .0003)
      assert.ok(Math.abs(a.magnetization + b.magnetization) < 1e-13)
      const held = a.magnetization
      for (let i = 0; i < 96; i++) a.tick(field / drive, 0)
      assert.equal(a.magnetization, held)
    }
    a.clear()
    assert.equal(a.magnetization, 0)
    for (const field of [0, 1e-24, 1e-15, 1e-9]) {
      a.tick(field / drive, 0)
      assert.ok(Math.abs(a.magnetization) <= field)
    }
  }
})

test('moving bias, drive and stock stay bounded through abrupt clipped reversals and release to dry', () => {
  for (const rate of [16000, 88200, 96000, 192000]) {
    const magnet = oxide(rate)
    for (let block = 0; block < 100; block++) {
      magnet.set((block % 2) + 1, block % 7 < 3 ? -1 : 1, block % 5 ? 1 : .14)
      for (let i = 0; i < 128; i++) {
        const v = i % 11 === 0 ? 0 : (i % 2 ? 1 : -1) * (block % 3 ? 7 : 1e-6)
        const out = magnet.tick(v, .17)
        assert.ok(Number.isFinite(out) && Math.abs(magnet.magnetization) <= 1)
      }
    }
    magnet.set(0, 0, 0)
    for (let i = 0; i < rate / 64; i++) magnet.tick(0, 0)
    assert.equal(magnet.active, false)
    assert.equal(magnet.tick(.9, .27), .27)
    assert.equal(magnet.magnetization, 0)
  }
})
