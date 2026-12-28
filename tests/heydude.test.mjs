import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { poses, stride, walk } from '../build/horse/poses.mjs'
import { build as horse } from '../build/horse/model.mjs'
import { render } from '../build/horse/finish.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/ui/ranch/herd'
      export * from './src/ui/study/measure'
      export { default as studies } from './src/ui/ranch/guides.json'
      export { findApps, familyOf } from './src/ui/app-directory'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('the Scene menu finds the ranch by subject or by name', () => {
  assert.equal(m.familyOf('heydude'), 'Scene')
  for (const query of ['horses', 'hey dude', 'muzzle', 'ranch']) assert.ok(m.findApps(query).ids.includes('heydude'))
})

test('every printed pose has measurable arcs in the same uncropped frame', () => {
  assert.equal(poses.length, 15)
  assert.equal(m.herd.length, poses.length)
  assert.equal(m.studies.length, poses.length)
  assert.equal(m.studies.flat().length, 95)
  for (const studies of m.studies) {
    assert.ok(studies.length)
    for (const { points, labels } of studies) {
      assert.equal(labels.length, 3)
      const measurement = m.measure(points)
      const { arc, degrees, p } = measurement
      assert.ok(degrees > 0 && degrees < 180)
      assert.ok(Math.abs(Math.abs(arc.span) + 2 * degrees * Math.PI / 180 - 2 * Math.PI) < 1e-6)
      const crop = m.detailFrame(measurement)
      for (const { x, y } of p) {
        const distance = Math.hypot(x - arc.center.x, y - arc.center.y)
        assert.ok(Math.abs(distance - arc.r) < .001)
        const u = x * crop.scale - crop.x, v = y * crop.scale - crop.y
        assert.ok(u >= 0 && u <= 1000 && v >= 0 && v <= 1000 / 1.5, JSON.stringify(points))
      }
    }
  }
  assert.equal(m.measure([[0, 0], [1, 1], [2, 2]]).arc, null)
})

test('the three transports cover their own sheet cells and never cross into another track', () => {
  const cells = (i) => [...new Set(m.motion[i].frames)]
  assert.equal(stride.length, 45)
  assert.deepEqual([...cells(1), ...cells(0), ...cells(10)], Array.from({ length: 66 }, (_, i) => i))
  assert.deepEqual(stride[15].pts, poses[1].pts)
})

test('the walk alternates sides with no sliding or flight during support', () => {
  for (const { pts, support } of stride) {
    assert.ok(support.filter(Boolean).length >= 2)
    for (let i = 0; i < 4; i++) assert.equal(pts[i * 3 + 2][1] === 631, support[i])
  }
  const a = walk(.01), b = walk(.51)
  assert.deepEqual(a.support, [b.support[1], b.support[0], b.support[3], b.support[2]])
  const delta = walk(.02)
  for (const leg of [0, 1, 2]) {
    const toe = leg * 3 + 2
    assert.ok(Math.abs(a.pts[toe][0] - delta.pts[toe][0] - 4) < .0001)
  }
})

test('the rig produces a shaded frame, a blinking eye and a separate muzzle without external data', () => {
  for (const i of [1, 10, 11]) {
    const rig = horse(poses[i])
    assert.equal(rig.feet.length, 4)
    assert.ok(rig.surfaces.some(surface => surface.name === 'head'))
    const { rgba } = render(rig, 144, 96)
    assert.ok(rgba.some((n, j) => j % 4 === 3 && n === 255))
    if (i === 10) {
      const closed = horse({ ...poses[i], t: 1.35 })
      assert.ok(closed.blink < rig.blink)
      assert.notDeepEqual(render(closed, 144, 96).rgba, rgba)
    }
  }
})
