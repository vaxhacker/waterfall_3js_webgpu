import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'
import { m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: { contents: `export { PoppyMonitor } from './src/gpu/poppy-monitor'`, resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { PoppyMonitor } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const browser = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
before(() => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } } }))
after(() => browser ? Object.defineProperty(globalThis, 'navigator', browser) : delete globalThis.navigator)

/** A scene with poppies and the close view of the OPIUM window beside it. */
async function window(base) {
  const scene = setup({ ...base, poppies: 60 }), { device, output, rig, sim, renderer } = scene, writes = []
  const screen = { configure() {}, unconfigure() {}, getCurrentTexture: () => device.createTexture({ size: [904, 280], format: 'bgra8unorm' }) }
  const monitor = new PoppyMonitor({ width: 0, height: 0, getContext: () => screen }, {
    poppies: 'close', size: () => ({ across: 904, down: 280, density: 1, inset: 0 }), failed: () => assert.fail('the close view stopped'),
  })
  const { writeBuffer } = device.queue, { createCommandEncoder } = device
  device.queue.writeBuffer = (buffer, ...rest) => {
    if (/poppies$/.test(buffer.label)) writes.push([buffer.label, Float32Array.from(rest[1])])
    else writeBuffer(buffer, ...rest)
  }
  device.createCommandEncoder = (spec) => {
    const encoder = createCommandEncoder(spec), { beginRenderPass } = encoder
    return { ...encoder, beginRenderPass: (pass) => ({ setViewport() {}, ...beginRenderPass(pass) }) }
  }
  let s = scene.s
  return { ...scene, writes, tune(patch) { s = { ...s, ...patch } }, async pictures(frames, force = false) {
    writes.length = 0
    for (let i = 0; i < frames; i++) {
      renderer.render(output, rig, sim, s, 0)
      // Past the 24 pictures a second that the window allows itself.
      monitor.last = -Infinity
      renderer.paintPoppies(monitor, force)
      await renderer.looks.pending
    }
    return writes.length / 2
  }, end() {
    monitor.close()
    renderer.destroy()
    output.destroy()
    scene.maps.destroy()
  } }
}

test('the close view rests while only the camera of the scene moves', async () => {
  const w = await window()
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
    const w = await window({ ...m.preset(m.presets.findIndex((scene) => scene.name === name)), poppyStage })
    while (!await w.pictures(1)) continue
    const [[first, whole], [second, behind]] = w.writes
    assert.deepEqual([first, second], ['Camera on the poppies', 'Camera behind the poppies'])
    // Clip depth is k times the distance less the near plane.
    const near = (v) => v[15] - v[14] / (v[2] * v[3] + v[6] * v[7] + v[10] * v[11])
    assert.ok(Math.abs(near(whole) - .07) < .001, `poppies begin at ${near(whole)} m`)
    // Every plant that is left stands with its head past the cut of the leaves.
    const { data, runs, stems } = w.renderer.poppies, cut = near(behind)
    const kept = Array.from({ length: runs.camera.reduce((sum, { count }) => sum + count, 0) }, (_, i) => data.subarray(i * 16, i * 16 + 16))
    const depth = ([x, y, z, height, leanX, leanZ]) => whole[3] * (x + leanX * height) + whole[7] * (y + height) + whole[11] * (z + leanZ * height) + whole[15]
    assert.ok(kept.length > 5 && kept.length <= stems.length)
    assert.ok(Math.min(...kept.map(depth)) > cut)
    w.end()
  }
})

test('the window clears the rising mist, and nothing that was added behind it', async () => {
  const scene = await window({ realHeight: 25 })
  await scene.pictures(2)
  const { latest, frameData } = scene.renderer
  assert.equal(frameData[latest.mist - 1], 25, 'the suggested height comes right before the two amounts of mist')
  scene.end()
})
