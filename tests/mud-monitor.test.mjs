// The example basin of Mr. MUDD: when it draws, and what it asks of the card.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export * from './src/renderer/water/mud/mud-monitor'
      export { mostVents } from './src/simulation/water/mud/mud-basin'
      export { defaults } from './src/simulation/settings/settings'`,
  },
  loader: { '.wgsl': 'text', '.webp': 'empty', '.bin': 'empty', '.css': 'empty' },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const shader = await readFile('src/renderer/water/mud/mud.wgsl', 'utf8')

const usages = ['GPUBufferUsage', 'GPUTextureUsage']
const kept = Object.fromEntries(['navigator', ...usages].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
const put = (name, value) => Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })
before(() => {
  put('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } })
  put('GPUBufferUsage', { UNIFORM: 64, COPY_DST: 8 })
  put('GPUTextureUsage', { TEXTURE_BINDING: 4, COPY_DST: 2, RENDER_ATTACHMENT: 16 })
})
after(() => {
  for (const [name, was] of Object.entries(kept)) if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]
})

function stage(t, patch) {
  let now = 1000
  t.mock.method(performance, 'now', () => now)
  t.mock.method(console, 'warn', () => {})
  const calls = { pictures: 0, refreshed: 0, failed: 0, kept: 0, wide: 0, numbers: new Float32Array(), broken: false }
  const layer = { setPipeline() {}, setBindGroup() {}, draw() {}, end() {} }
  const pipe = { getBindGroupLayout: () => ({}) }
  const device = {
    createShaderModule: () => ({}), createSampler: () => ({}), createBindGroup: () => ({}),
    createRenderPipeline: () => pipe,
    createRenderPipelineAsync: async () => { if (calls.broken) throw Error('no pipeline'); return pipe },
    createBuffer: () => { calls.kept++; return { destroy() { calls.kept-- } } },
    createTexture: ({ size, format }) => {
      calls.kept++
      return { format, width: size[0], height: size[1], createView: () => ({}), destroy() { calls.kept-- } }
    },
    createCommandEncoder: () => ({ beginRenderPass: () => layer, finish() {} }),
    queue: { writeBuffer: (_buffer, _at, data) => { calls.numbers = data.slice(); calls.pictures++ }, submit() {} },
  }
  const canvas = { width: 1, height: 1, getContext: () => ({ configure() {}, unconfigure() {}, getCurrentTexture: () => ({ createView: () => ({}) }) }) }
  const state = { settings: { ...m.defaults, temperature: 130, ...patch }, size: { across: 800, down: 400 }, held: -1 }
  const monitor = new m.MudMonitor(canvas, {
    mud: 'example', settings: () => state.settings, size: () => state.size, held: () => state.held,
    failed() { calls.failed++ }, refresh() { calls.refreshed++ },
  })
  const settle = () => new Promise(resolve => { setImmediate(resolve) })
  return { calls, canvas, monitor, state, settle, paint: (time, force = false) => { now += 50; monitor.paint(device, force, time) } }
}

test('the first picture waits for the shaders and then asks for one more frame', async t => {
  const { calls, paint, settle } = stage(t)
  paint(1)
  paint(1.05)
  assert.deepEqual([calls.pictures, calls.refreshed], [0, 0])
  await settle()
  assert.equal(calls.refreshed, 1)
  paint(1.1, true)
  assert.equal(calls.pictures, 1)
})

test('the basin runs with the clock of the scene and rests with it', async t => {
  const { calls, paint, settle, state } = stage(t)
  paint(1)
  await settle()
  paint(1)
  paint(1)
  paint(1)
  assert.equal(calls.pictures, 1, 'a resting scene draws nothing new')
  paint(1.05)
  assert.equal(calls.pictures, 2)
  state.held = 3
  paint(1.05)
  assert.equal(calls.pictures, 3, 'a hand on a vent shows at once')
  assert.equal(calls.numbers[26], 3)
  const before = calls.numbers[28 + 3]
  // Another scene begins at another time.
  paint(900)
  assert.ok(calls.numbers[28 + 3] - before < .2, 'no jump')
})

test('cold mud draws once and then costs nothing', async t => {
  const { calls, paint, settle } = stage(t, { temperature: 18 })
  paint(1)
  await settle()
  for (let i = 0; i < 6; i++) paint(1 + i * .05)
  assert.equal(calls.pictures, 1)
})

test('a large window draws no more than its share of pixels', async t => {
  const { calls, canvas, paint, settle, state } = stage(t)
  state.size = { across: 3000, down: 1500 }
  paint(1)
  await settle()
  paint(1.05)
  assert.equal(calls.pictures, 1)
  assert.ok(calls.numbers[27] * calls.numbers[27] / 2 < 9.1e5)
  assert.equal(canvas.width, 3000)
  state.size = { across: 0, down: 0 }
  paint(1.1)
  assert.equal(calls.pictures, 1, 'nothing without a size')
})

test('closing gives everything back, and a broken shader is reported once', async t => {
  const { calls, monitor, paint, settle } = stage(t)
  paint(1)
  monitor.close()
  await settle()
  assert.deepEqual([calls.kept, calls.refreshed], [0, 0], 'closed while it waited')
  paint(1)
  await settle()
  paint(1.05)
  assert.ok(calls.kept > 0)
  monitor.close()
  assert.equal(calls.kept, 0)
  calls.broken = true
  paint(2)
  await settle()
  paint(2.05)
  assert.deepEqual([calls.failed, calls.kept], [1, 0])
})

test('the shader reads the numbers in the order they are written', () => {
  assert.match(shader, new RegExp(`vents: array<vec4f, ${m.mostVents}>`))
  assert.match(shader, new RegExp(`spans: array<vec4f, ${m.mostVents / 4}>`))
  assert.match(shader, new RegExp(`const clods = ${m.clods}u;`))
  assert.match(shader, new RegExp(`const puffs = ${m.puffs}u;`))
})
