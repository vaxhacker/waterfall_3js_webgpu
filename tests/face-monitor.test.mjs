// The face in the OPEN WIDE window: when it draws, what it makes anew, and that its numbers land where the shader reads them.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `export * from './src/renderer/buildings/mask/face-monitor'; export { defaults } from './src/simulation/settings/settings'` },
  loader: { '.wgsl': 'text', '.webp': 'empty', '.bin': 'empty', '.css': 'empty' },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const names = ['navigator', 'GPUBufferUsage', 'GPUTextureUsage', 'GPUShaderStage']
const kept = Object.fromEntries(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
const put = (name, value) => Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })
before(() => {
  put('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } })
  put('GPUBufferUsage', { UNIFORM: 64, COPY_DST: 8, VERTEX: 32 })
  put('GPUTextureUsage', { TEXTURE_BINDING: 4, RENDER_ATTACHMENT: 16 })
  put('GPUShaderStage', { VERTEX: 1, FRAGMENT: 2 })
})
after(() => {
  for (const [name, was] of Object.entries(kept)) if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]
})

test('the shader reads the numbers where the monitor puts them', async () => {
  const code = await readFile('src/renderer/buildings/mask/face.wgsl', 'utf8'), start = code.indexOf('struct Face {')
  const fields = code.slice(start, code.indexOf('\n}', start)).replace(/\/\/.*$/gm, ''), places = {}
  let at = 0
  for (const [, name, type, count] of fields.matchAll(/(\w+)\s*:\s*(mat4x4f|vec4f|array<vec4f,\s*(\d+)>)/g)) {
    places[name] = at
    at += type === 'mat4x4f' ? 16 : 4 * (count ?? 1)
  }
  for (const [name, place] of Object.entries(m.faceNumbers)) assert.equal(place, places[name], name)
  assert.equal(at, 100)
})

function stage(t, face = 'lamp') {
  let now = 1000, settings = { ...m.defaults, maskScale: 1.5 }, look = { turn: .3, top: 5 }, size = { across: 300, down: 320 }
  t.mock.method(performance, 'now', () => now)
  t.mock.method(console, 'warn', () => {})
  const calls = { passes: [], corners: 0, buffers: 0, textures: 0, failed: 0, refreshed: 0, numbers: [] }
  const device = {
    createShaderModule: () => ({}), createSampler: () => ({}), createBindGroup: () => ({}), createBindGroupLayout: () => ({}), createPipelineLayout: () => ({}),
    createRenderPipelineAsync: async () => ({}),
    createBuffer: () => { calls.buffers++; return { destroy() { calls.buffers-- } } },
    createTexture: () => { calls.textures++; return { width: 0, height: 0, createView: () => ({}), destroy() { calls.textures-- } } },
    createCommandEncoder: () => ({
      beginRenderPass: ({ label }) => { calls.passes.push(label); return { setPipeline() {}, setBindGroup() {}, setVertexBuffer() {}, draw() {}, end() {} } }, finish() {},
    }),
    queue: { submit() {}, writeBuffer: (_buffer, _at, data) => { if (data.length === 100) calls.numbers = [...data]; else calls.corners++ } },
  }
  const canvas = { width: 1, height: 1, getContext: () => ({ configure() {}, unconfigure() {}, getCurrentTexture: () => ({ createView: () => ({}) }) }) }
  const monitor = new m.FaceMonitor(canvas, {
    face, settings: () => settings, look: () => look, size: () => size, failed() { calls.failed++ }, refresh() { calls.refreshed++ },
  })
  return {
    calls, canvas, monitor, wait: ms => { now += ms },
    set: patch => { settings = { ...settings, ...patch } }, turn: turn => { look = { ...look, turn } }, resize: next => { size = next },
    paint: (force = false, paused = false) => { calls.passes.length = 0; monitor.paint(device, force, paused); return [...calls.passes] },
    settle: () => new Promise(resolve => { setImmediate(resolve) }),
  }
}
const shade = 'Face · shade', picture = 'Face in a window'

test('it compiles beside the frames, then draws while the water falls', async t => {
  const { calls, canvas, paint, settle, wait } = stage(t)
  assert.deepEqual(paint(), [], 'no frame waits for the shader')
  await settle()
  assert.equal(calls.refreshed, 1, 'a resting scene is asked for one more frame')
  assert.deepEqual(paint(), [shade, picture])
  assert.deepEqual([canvas.width, canvas.height], [300, 320])
  assert.deepEqual(paint(), [], 'at most 24 pictures a second')
  wait(50)
  assert.deepEqual(paint(), [picture], 'the shade stays while nothing moves in it')
  wait(50)
  assert.deepEqual(paint(false, true), [], 'the water rests with the scene')
  assert.equal(calls.failed, 0)
})

test('the water falls by the root of Gravity, and goes on from where it is when that moves', async t => {
  const { calls, paint, settle, wait, set } = stage(t), clock = () => calls.numbers[m.faceNumbers.light + 3]
  const after = (gravity) => { set({ gravity }); const before = clock(); wait(50); paint(); return clock() - before }
  paint(); await settle(); paint()
  assert.ok(Math.abs(after(9.81) - .05) < 1e-6, 'on Earth it is the time of the window')
  for (const gravity of [1.62, 25, 9.81]) assert.ok(Math.abs(after(gravity) - .05 * Math.sqrt(gravity / 9.81)) < 1e-6, `${gravity}`)
})

test('only a new shape makes a new mesh, and only a shape or a turn moves the shade', async t => {
  const { calls, paint, settle, wait, set, turn } = stage(t)
  paint(); await settle(); paint()
  const made = calls.corners
  set({ maskHue: 200, maskScale: 1, maskX: 3 }); wait(50)
  assert.deepEqual(paint(), [picture])
  assert.equal(calls.corners, made)
  set({ maskJaw: 1 }); wait(50)
  assert.deepEqual(paint(), [shade, picture])
  assert.equal(calls.corners, made + 1)
  turn(-.4); wait(50)
  assert.deepEqual(paint(), [shade, picture])
  assert.equal(calls.corners, made + 1)
})

test('the film draws only when something on it changes', async t => {
  const { paint, settle, wait, set } = stage(t, 'film')
  paint(); await settle()
  assert.deepEqual(paint(), [picture])
  wait(500)
  assert.deepEqual(paint(), [])
  set({ maskRibs: 4 }); wait(50)
  assert.deepEqual(paint(), [picture])
})

test('it gives back everything it took, and nothing is drawn without a size', async t => {
  const { calls, monitor, paint, settle, wait, resize } = stage(t)
  paint(); await settle(); paint()
  assert.ok(calls.buffers > 0 && calls.textures > 0)
  wait(50); resize({ across: 0, down: 0 })
  assert.deepEqual(paint(), [])
  monitor.close()
  assert.deepEqual([calls.buffers, calls.textures], [0, 0])
})
