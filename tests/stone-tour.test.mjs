import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { test } from 'node:test'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { readRocks } from './packages/waterfall-core/src/sim/placed-rocks'
      export { tours } from './packages/waterfall-core/src/sim/tours'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { ShotPath } from './packages/waterfall-core/src/sim/shot'
    `,
    resolveDir: process.cwd(),
  },
  platform: 'node', format: 'esm', target: 'es2022', bundle: true, write: false, loader: { '.bin': 'binary' },
})
const { readRocks, tours, CameraRig, ShotPath } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const { cues, loop } = tours.find(({ name }) => name === 'Eight Ways to Say No')

test('the camera swings around the stone and back without a jump, also where the tour starts again', () => {
  assert.ok(loop)
  for (const [i, { settings, shot }] of cues.entries()) {
    const next = cues[(i + 1) % cues.length].settings
    assert.equal(settings.frameYaw + shot.yaw, next.frameYaw, `stop ${i + 1}`)
    for (const key of ['frameRadius', 'framePitch', 'frameX', 'frameY', 'frameZ', 'fov']) assert.equal(settings[key], next[key], key)
  }
})

test('both views of the stone line up throughout each dissolve, including the loop', () => {
  const view = (settings, seconds, shot) => {
    const rig = new CameraRig()
    rig.frame(settings)
    rig.advance(seconds, settings, new Set())
    if (shot) new ShotPath().advance(rig, settings, shot, 0, 1)
    rig.update(16 / 9, settings.fov, 0, settings)
    return rig.camera
  }
  for (const [i, cue] of cues.entries()) {
    const next = cues[(i + 1) % cues.length]
    for (const fraction of [0, .25, .5, .75, 1]) {
      const elapsed = fraction * (cue.out + cue.in)
      const from = view(cue.settings, cue.hold + elapsed, cue.shot)
      const to = view(next.settings, elapsed)
      assert.ok(from.position.distanceTo(to.position) < 1e-6, `stop ${i + 1} at ${elapsed}s`)
      assert.ok(from.quaternion.angleTo(to.quaternion) < 1e-6)
    }
  }
})

test('only the stone and its instrument change from stop to stop', () => {
  const stones = cues.map(({ settings }) => readRocks(settings.rocks).filter(Boolean))
  for (const list of stones) assert.deepEqual({ ...list[0], material: '', count: list.length }, { ...stones[0][0], material: '', count: 1 })
  assert.equal(new Set(stones.map(([{ material }]) => material)).size, cues.length)
  const same = (settings) => Object.fromEntries(Object.entries(settings).filter(([key]) => !/^(rocks|frameYaw|audioRing1|route|chain)/.test(key)))
  for (const { settings } of cues) assert.deepEqual(same(settings), same(cues[0].settings))
})
