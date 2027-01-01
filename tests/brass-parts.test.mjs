// The numbers behind the reusable parts of a mechanical instrument.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `export * from './packages/waterfall-core/src/sim/value-scale'
      export {controls} from './packages/waterfall-core/src/sim/settings'
      export * from './packages/waterfall-core/src/ui/settle'
      export {markSpan} from './packages/waterfall-core/src/ui/makers-mark'`,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.webp': 'dataurl' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('A dial travels its whole range and comes back to the same value', () => {
  for (const scale of [m.valueScale(-180, 180, .1), m.valueScale(.1, 10000, .001, 'log'), m.valueScale(-.1, .1, .0001, 'signed')]) {
    assert.equal(scale.to(scale.min), 0)
    assert.equal(scale.to(scale.max), 1)
    assert.equal(scale.to(scale.max * 2), 1)
    let last = -Infinity
    for (let p = 0; p <= 1; p += .05) {
      const value = scale.from(p)
      assert.ok(value > last)
      assert.ok(Math.abs(scale.to(value) - p) < 1e-9)
      last = value
    }
  }
  // Slow rates get half of the travel on each side of rest.
  const rate = m.settingScale('orreryRate')
  assert.ok(Math.abs(rate.to(0) - .5) < 1e-9)
  assert.ok(rate.to(.002) > .6)
  assert.equal(rate.round(.00051), .0005)
  assert.ok(Math.abs(m.settingScale('orreryYear').to(Math.sqrt(m.controls.orreryYear[1] * m.controls.orreryYear[2])) - .5) < 1e-9)
})

test('Nudged trim settles within its limit in under two seconds', () => {
  for (const push of [-30, 4, 30]) for (const step of [1 / 240, 1 / 60, .09]) {
    let state = { angle: 0, speed: push }, time = 0, widest = 0
    while (!m.atRest(state) && time < 5) {
      state = m.swing(state, step)
      widest = Math.max(widest, Math.abs(state.angle))
      time += step
    }
    assert.ok(time < 2, `${push} at ${step}: ${time}`)
    assert.ok(widest > 0 && widest <= m.swingLimit)
  }
})

test('Reduced motion asks for no frame, and a stopped part draws its rest position once', () => {
  const saved = { matchMedia: globalThis.matchMedia, raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame }
  let calm = true, frames = 0
  const drawn = []
  globalThis.matchMedia = () => ({ get matches() { return calm } })
  globalThis.requestAnimationFrame = () => ++frames
  globalThis.cancelAnimationFrame = () => {}
  try {
    const part = new m.Settle(angle => drawn.push(angle))
    part.nudge(20)
    assert.equal(frames, 0)
    calm = false
    part.nudge(20)
    part.nudge(20)
    assert.equal(frames, 1, 'one frame at a time')
    assert.ok(part.moving)
    part.stop()
    assert.ok(!part.moving)
    assert.deepEqual(drawn, [0])
  } finally {
    globalThis.matchMedia = saved.matchMedia
    globalThis.requestAnimationFrame = saved.raf
    globalThis.cancelAnimationFrame = saved.caf
  }
})

test('The maker’s mark stays on the lower arc', () => {
  assert.ok(m.markSpan(172, 1) > 20 && m.markSpan(172, 1) < 100)
})
