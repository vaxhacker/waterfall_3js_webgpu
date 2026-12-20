import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { LandscapeCache } from './src/gpu/cache'
      export { fieldKey } from './src/gpu/field'
      export { prepare } from './src/gpu/preparation'
      export { preset, presets } from './src/sim/settings'
    `,
  },
  platform: 'node',
  target: 'es2022',
  bundle: true,
  format: 'esm',
  loader: { '.bin': 'binary' },
  write: false,
})
const { LandscapeCache, fieldKey, prepare, preset, presets } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const rain = preset(presets.findIndex((p) => p.name === 'Rain on the Desktop'))

test('switching foliage preserves solid triangles, collision heights, and fixed architecture', () => {
  const off = { ...rain, foliage: false }
  assert.notEqual(fieldKey(off), fieldKey(rain))
  const plants = prepare(rain, true)
  const bare = prepare(off, true)
  assert.equal(bare.solidCount, plants.solidCount)
  assert.equal(bare.vertices.length, bare.solidCount * 8)
  assert.deepEqual(bare.architecture, plants.architecture)
  assert.deepEqual(bare.terrain.heights, plants.terrain.heights)
  assert.ok(Buffer.from(bare.vertices.buffer, 0, bare.vertices.byteLength).equals(
    Buffer.from(plants.vertices.buffer, 0, bare.vertices.byteLength),
  ))
  assert.equal(fieldKey(rain), fieldKey({ ...rain, hemp: 100 }))
  assert.ok(plants.withoutHemp >= plants.solidCount)
  assert.ok(plants.withoutHemp < plants.vertices.length / 8)
  for (let i = plants.withoutHemp * 8; i < plants.vertices.length; i += 8)
    assert.equal(Math.floor(plants.vertices[i + 6]), 10)
  const vines = prepare({ ...rain, vineDensity: 1, vineDrop: 1 }, true)
  assert.equal(vines.withoutHemp, vines.vertices.length / 8, 'trailing vines keep the whole draw')
})

test('rapid selection coalesces in-flight landscape jobs, then releases waits after worker failure', async () => {
  const worker = globalThis.Worker
  const document = globalThis.document
  const messages = []
  const cache = new LandscapeCache()
  let running
  globalThis.document = { getElementById: () => null, querySelector: () => ({ content: 'terrain.js' }) }
  globalThis.Worker = class {
    constructor() {
      running = this
    }
    postMessage(message) {
      if (message.settings) messages.push(message)
    }
    terminate() {}
  }
  try {
    cache.prefetch(rain)
    const same = cache.request({ ...rain, hemp: 40 })
    const stale = cache.request(preset(0))
    const latest = cache.request(preset(1))
    assert.ok(same() && latest())
    assert.equal(stale(), false)
    assert.equal(messages.length, 1)
    running.onmessageerror()
    await new Promise(setImmediate)
    assert.ok(!latest() && !same())
  } finally {
    cache.dispose()
    if (worker === undefined) delete globalThis.Worker
    else globalThis.Worker = worker
    if (document === undefined) delete globalThis.document
    else globalThis.document = document
  }
})
