import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'
import { besideScene, withCanvasFormat } from './window-scene.mjs'

const { outputFiles } = await build({
  stdin: { contents: `export { MossMonitor, stoneView } from './src/gpu/moss-monitor'`, resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { MossMonitor, stoneView } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
withCanvasFormat({ before, after })

/** A scene with moss and lichen and the round picture of the PELT window beside it. */
function window(base) {
  const turn = { across: 0, up: 0 }
  const scene = besideScene({ mossKind: 'Cushion', lichenKind: 'Map', lichen: .5, ...base }, {
    across: 500, down: 500, label: /on the moss$/, paint: (renderer, monitor, force) => renderer.paintMoss(monitor, force),
    screen: (canvas, shot) => new MossMonitor(canvas, { moss: turn, ...shot }),
  })
  return { ...scene, turn }
}
/** Where the shaders keep the camera and the place of the eye. */
const eye = (values) => [...values.subarray(48, 51)], lens = (values) => [...values.subarray(0, 16)]

test('the stone rests while only the camera of the scene moves', async () => {
  const w = window()
  assert.ok(await w.frames(9) > 0)
  assert.equal(await w.frames(9), 0)
  w.rig.camera.position.x += .5
  w.rig.camera.updateMatrixWorld()
  assert.equal(await w.frames(9), 0)
  assert.equal(await w.frames(2, true), 2, 'a scene that asks for a new picture gets one')
  w.sim.time += .05
  assert.equal(await w.frames(3), 1)
  w.tune({ mossDepth: 2 })
  assert.equal(await w.frames(3), 1)
  w.end()
})

test('a turn moves the eye around the stone at the same distance', async () => {
  const w = window()
  while (!await w.frames(1)) continue
  const start = w.writes.at(-1)[1]
  Object.assign(w.turn, { across: 1, up: -.5 })
  await w.frames(1, true)
  const turned = w.writes.at(-1)[1], [x, y, z] = eye(turned)
  assert.notDeepEqual(eye(start), eye(turned))
  assert.ok(Math.abs(Math.hypot(x, y - 60, z) - stoneView.away) < 1e-3)
  w.end()
})

test('it is the same stone beside every scene, with flat growth and bare stone too', async () => {
  const seen = []
  for (const base of [{}, { region: 'Cavern', terrainSeed: 7 }, { mossKind: 'Carpet', lichenKind: 'Stain', lichen: 0 }, { mossCover: 0, lichen: 0 }]) {
    const w = window(base)
    assert.ok(await w.frames(9) > 0)
    seen.push(lens(w.writes.at(-1)[1]))
    w.end()
  }
  for (const one of seen) assert.deepEqual(one, seen[0])
})

test('the coat of the stone comes and goes with the coat of the scene', async () => {
  const w = window({ mossKind: 'Carpet', lichenKind: 'Stain', lichen: 0 })
  await w.frames(6)
  assert.equal(w.monitor.coat, undefined)
  w.tune({ mossKind: 'Curtain', mossHang: .5 })
  await w.frames(9)
  assert.equal(w.monitor.coat.scene, w.renderer.moss)
  w.tune({ mossKind: 'Carpet' })
  await w.frames(6)
  assert.equal(w.monitor.coat, undefined)
  w.end()
})
