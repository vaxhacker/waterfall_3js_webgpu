// The example waterfall of Moonbeamz: when it loads, when it draws, and what it asks of the card.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export * from './packages/waterfall-core/src/gpu/moonfall-monitor'
      export {exampleFalls} from './packages/waterfall-core/src/ui/moon-optics'`,
  },
  loader: { '.wgsl': 'text', '.webp': 'empty', '.bin': 'empty', '.css': 'empty' },
  // The renderer can finish loading its own flags during a monitor test.
  // Keep this fixture's flags local to the bundle, including during teardown.
  define: {
    GPUBufferUsage: JSON.stringify({ UNIFORM: 64, COPY_DST: 8 }),
    GPUTextureUsage: JSON.stringify({ TEXTURE_BINDING: 4, COPY_DST: 2, RENDER_ATTACHMENT: 16 }),
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const shader = await readFile('packages/waterfall-core/src/gpu/moonfall.wgsl', 'utf8')

const put = (name, value) => Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })

function stage(t) {
  const kept = Object.fromEntries(['navigator', 'fetch', 'createImageBitmap'].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
  t.after(() => {
    for (const [name, was] of Object.entries(kept)) {
      if (was) Object.defineProperty(globalThis, name, was)
      else delete globalThis[name]
    }
  })
  put('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } })
  let now = 1000
  t.mock.method(performance, 'now', () => now)
  t.mock.method(console, 'warn', () => {})
  const calls = { asked: 0, draws: 0, drawn: 0, failed: 0, refreshed: 0, textures: 0, bitmaps: 0, bytes: 0, params: [] }
  const waiting = []
  put('fetch', () => {
    calls.asked++
    return new Promise((resolve, reject) => { waiting.push({ resolve: () => resolve({ ok: true, blob: async () => ({}) }), reject }) })
  })
  put('createImageBitmap', async () => {
    calls.bitmaps++
    return { width: 1920, height: 3240, close() { calls.bitmaps-- } }
  })
  const layer = { setPipeline() {}, setBindGroup() {}, draw() { calls.draws++ }, end() {} }
  const device = {
    createShaderModule: () => ({}), createSampler: () => ({}), createBindGroup: () => ({}),
    createRenderPipeline: () => ({ getBindGroupLayout: () => ({}) }),
    createBuffer: ({ size }) => { calls.bytes = size; return { destroy() {} } },
    createTexture: () => { calls.textures++; return { format: 'rgba8unorm', createView: () => ({}), destroy() { calls.textures-- } } },
    createCommandEncoder: () => ({ beginRenderPass: () => layer, finish() {} }),
    queue: { writeBuffer: (_b, _o, data) => { calls.params = [...data] }, submit() {}, copyExternalImageToTexture() {} },
  }
  const canvas = { width: 1, height: 1, getContext: () => ({ configure() {}, unconfigure() {}, getCurrentTexture: () => ({ createView: () => ({}) }) }) }
  const monitor = new m.MoonfallMonitor(canvas, {
    moonfall: 'example', source: 'falls.webp', light: () => ({ color: [.25, .5, .75], mist: 2, bow: 3, glint: 4 }),
    cut: () => ({ x: .5, y: .375, width: 1.125, height: .875, across: 300, down: 200 }),
    drawn() { calls.drawn++ }, failed() { calls.failed++ }, refresh() { calls.refreshed++ },
  })
  const settle = () => new Promise(resolve => { setImmediate(resolve) })
  return {
    calls, monitor, wait: ms => { now += ms }, paint: (force = false, paused = false) => monitor.paint(device, force, paused),
    load: async () => { waiting.shift().resolve(); await settle() }, lose: async () => { waiting.shift().reject(Error('offline')); await settle() },
  }
}

test('A resting scene gets its first picture once the stills are there', async t => {
  const { calls, paint, load, wait } = stage(t)
  paint(false, true)
  paint(false, true)
  assert.deepEqual([calls.asked, calls.draws], [1, 0], 'one request, nothing to draw yet')
  await load()
  assert.equal(calls.refreshed, 1, 'it asks for one more frame')
  paint(true, true)
  assert.deepEqual([calls.draws, calls.drawn, calls.bitmaps], [1, 1, 0])
  // The numbers in the order of the struct in the shader.
  assert.equal(calls.bytes, 48)
  assert.deepEqual(calls.params, [.5, .375, 1.125, .875, .25, .5, .75, 0, 2, 3, 4, 0])
  wait(500)
  paint(true, true)
  assert.equal(calls.params[7], 0, 'the water rests with the scene')
  wait(50)
  paint(false, false)
  assert.ok(calls.params[7] > .04, 'and falls with it')
})

test('A lost download is tried again, at once in a window that opens again', async t => {
  const { calls, monitor, paint, load, lose, wait } = stage(t)
  paint()
  await lose()
  paint()
  assert.deepEqual([calls.asked, calls.failed], [1, 0], 'not with every frame, and the window goes on')
  wait(10_000)
  paint()
  assert.equal(calls.asked, 2)
  await lose()
  monitor.close()
  paint()
  assert.equal(calls.asked, 3)
  await load()
  paint(true)
  assert.equal(calls.draws, 1)
})

test('Closing leaves nothing on the card, also in the middle of loading', async t => {
  const { calls, monitor, paint, load } = stage(t)
  paint()
  monitor.close()
  await load()
  assert.deepEqual([calls.textures, calls.bitmaps, calls.refreshed], [0, 0, 0])
  paint()
  await load()
  assert.equal(calls.textures, 1)
  monitor.close()
  assert.equal(calls.textures, 0)
})

test('The clock starts over where every movement of the shader does', () => {
  // The pattern repeats after 256 cells, and the slide of the water after one.
  assert.match(shader, /& vec2u\(255u\)/)
  const rates = [...shader.matchAll(/\bt \* ([\d.]+)/g)].map(([, rate]) => Number(rate))
  assert.ok(rates.length >= 9, String(rates))
  for (const rate of rates) {
    const period = shader.includes(`fract(t * ${String(rate).replace(/^0/, '')}`) ? 1 : 256, turns = rate * m.moonfallLoop / period
    assert.ok(Math.abs(turns - Math.round(turns)) < 1e-9, `${rate} jumps after ${m.moonfallLoop} s`)
  }
  // The layers of the cloud have whole steps, so they come round together.
  for (const [, step] of shader.matchAll(/noise\(p \* ([\d.]+) \+/g)) assert.ok(Number.isInteger(Number(step)), step)
})

test('The shader and the crop agree on where the falls stand', () => {
  const number = name => Number(shader.match(new RegExp(`const ${name} = ([\\d.]+);`))[1])
  assert.deepEqual([number('lip'), number('foot'), number('middle')], [m.exampleFalls.lip, m.exampleFalls.foot, m.exampleFalls.x])
  assert.ok(Math.abs(number('shape') - m.exampleFalls.aspect) < 1e-3)
})
