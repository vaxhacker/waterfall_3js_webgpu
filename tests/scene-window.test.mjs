// The window onto the running scene: which part it shows, and what it costs.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export * from './packages/waterfall-core/src/sim/scene-crop'
      export {InstrumentDisplay} from './packages/waterfall-core/src/gpu/instrument-display'
      export {SceneMonitor} from './packages/waterfall-core/src/gpu/scene-monitor'
      export {PerspectiveCamera} from 'three'`,
  },
  loader: { '.wgsl': 'text' }, bundle: true, write: false, format: 'esm', platform: 'node',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const browser = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
before(() => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } } }))
after(() => browser ? Object.defineProperty(globalThis, 'navigator', browser) : delete globalThis.navigator)
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`)
const camera = (aspect, position, target) => {
  const c = new m.PerspectiveCamera(42, aspect, .1, 200)
  c.position.set(...position)
  c.lookAt(...target)
  c.updateMatrixWorld()
  return c
}
const inside = c => {
  for (const [at, size] of [[c.x, c.width], [c.y, c.height]])
    assert.ok(size > 0 && at - size / 2 > -1e-9 && at + size / 2 < 1 + 1e-9, JSON.stringify(c))
}

test('A crop keeps the shape of its box and centers the falls', () => {
  for (const aspect of [.46, 1, 16 / 9, 2.6]) for (const shape of [.5, 1, 1.7, 3]) {
    const c = camera(aspect, [-.72, 3.24, 22], [-.72, 3.24, 0])
    const crop = m.fallsCrop(c, shape)
    inside(crop)
    near(crop.width * aspect / crop.height, shape)
    near(crop.x, .5)
    near(crop.y, .5)
    inside(m.fitCrop(aspect, shape, 0, 1, .4))
  }
  // Off to one side the crop follows the falls, up to the edge of the picture.
  const side = camera(1.6, [-.72, 3.24, 26], [5, 3.24, 0])
  const middle = m.inPicture(side, -.72, 3.24, -2.9)
  assert.ok(middle.x < .4)
  near(m.fallsCrop(side, 1, 1).x, middle.x)
})

test('Looking away from the falls gives the middle of the picture', () => {
  const away = camera(1.6, [-.72, 3.24, 22], [-.72, 3.24, 60])
  assert.equal(m.inPicture(away, -.72, 3.24, -2.9), undefined)
  assert.deepEqual(m.fallsCrop(away, 1), m.fitCrop(1.6, 1))
})

function stage(view) {
  const calls = { draws: 0, submits: 0, copies: 0, textures: 0, params: undefined, failed: 0, drawn: 0, closed: 0 }
  const layer = { setPipeline() {}, setBindGroup() {}, draw() { calls.draws++ }, end() {} }
  const device = {
    createShaderModule: () => ({}), createSampler: () => ({}),
    createRenderPipeline: () => ({ getBindGroupLayout: () => ({}) }),
    createBuffer: () => ({ destroy() {} }), createTexture() { calls.textures++ },
    createBindGroup({ entries }) { calls.bindings = entries.map(e => e.binding); return {} },
    createCommandEncoder: () => ({ beginRenderPass: () => layer, copyTextureToTexture() { calls.copies++ }, finish() {} }),
    queue: { writeBuffer: (_b, _o, data) => { calls.params = [...data.slice(0, 4)] }, submit() { calls.submits++ } },
  }
  const canvas = {
    width: 1, height: 1,
    getContext: () => ({ configure() {}, unconfigure() { calls.closed++ }, getCurrentTexture: () => ({ createView: () => ({}) }) }),
  }
  const texture = { width: 1920, height: 1080, format: 'bgra8unorm', createView: () => ({}) }
  const monitor = new m.SceneMonitor(canvas, {
    cut: () => ({ x: .5, y: .5, width: .5, height: .5, across: 300, down: 200 }), rate: 10,
    drawn() { calls.drawn++ }, failed() { calls.failed++ }, ...view,
  })
  return { calls, canvas, device, texture, monitor, paint: (force = false, paused = false) => monitor.paint(device, texture, force, paused) }
}
function clock(t) {
  let now = 1000
  t.mock.method(performance, 'now', () => now)
  return ms => { now += ms }
}

test('A window draws one triangle at its own rate and keeps no copy of the frame', t => {
  globalThis.GPUBufferUsage ??= { UNIFORM: 64, COPY_DST: 8 }
  const wait = clock(t), { calls, canvas, monitor, paint } = stage()
  for (let i = 0; i < 60; i++) { paint(); wait(1000 / 60) }
  assert.ok(calls.draws >= 9 && calls.draws <= 10, `${calls.draws} pictures in a second`)
  assert.equal(calls.submits, calls.draws)
  assert.equal(calls.drawn, calls.draws)
  assert.equal(calls.copies + calls.textures, 0)
  assert.deepEqual([canvas.width, canvas.height], [300, 200])
  assert.deepEqual(calls.params, [.5, .5, .5, .5])
  assert.deepEqual(calls.bindings, [0, 1, 2])
  // The frame the scene stopped on is owed, and drawn without the long wait.
  wait(200)
  paint()
  const before = calls.draws
  wait(10)
  paint()
  assert.ok(monitor.deferred)
  wait(50)
  paint(false, true)
  assert.equal(calls.draws, before + 1)
  assert.equal(monitor.deferred, false)
  monitor.close()
  assert.equal(calls.closed, 1)
})

test('A window has a largest canvas, waits for a size and reports a failure once', t => {
  clock(t)
  const large = stage({ cut: () => ({ ...m.wholeScene, across: 4096, down: 2048 }) })
  large.paint()
  assert.deepEqual([large.canvas.width, large.canvas.height], [1024, 512])
  const empty = stage({ cut: () => ({ ...m.wholeScene, across: 0, down: 0 }) })
  empty.paint(true)
  assert.equal(empty.calls.draws, 0)
  const broken = stage({ cut: () => { throw Error('lost') } })
  broken.paint(true)
  broken.paint(true)
  assert.equal(broken.calls.failed, 1)
})

test('a monitor reuses only a complete resident binding and releases its crop buffer', () => {
  globalThis.GPUBufferUsage ??= { UNIFORM: 64, COPY_DST: 8 }
  const { canvas, device, texture } = stage()
  const display = new m.InstrumentDisplay(canvas, 'Compare', '')
  const references = [], released = []
  device.createBuffer = ({ size }) => ({ destroy() { released.push(size) } })
  device.createBindGroup = ({ entries }) => {
    references.push(entries.find(entry => entry.binding === 3)?.resource)
    return {}
  }
  const draw = (reference, reusable = true, count = 8) => {
    display.draw(device, texture, 40, 30, reusable, { reference, params: new Float32Array(count) })
  }
  const first = { createView: () => 'first' }, second = { createView: () => 'second' }
  draw(first)
  draw(first)
  draw(second)
  draw(second, false)
  draw(second, false)
  draw(second, true, 12)
  display.close()
  display.close()
  assert.deepEqual(references, ['first', 'second', 'second', 'second', 'second'])
  assert.deepEqual(released, [32, 48])
})
