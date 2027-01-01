import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'
import { m, readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: { contents: `export { PoppyMonitor } from './packages/waterfall-core/src/gpu/poppy-monitor'`, resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { PoppyMonitor } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const browser = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
before(() => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } } }))
after(() => browser ? Object.defineProperty(globalThis, 'navigator', browser) : delete globalThis.navigator)

/** A scene and the example poppies of the OPIUM window beside it. */
async function window(base, poppies = 'example') {
  const scene = setup({ poppies: 60, ...base }), { device, output, rig, sim, renderer } = scene, writes = []
  const screen = { density: 1, configure() {}, unconfigure() {}, getCurrentTexture: () => device.createTexture({ size: [904, 280], format: 'bgra8unorm' }) }
  const monitor = new PoppyMonitor({ width: 0, height: 0, getContext: () => screen }, {
    poppies, size: () => ({ across: 904, down: 280, density: screen.density, inset: 0 }), failed: () => assert.fail('the example stopped'),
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
  return { ...scene, monitor, screen, writes, tune(patch) { s = { ...s, ...patch } }, settings: () => s, use(next) { s = next }, async pictures(frames, force = false) {
    writes.length = 0
    for (let i = 0; i < frames; i++) {
      renderer.render(output, rig, sim, s, 0)
      // Past the 24 pictures a second that the window allows itself.
      monitor.last = -Infinity
      renderer.paintPoppies(monitor, force)
      await renderer.looks.pending
    }
    return writes.length
  }, end() {
    monitor.close()
    renderer.destroy()
    output.destroy()
    scene.maps.destroy()
  } }
}

test('the example rests while only the camera of the scene moves', async () => {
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

test('an automated scene has the same flowers in its window', async () => {
  for (const poppies of ['example', 'ages']) {
    const w = await window({}, poppies), stems = []
    const still = await w.pictures(3, true), { bed } = w.monitor, { stand } = bed
    bed.stand = (list) => { stems.push(structuredClone(list)); stand.call(bed, list) }
    const steady = w.settings()
    w.tune({ poppyWax: 80 })
    assert.ok(still > 0 && await w.pictures(3, true) > 0)
    // The frame that the simulation hands on inherits every value it has not changed.
    w.use(Object.assign(m.draftFrame({ ...steady, poppyWax: 80 }), { wind: 1, poppyDew: 40 }))
    assert.ok(await w.pictures(3, true) > 0)
    const [first, second] = stems
    assert.ok(first.length > 0 && stems.length === 2)
    assert.deepEqual(second, first, poppies)
    w.end()
  }
})

test('every flower of the example is in the picture, at any age and size, planted or not', async () => {
  for (const poppySize of [.5, 1, 2]) for (const poppyStage of [6, 14, 50, 80, 98]) {
    const w = await window({ poppies: 0, poppySize, poppyStage })
    while (!await w.pictures(1)) continue
    const { stems } = w.monitor.bed, vp = w.writes[0][1], ends = []
    assert.equal(stems.length, 5)
    for (const { x, y, z, height, lean: [dx, dz] } of stems) {
      const at = [x + dx * height, y + height, z + dz * height, 1]
      const [cx, cy, , cw] = [0, 1, 2, 3].map((row) => at.reduce((sum, value, i) => sum + value * vp[row + i * 4], 0))
      assert.ok(cw > 0 && Math.abs(cx / cw) < .95 && Math.abs(cy / cw) < 1, `a head at ${[cx / cw, cy / cw]}`)
      ends.push(cx / cw)
    }
    assert.ok(Math.max(...ends) - Math.min(...ends) > .9, 'they fill the width')
    w.end()
  }
})

test('the example keeps its flowers when the browser zooms or the window moves to a sharper screen', async () => {
  const w = await window()
  await w.pictures(4)
  for (const density of [1.1, 2, 1]) {
    w.screen.density = density
    assert.ok(await w.pictures(4) > 0)
    assert.equal(w.monitor.bed.stems.length, 5, `at ${density} device pixels`)
  }
  w.end()
})

test('the example stands in a straight space, however the scene is bent', async () => {
  const straight = await window(), bent = await window({ space: 'Klein bottle', pattern: 'Kaleidoscope' })
  await straight.pictures(4)
  await bent.pictures(4)
  for (const [name, i] of [['scene', 2], ['pattern', 0]]) {
    assert.notEqual(readGlobal(bent.renderer.frameData, name)[i], readGlobal(straight.renderer.frameData, name)[i])
  }
  const { shown } = bent.monitor.stage
  assert.equal(readGlobal(shown, 'scene')[2], 0)
  assert.equal(readGlobal(shown, 'pattern')[0], 0)
  straight.end()
  bent.end()
})

test('the window clears the rising mist, and nothing that was added behind it', async () => {
  const scene = await window({ realHeight: 25 })
  await scene.pictures(2)
  const { frameData } = scene.renderer
  assert.equal(readGlobal(frameData, 'realLand')[1], 25, 'the suggested height comes right before the two amounts of mist')
  scene.end()
})
