// The numbers behind the reusable parts of a mechanical instrument.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `export {wheelPositions} from './src/ui/numeral-wheel'
      export * from './src/ui/settle'
      export {markSpan} from './src/ui/makers-mark'`,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.webp': 'dataurl' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('Counter wheels carry only while the wheel to the right passes nine', () => {
  const at = value => m.wheelPositions(value, 3, 2).map(n => Number(n.toFixed(3)))
  assert.deepEqual(at(0), [0, 0, 0, 0, 0])
  assert.deepEqual(at(12.34), [0, 1, 2, 3, 4])
  assert.deepEqual(at(12.345), [0, 1, 2, 3, 4.5])
  assert.deepEqual(at(12.395), [0, 1, 2, 3.5, 9.5])
  assert.deepEqual(at(199.995), [1.5, 9.5, 9.5, 9.5, 9.5])
  assert.deepEqual(at(-7.5), at(7.5))
  // Past its last number the counter stops there.
  assert.deepEqual(at(123456), [9, 9, 9, 9, 9])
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
