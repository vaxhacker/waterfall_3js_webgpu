import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { gunzipSync, gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { publicImports } from '../build/host.mjs'
import { buildPlayer, openingAssets } from '../build/player.mjs'

function browserGlobals(t, values) {
  for (const [key, value] of Object.entries(values)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before)
      else delete globalThis[key]
    })
  }
}

test('the standalone player has a bounded indexed bank and moving water without editor resources', async t => {
  await mkdir('.cache', { recursive: true })
  const dir = await mkdtemp('.cache/player-test-')
  t.after(() => rm(dir, { recursive: true, force: true }))
  const { files } = await buildPlayer(dir, true)
  assert.equal(files.length, 3)
  const [page, script, bank] = await Promise.all(files.map(name => readFile(dir + '/' + name)))
  assert.ok(page.includes(files[1]))
  assert.ok(script.includes(files[2]))
  assert.ok(!page.includes('Open editor'))
  assert.ok(!page.includes('app-'))
  assert.ok(gzipSync(script).length + bank.length + page.length < 750000, 'Keep the opening below 750 kB')
  const bytes = Uint8Array.from(gunzipSync(bank)).buffer
  const [land, count, water, version] = new Uint32Array(bytes, 0, 4)
  assert.equal(version, 1)
  assert.equal(bytes.byteLength, (40 + land + count + water) * 4)
  assert.ok(land > 0 && land % 8 === 0)
  assert.ok(count > 0 && count % 3 === 0)
  assert.ok(water > 72 && water % 24 === 0)
  assert.ok(new Uint32Array(bytes, 160 + land * 4, count).every(i => i < land / 8))
  const view = new Float32Array(bytes, 16, 36)
  assert.ok(view.every(Number.isFinite))
  assert.ok(view[3] > 0 && view[3] < 180)
  assert.ok(view[19] > 0, 'Positive flight speed')
  assert.ok(new Float32Array(bytes, 160, land).every(Number.isFinite))
  assert.ok(new Float32Array(bytes, 160 + (land + count) * 4, water).every(Number.isFinite))

  await t.test('a lost device cancels the download and a late landscape never takes the canvas', async t => {
    const lost = Promise.withResolvers()
    const arrival = Promise.withResolvers()
    const landscape = Promise.withResolvers()
    const device = {
      lost: lost.promise, addEventListener() {}, createShaderModule: () => ({}),
      createRenderPipelineAsync: async () => ({}),
    }
    const gpu = {
      requestAdapter: async () => ({ requestDevice: async () => device }),
      getPreferredCanvasFormat: () => 'bgra8unorm',
    }
    let signal, contexts = 0
    const status = { dataset: {} }
    const canvas = { getContext() { contexts++; return null } }
    browserGlobals(t, {
      location: new URL('https://test.invalid/player.html'),
      navigator: { gpu },
      document: { querySelector: id => id === '#water' ? canvas : id === '#status' ? status : {} },
      fetch: (_url, options) => { signal = options?.signal; return arrival.promise },
      performance: { mark(name) { if (name === 'landscape') landscape.resolve() } },
    })
    await import('data:text/javascript;base64,' + script.toString('base64'))
    lost.resolve()
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(status.dataset.error, 'true')
    // Even if the response was already on its way when the request was cancelled.
    arrival.resolve(new Response(bank))
    await landscape.promise
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(contexts, 0)
    assert.ok(signal?.aborted)
  })
})

test('the player asks a Chrome that has only just started for its graphics card again', async () => {
  const { outputFiles: [script] } = await build({
    entryPoints: ['src/player.ts'],
    plugins: [publicImports],
    define: { PLAYER_LAND: '"land.bin"' },
    loader: { '.wgsl': 'text', '.bin': 'empty' },
    bundle: true,
    write: false,
    format: 'iife',
  })
  const start = async answers => {
    const status = { dataset: {} }, never = new Promise(() => {})
    let asked = 0
    runInNewContext(script.text, {
      URLSearchParams,
      AbortController,
      performance,
      location: new URL('https://test.invalid/player.html'),
      // The landscape is still on its way.
      fetch: () => never,
      document: { querySelector: name => (name === '#status' ? status : {}) },
      navigator: { gpu: { requestAdapter: async () => answers[asked++] ?? null } },
    })
    await new Promise(resolve => setTimeout(resolve))
    return { asked, message: status.textContent }
  }
  const adapter = { requestDevice: () => new Promise(() => {}) }
  assert.deepEqual(await start([adapter]), { asked: 1, message: undefined })
  assert.deepEqual(await start([null, adapter]), { asked: 2, message: undefined })
  const { asked, message } = await start([])
  assert.equal(asked, 2)
  assert.match(message, /^WebGPU is unavailable/)
})

test('a hosted opening only needs a small bank and renderer, without a player page', async t => {
  await mkdir('.cache', { recursive: true })
  const dir = await mkdtemp('.cache/opening-test-')
  t.after(() => rm(dir, { recursive: true, force: true }))
  const { files, file, script } = await openingAssets(dir, false)
  assert.deepEqual(files, [script, file])
  assert.match(file, /^ravine-[0-9a-f]{16}\.bin$/)
  assert.match(script, /^opening-[0-9a-f]{16}\.js$/)
  const [bank, code] = await Promise.all([file, script].map(name => readFile(dir + '/' + name)))
  assert.ok(bank.length + code.length < 150000)
  const bytes = Uint8Array.from(gunzipSync(bank)).buffer
  const [land, count, water, version] = new Uint32Array(bytes, 0, 4)
  assert.equal(version, 1)
  assert.equal(bytes.byteLength, (40 + land + count + water) * 4)
  assert.ok(land > 0 && land % 8 === 0 && count > 0 && count % 3 === 0)
  assert.ok(water > 72 && water % 24 === 0)
  assert.ok(new Uint32Array(bytes, 160 + land * 4, count).every(i => i < land / 8))

  await t.test('a failed second frame removes the preview and immediately releases the editor', async t => {
    const { deviceForAudit } = await import('./gpu-commands.mjs')
    const device = deviceForAudit()
    let tick, removed = false, releases = 0
    const context = {
      configure() {}, unconfigure() {},
      getCurrentTexture: () => ({ createView: () => ({}) }),
    }
    const canvas = { dataset: {}, getContext: () => context, remove() { removed = true } }
    browserGlobals(t, {
      navigator: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } },
      innerWidth: 960, innerHeight: 540, document: { hidden: false },
      matchMedia: () => ({ matches: false }),
      requestAnimationFrame: callback => { tick = callback; return 1 },
      cancelAnimationFrame() {},
    })
    const { openingPlayer } = await import('data:text/javascript;base64,' + code.toString('base64'))
    // The page hands over the same stop. It gives the editor its turn, ends the
    // drawing and takes the canvas away.
    const controller = new AbortController(), release = () => { releases++ }
    const stop = () => { release(); controller.abort(); canvas.remove() }
    await openingPlayer(canvas, device, bytes, controller.signal, release, stop)
    assert.equal(canvas.dataset.frame, '1')
    assert.equal(releases, 0)
    const failure = Error('Preview fence failed')
    const warn = t.mock.method(console, 'warn', () => {})
    device.queue.onSubmittedWorkDone = async () => { throw failure }
    tick(performance.now() + 100)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(warn.mock.calls[0].arguments[1], failure)
    assert.equal(removed, true)
    assert.equal(releases, 1)
    assert.equal(device.log.live, 0)
  })
})
