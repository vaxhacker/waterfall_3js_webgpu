import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'
import { besideScene, nearCut, withCanvasFormat } from './window-scene.mjs'

const { outputFiles } = await build({
  stdin: { contents: `
    export { MossMonitor } from './src/gpu/moss-monitor'
    export { spotEye, spotView } from './src/sim/moss-view'
  `, resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { MossMonitor, spotEye, spotView } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
withCanvasFormat({ before, after })

/** A scene with moss and lichen and the round picture of the PELT window beside it. */
function window(base) {
  const turn = { across: 0, up: 0 }, seen = []
  const scene = besideScene({ mossKind: 'Cushion', lichenKind: 'Map', lichen: .5, ...base }, {
    across: 500, down: 500, label: /on the moss$/, paint: (renderer, monitor, force) => renderer.paintMoss(monitor, force),
    screen: (canvas, shot) => new MossMonitor(canvas, { moss: turn, shown: (there) => seen.push(there), ...shot }),
  })
  return { ...scene, turn, seen }
}
/** Where the shaders keep the place of the eye. */
const eye = (values) => [...values.subarray(48, 51)]

test('the round picture rests while only the camera of the scene moves', async () => {
  const w = window()
  assert.ok(await w.frames(9) > 0)
  assert.ok(w.seen.at(-1), 'the scene has stone')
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

test('a turn moves the eye around the same stone, and cuts away what is nearer', async () => {
  const w = window()
  while (!await w.frames(1)) continue
  const { spot } = w.monitor, start = w.writes.at(-1)[1]
  const near = (values, across, up) => eye(values).forEach((value, i) => assert.ok(Math.abs(value - spotEye(spot, across, up)[i]) < 1e-4))
  near(start, 0, 0)
  assert.ok(Math.abs(nearCut(start) - .55 * spotView.away) < .002)
  Object.assign(w.turn, { across: 1, up: -.5 })
  await w.frames(1, true)
  near(w.writes.at(-1)[1], 1, -.5)
  assert.equal(w.monitor.spot, spot)
  w.end()
})

test('flat growth and bare stone have a close view too', async () => {
  for (const base of [{ mossKind: 'Carpet', lichenKind: 'Stain', lichen: 0 }, { mossCover: 0, lichen: 0 }]) {
    const w = window(base)
    assert.ok(await w.frames(9) > 0)
    w.end()
  }
})
