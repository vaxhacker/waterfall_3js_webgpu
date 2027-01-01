import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './packages/waterfall-core/src/ui/flood-cycle'
      export * from './packages/waterfall-core/src/ui/flood-view'
      export { inPicture, wholeScene } from './packages/waterfall-core/src/sim/scene-crop'
      export { defaults } from './packages/waterfall-core/src/sim/settings'
      export { instruments } from './packages/waterfall-core/src/ui/instrument-catalog'
      export { PerspectiveCamera } from 'three'`,
    resolveDir: '.', loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.css': 'text', '.webp': 'dataurl' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)
const on = patch => ({ ...m.defaults, floodEnabled: true, ...patch })
/** A pool eight meters wide between two straight banks. */
const pool = { at: x => Math.abs(x + .72) > 4 ? 1.4 + Math.abs(x + .72) - 4 : -1 }
const look = (x, y, z, tx = -.72, ty = 2, tz = -2.9) => {
  const camera = new m.PerspectiveCamera(50, 1.6)
  camera.position.set(x, y, z)
  camera.lookAt(tx, ty, tz)
  camera.updateMatrixWorld()
  return camera
}

test('Flood Memory holds every flood setting', () => {
  assert.equal(m.floodKeys.length, 11)
  assert.deepEqual([...m.floodKeys].sort(), Object.keys(m.defaults).filter(key => key.startsWith('flood')).sort())
  assert.deepEqual(m.instruments.flood.keys, m.floodKeys)
})

test('the state follows one flood from rise to drying', () => {
  const s = on({ floodPeriod: 100, floodHold: 20 }), { crest, turn, low } = m.floodTimes(s)
  assert.deepEqual([crest - 1, turn - 1, low - 1, 99, 101].map(t => m.floodState(s, t)), ['Flooding', 'High water', 'Draining', 'Drying', 'Flooding'])
  assert.equal(m.floodState({ ...s, floodPulse: 0 }, 5), 'Steady')
  assert.equal(m.floodState({ ...s, floodEnabled: false }, 5), 'Off')
  assert.equal(m.floodState({ ...s, hardFloor: true }, 5), 'Hard floor')
  assert.equal(m.floodState({ ...s, worksEnabled: true, riverEnabled: true }, 5), 'HEADWORKS')
})

test('the strip runs from one flood to the next, with drying as long as the rock takes', () => {
  const shape = patch => m.floodShape(on(patch), 600, 60)
  const { line, x } = shape({})
  assert.equal(line[0].split(',')[0], '0.0')
  assert.equal(line.at(-1).split(',')[0], '600.0')
  assert.equal(line[0].split(',')[1], line.at(-1).split(',')[1])
  const quick = shape({ floodDry: 2 }), slow = shape({ floodDry: 4 }), endless = shape({ floodDry: 100 })
  assert.ok(Math.abs((slow.dried - slow.leaves) / (quick.dried - quick.leaves) - 2) < 1e-9)
  assert.equal(x(endless.dried), 600)
  assert.ok(endless.damp.at(-1) > .7 && quick.damp.at(-1) < .05)
  for (const { line, damp } of [shape({}), shape({ floodPulse: 0 }), shape({ floodBase: 1.4 })]) {
    assert.ok(line.every(point => point.split(',').every(n => Number.isFinite(+n))))
    assert.ok(damp.every(wet => wet >= 0 && wet <= 1))
  }
})

test('the view finds rock at the waterline and keeps it while the camera drifts', () => {
  const camera = look(-.72, 3, 9), shore = m.findShore(pool, camera)
  assert.ok(shore && Math.abs(Math.abs(shore.x + .72) - 4) < .2)
  const drifted = look(-.6, 3, 9)
  assert.equal(m.findShore(pool, drifted, shore), shore)
  const cut = m.shoreCrop(camera, 1.25, shore), at = m.inPicture(camera, shore.x, .6, shore.z)
  assert.ok(Math.abs(at.x - cut.x) < cut.width / 2 && Math.abs(at.y - cut.y) < cut.height / 2)
  const { zero, rise, seen } = m.levelScale(cut, camera, shore)
  assert.ok(seen)
  for (const level of [0, .4, 1.4]) {
    const point = m.inPicture(camera, shore.x, level, shore.z)
    assert.ok(Math.abs(zero - rise * level - (.5 + (point.y - cut.y) / cut.height)) < .03, String(level))
  }
})

test('without a shore in view the grips still work, and no line is drawn', () => {
  const away = look(-.72, 3, 9, -.72, 3, 40)
  assert.equal(m.findShore(pool, away), undefined)
  const { zero, rise, seen } = m.levelScale(m.shoreCrop(away, 1.25), away)
  assert.equal(seen, false)
  assert.ok(zero < 1 && rise > 0 && zero - rise * 1.4 > 0)
})
