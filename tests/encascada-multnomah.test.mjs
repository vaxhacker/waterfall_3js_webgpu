import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { entryOf, entries } from './packages/waterfall-core/src/encyclopedia/index'
      export { find } from './packages/waterfall-core/src/encyclopedia/search'
      export { feet } from './packages/waterfall-core/src/encyclopedia/entry'
      export { leapOf } from './packages/waterfall-core/src/encyclopedia/worked'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { gorgeBridgePlace } from './packages/waterfall-core/src/sim/gorge-places'
      export { preset, presets } from './packages/waterfall-core/src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { entryOf, entries, find, feet, leapOf, CameraRig, gorgeBridgePlace, preset, presets } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const falls = entryOf('multnomah')

test('Benson Bridge leads to both seasons and the upper plunge supplies the free-fall calculation', () => {
  for (const term of ['Benson Bridge', 'Larch Mountain', 'Closed Until the Thaw']) assert.equal(find(entries, term)[0], falls)
  assert.deepEqual(falls.scenes, ['Multnomah Falls', 'Closed Until the Thaw'])
  assert.equal(falls.height, feet(542 + 9 + 69))
  assert.equal(leapOf(falls), feet(542))
  assert.equal(falls.width, feet(10))
})

test('the Encascada close-up keeps both ends of the bridge in frame and the near rail in focus', () => {
  for (const name of falls.scenes) {
    const scene = preset(presets.findIndex((scene) => scene.name === name))
    const { middle: { x, y, z }, length, depth } = gorgeBridgePlace(scene)
    for (const [aspect, lensMm] of [[16 / 9, 200], [9 / 16, 100]]) {
      const shot = { ...scene, frameY: 2.8, lensMm, focus: 9.7 }
      const rig = new CameraRig()
      rig.frame(shot)
      rig.advance(0, shot, new Set())
      rig.update(aspect, shot.fov, 0, shot)
      const rail = new Vector3(x, y, z + depth / 2)
      assert.ok(Math.abs(rail.distanceTo(rig.camera.position) - shot.focus) < 0.1, name)
      for (const side of [-1, 1]) {
        const end = new Vector3(x + side * length / 2, y, z).applyMatrix4(rig.vp)
        assert.ok(side * end.x > 0.35 && side * end.x < 1 && Math.abs(end.y) < 0.2, name)
      }
    }
  }
})
