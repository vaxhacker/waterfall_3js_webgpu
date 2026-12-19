import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { CameraRig } from './src/sim/camera'
      export { preset, presets } from './src/sim/settings'
      export { fieldKey } from './src/gpu/field'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  write: false,
  loader: { '.bin': 'binary' },
  platform: 'node',
  format: 'esm',
})
const { CameraRig, preset, presets, fieldKey } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const scene = preset(presets.findIndex((p) => p.name === 'Before the Plunge'))

test('the upstream camera frames the bend, crest and landing together, from downstream', () => {
  assert.equal(scene.path, 'Upstream')
  assert.equal(scene.riverEnabled, true)
  for (const aspect of [16 / 9, 1, 9 / 16]) {
    const rig = new CameraRig()
    rig.frame(scene)
    for (const time of [0, 5, 15, 40]) {
      rig.advance(time - rig.arrival, scene, new Set())
      rig.update(aspect, scene.fov, aspect > 1 ? 0.16 : 0, scene)
      assert.ok(rig.camera.position.z > 0)
      assert.ok(rig.camera.position.y > 6.48)
      for (const point of [
        [-0.72, 0, -0.65],
        [-0.72, 6.48, -3.26],
        [1.62, 6.8, -9.4],
      ]) {
        const p = new Vector3(...point).applyMatrix4(rig.vp)
        assert.ok(
          Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z > 0 && p.z < 1,
          `aspect ${aspect}, t=${time}, ${point} projects to ${p.toArray()}`,
        )
      }
    }
  }
})

test('the river adds terrain once and reshapes it without rebuilding the pool on every frame', () => {
  const base = fieldKey(scene)
  assert.notEqual(base, fieldKey({ ...scene, riverEnabled: false }))
  assert.equal(
    base,
    fieldKey({
      ...scene,
      meander: -3,
      riverWidth: 8,
      riverDepth: 2,
      riverLength: 4,
      riverSpeed: 0,
      lip: 0.2,
    }),
  )
})

test('upstream tracking respects reduced motion', () => {
  const rig = new CameraRig()
  rig.reducedMotion = true
  rig.frame(scene)
  rig.update(16 / 9, scene.fov, 0, scene)
  const initial = rig.camera.position.clone()
  rig.advance(12, scene, new Set())
  rig.update(16 / 9, scene.fov, 0, scene)
  assert.ok(initial.distanceTo(rig.camera.position) < 1e-8)
})
