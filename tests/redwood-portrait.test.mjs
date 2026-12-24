import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'
import { setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: { contents: `export { RedwoodPortrait } from './src/gpu/redwood-portrait'`, resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'text', '.webp': 'empty' },
})
const { RedwoodPortrait } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)
const browser = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
before(() => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } } }))
after(() => browser ? Object.defineProperty(globalThis, 'navigator', browser) : delete globalThis.navigator)

/** A scene and the picture of its first redwood in the OLD GROWTH window. */
function window(patch) {
  const scene = setup({ redwoods: 3, ...patch }), { device, output, rig, sim, renderer } = scene, views = [], told = []
  const screen = { configure() {}, unconfigure() {}, getCurrentTexture: () => device.createTexture({ size: [280, 940], format: 'bgra8unorm' }) }
  const portrait = new RedwoodPortrait({ width: 0, height: 0, getContext: () => screen }, {
    redwood: true, size: () => ({ across: 280, down: 940, metres: 118, left: .3 }), shown: (there) => told.push(there),
  })
  const { writeBuffer } = device.queue
  device.queue.writeBuffer = (buffer, ...rest) => {
    if (buffer.label === 'Camera on the redwood') views.push(Float32Array.from(rest[1]))
    else writeBuffer(buffer, ...rest)
  }
  let s = scene.s
  return { ...scene, told, portrait, tune(change) { s = { ...s, ...change } }, async pictures(frames, force = false) {
    views.length = 0
    for (let i = 0; i < frames; i++) {
      renderer.render(output, rig, sim, s, 0)
      // Past the 24 pictures a second that the window allows itself.
      portrait.last = -Infinity
      renderer.paintRedwood(portrait, force)
      await renderer.looks.pending
    }
    return views.length
  }, views, end() {
    portrait.close()
    renderer.destroy()
    output.destroy()
    scene.maps.destroy()
  } }
}

test('the tree is drawn when it changes and rests otherwise', async () => {
  const w = window()
  assert.equal(await w.pictures(6), 1)
  assert.deepEqual(w.told, [true])
  w.rig.camera.position.x += .5
  w.rig.camera.updateMatrixWorld()
  w.sim.time += 3
  assert.equal(await w.pictures(6), 0)
  assert.equal(w.portrait.deferred, false, 'and lets the scene rest')
  assert.equal(await w.pictures(2, true), 2, 'a scene that asks for a new picture gets one')
  for (const change of [{ redwoodHeight: 100 }, { redwoodGirth: 8 }, { redwoodKind: 'Giant sequoia' }, { frost: 60 }]) {
    w.tune(change)
    assert.equal(await w.pictures(3), 1, JSON.stringify(change))
  }
  w.tune({ redwoods: 0 })
  assert.equal(await w.pictures(3), 0)
  assert.deepEqual(w.told, [true, false], 'without trees the drawing is back')
  w.end()
})

test('the tree stands on the lower edge, to the scale of the window', async () => {
  const w = window({ redwoodLean: 0 })
  await w.pictures(1)
  const [view] = w.views, at = (y) => {
    const row = (k) => view[k] * 200 + view[k + 4] * (2 + y) + view[k + 12]
    return [row(0) / row(3), row(1) / row(3)]
  }
  for (const [metres, down] of [[0, -1], [59, 0], [118, 1]]) {
    const [x, y] = at(metres)
    assert.ok(Math.abs(x - (2 * .3 - 1)) < .001 && Math.abs(y - down) < .001, `${metres} m at ${x}, ${y}`)
  }
  w.end()
})
