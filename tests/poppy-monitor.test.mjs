import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'
import { besideScene, nearCut, withCanvasFormat } from './window-scene.mjs'

const { outputFiles } = await build({
  stdin: { contents: `export { PoppyMonitor } from './src/gpu/poppy-monitor'`, resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { PoppyMonitor } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
withCanvasFormat({ before, after })

/** A scene with poppies and the close view of the OPIUM window beside it. */
function window(base) {
  const scene = besideScene({ ...base, poppies: 60 }, {
    across: 904, down: 280, label: /poppies$/, paint: (renderer, monitor, force) => renderer.paintPoppies(monitor, force),
    screen: (canvas, shot) => new PoppyMonitor(canvas, { poppies: 'close', ...shot }),
  })
  // Each picture has two cameras: one on the poppies and one behind them.
  return { ...scene, pictures: async (frames, force) => await scene.frames(frames, force) / 2 }
}

test('the close view rests while only the camera of the scene moves', async () => {
  const w = window()
  assert.ok(await w.pictures(9) > 0)
  assert.equal(await w.pictures(9), 0)
  w.rig.camera.position.x += .5
  w.rig.camera.updateMatrixWorld()
  assert.equal(await w.pictures(9), 0)
  assert.equal(await w.pictures(2, true), 2, 'a scene that asks for a new picture gets one')
  w.sim.time += .05
  assert.equal(await w.pictures(3), 1)
  w.tune({ poppyStage: 80 })
  assert.equal(await w.pictures(3), 1)
  w.end()
})

test('the near cut of the close view never goes through a poppy', async () => {
  const names = ['Golden Hour', 'Hidden Sanctuary', 'A Bow by Moonlight']
  for (const name of names) for (const poppyStage of [6, 14, 50, 80, 98]) {
    const w = window({ ...m.preset(m.presets.findIndex((scene) => scene.name === name)), poppyStage })
    while (!await w.pictures(1)) continue
    const [[first, whole], [second, behind]] = w.writes
    assert.deepEqual([first, second], ['Camera on the poppies', 'Camera behind the poppies'])
    assert.ok(Math.abs(nearCut(whole) - .07) < .001, `poppies begin at ${nearCut(whole)} m`)
    // Every plant that is left stands with its head past the cut of the leaves.
    const { data, runs, stems } = w.renderer.poppies, cut = nearCut(behind)
    const kept = Array.from({ length: runs.camera.reduce((sum, { count }) => sum + count, 0) }, (_, i) => data.subarray(i * 16, i * 16 + 16))
    const depth = ([x, y, z, height, leanX, leanZ]) => whole[3] * (x + leanX * height) + whole[7] * (y + height) + whole[11] * (z + leanZ * height) + whole[15]
    assert.ok(kept.length > 5 && kept.length <= stems.length)
    assert.ok(Math.min(...kept.map(depth)) > cut)
    w.end()
  }
})
