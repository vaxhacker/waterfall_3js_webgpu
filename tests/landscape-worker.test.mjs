import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { LandscapeWorker } from './src/gpu/landscape-worker'
      export { fieldKey, loadScans } from './src/gpu/field'
      export { startScanDownload } from './src/gpu/first-device'
      export { default as fieldUrl } from './src/materials/field.bin'
      export { validateSettings } from './src/sim/config'
      export { modulate } from './src/sim/modulation'
      export { preset } from './src/sim/settings'
    `,
  },
  platform: 'node',
  target: 'es2022',
  bundle: true,
  format: 'esm',
  // The hosted page downloads the scans. Other tests embed them.
  loader: { '.bin': 'file' },
  outdir: 'unused',
  write: false,
})
const code = outputFiles.find((file) => file.path.endsWith('.js')).text
let copies = 0
/** Each page starts without the scans, as after a reload. */
const page = () => import('data:text/javascript;base64,' + Buffer.from(`${code}\n// ${++copies}`).toString('base64'))

const scans = await readFile('src/materials/field.bin')
const landed = () => new Response(scans)
const heights = new Float32Array(1)

/** Stands in for the browser: a page with a worker script, and a download the test controls. */
function browser(t, fetch) {
  const messages = []
  const workers = []
  const before = Object.fromEntries(['Worker', 'document', 'fetch'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
  const set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
  set('document', { getElementById: () => null, querySelector: () => ({ content: 'terrain.js' }) })
  set('fetch', fetch)
  set('Worker', class {
    constructor() { workers.push(this) }
    postMessage(data) {
      messages.push(data)
      if (this.broken) queueMicrotask(() => this.onerror({ message: 'broken' }))
      else if ('id' in data) queueMicrotask(() => this.onmessage({ data: { id: data.id, heights, branches: [] } }))
    }
    terminate() {}
  })
  t.after(() => {
    for (const [name, value] of Object.entries(before)) {
      if (value) Object.defineProperty(globalThis, name, value)
      else delete globalThis[name]
    }
  })
  return { messages, workers, Worker: globalThis.Worker }
}

test('a landscape asked for before the scans arrive waits for them, and the worker goes on', async (t) => {
  let arrive, downloads = 0
  const { messages, workers } = browser(t, () => {
    downloads++
    return new Promise((resolve) => { arrive = () => resolve(landed()) })
  })
  const { LandscapeWorker, preset } = await page()
  const worker = new LandscapeWorker()
  const early = worker.build(preset(0), false)
  await new Promise(setImmediate)
  assert.equal(workers.length, 0)
  arrive()
  assert.ok(await early, 'the early landscape is built by the worker')
  assert.ok(await worker.build(preset(1), false), 'and so is the next')
  assert.equal(downloads, 1)
  assert.equal(workers.length, 1)
  assert.ok(messages[0].scans.vertices.length, 'the scans come first')
  assert.deepEqual(messages.slice(1).map(({ id }) => id), [1, 2])
  worker.release()
})

test('a restored automatic macro keeps zero-valued Octopus growth in the cache and worker', async (t) => {
  const { messages } = browser(t, async () => landed())
  const { LandscapeWorker, fieldKey, modulate, preset, validateSettings } = await page()
  const worker = new LandscapeWorker()
  const off = {
    ...preset(0), foliage: true, branchCover: 0, vineDrop: 0, vineDensity: 0, flow: 12,
    macro1: 50, macroMap: [], routes: {}, chainLanes: {}, routeAmounts: {}, routeRanges: {},
  }
  for (const key of ['branchCover', 'vineDrop', 'vineDensity']) {
    const arm = { key, low: 0, high: 1, at: 50, home: 0, curve: 1 }
    const scene = validateSettings({
      ...off, routes: { macro1: 16 }, octopus: { source: 'flow', targets: [arm] },
    })
    const ready = fieldKey({ ...off, [key]: 1 })
    assert.notEqual(ready, fieldKey(off))
    assert.equal(fieldKey(scene), ready)
    assert.equal(fieldKey({ ...scene, octopus: { source: 'octopusInput', targets: [arm] } }), fieldKey(off))
    const live = modulate(scene, 0, 1)
    assert.ok(live[key] > 0, key)
    assert.equal(fieldKey(live), ready)
    assert.ok(await worker.build(scene, false))
    const payload = structuredClone(messages.at(-1).settings)
    assert.ok(payload.macroMap[0].targets.some(target => target.key === 'flow'))
    assert.equal(fieldKey(payload), ready)
    assert.deepEqual(scene.macroMap, [])
    assert.deepEqual(live.macroMap, [])
  }
  worker.release()
})

test('of two landscapes asked for before the scans arrive, the worker builds the first and both get an answer', async (t) => {
  let arrive
  const { workers } = browser(t, () => new Promise((resolve) => { arrive = () => resolve(landed()) }))
  const { LandscapeWorker, preset } = await page()
  const worker = new LandscapeWorker()
  const both = Promise.all([worker.build(preset(0), false), worker.build(preset(1), false)])
  arrive()
  const [first, second] = await both
  assert.ok(first)
  assert.equal(second, undefined)
  assert.equal(workers.length, 1)
  worker.release()
})

test('a failed or endless download gives the landscape back, and a later one still uses the worker', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const answers = [() => Promise.reject(Error('offline')), () => new Promise(() => {})]
  const { workers } = browser(t, () => answers.shift()())
  const { LandscapeWorker, preset } = await page()
  const worker = new LandscapeWorker()
  assert.equal(await worker.build(preset(0), false), undefined)
  const stuck = worker.build(preset(0), false)
  t.mock.timers.tick(10_000)
  assert.equal(await stuck, undefined)
  assert.equal(workers.length, 0)

  const retry = await page()
  answers.push(() => Promise.reject(Error('offline')), async () => landed())
  const other = new retry.LandscapeWorker()
  assert.equal(await other.build(preset(0), false), undefined)
  assert.ok(await other.build(preset(0), false))
  other.release()
})

test('a late watchdog lets an already queued bank through once and still retires a hung worker', async t => {
  const { Worker, workers } = browser(t, async () => landed())
  const { LandscapeWorker, loadScans, preset } = await page()
  await loadScans()
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const jobs = []
  Worker.prototype.postMessage = data => { if (data.id) jobs.push(data.id) }
  const worker = new LandscapeWorker()
  const scene = preset(0)
  const queued = worker.build(scene, false)
  now += 15_000
  t.mock.timers.tick(10_000)
  workers[0].onmessage({ data: { id: jobs[0], heights, branches: [] } })
  assert.ok(await queued)
  const stuck = worker.build(scene, false)
  now += 15_000
  t.mock.timers.tick(10_000)
  t.mock.timers.tick(100)
  assert.equal(await stuck, undefined)
  const onTime = worker.build(scene, false)
  now += 10_000
  t.mock.timers.tick(10_000)
  assert.equal(await onTime, undefined)
  assert.equal(workers.length, 2)
  worker.release()
})

test('a page that closes while the scans load starts no worker', async (t) => {
  let arrive
  const { workers } = browser(t, () => new Promise((resolve) => { arrive = () => resolve(landed()) }))
  const { LandscapeWorker, preset } = await page()
  const worker = new LandscapeWorker()
  const early = worker.build(preset(0), false)
  worker.release()
  arrive()
  assert.equal(await early, undefined)
  assert.equal(workers.length, 0)
})

test('a worker that breaks is not tried again', async (t) => {
  const { workers, Worker } = browser(t, async () => landed())
  Worker.prototype.broken = true
  const { LandscapeWorker, preset } = await page()
  const worker = new LandscapeWorker()
  assert.equal(await worker.build(preset(0), false), undefined)
  delete Worker.prototype.broken
  assert.equal(await worker.build(preset(0), false), undefined)
  assert.equal(workers.length, 1)
})

test('streamed terrain matches a normal build and never supplies a changed selection', async () => {
  const { openingLand } = await import('../build/opening-land.mjs')
  const settings = await openingLand({ includeSound: true })
  const seed = await openingLand()
  assert.ok(Object.keys(settings).some(key => key.startsWith('audio')))
  assert.ok(!Object.keys(seed).some(key => key.startsWith('audio')))
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './src/gpu/prepare-worker'
        export { decode } from './src/gpu/field'
        export const worker = self
      `,
    },
    banner: { js: 'const self = {}' },
    define: { __openingLand: JSON.stringify(seed) },
    bundle: true, write: false, format: 'esm', loader: { '.bin': 'empty' },
  })
  const source = Buffer.from(outputFiles[0].contents).toString('base64')
  async function run(mode, requested) {
    const { worker, decode } = await import(`data:text/javascript;base64,${source}#${++copies}`)
    const replies = []
    worker.postMessage = data => replies.push(data)
    let delayed
    if (mode !== 'ordinary') worker.onmessage({ data: { beginOpening: true } })
    if (mode === 'stream') {
      worker.onmessage({ data: { landscape: landed().body } })
      await new Promise(setImmediate)
    } else if (mode === 'late') {
      const landscape = new ReadableStream({ start(controller) { delayed = controller } })
      worker.onmessage({ data: { landscape } })
    }
    assert.equal(replies.length, 0, 'preparation cannot publish a selection')
    worker.onmessage({ data: { scans: decode(scans) } })
    worker.onmessage({ data: { id: 1, settings: requested, miniature: false } })
    assert.equal(replies.length, 1, 'the requested bank must not wait for a delayed stream')
    if (delayed) {
      delayed.enqueue(scans)
      delayed.close()
      await new Promise(setImmediate)
      assert.equal(replies.length, 1, 'a late stream cannot publish another reply')
    }
    // Imported modules stay cached. Release the worker stub's reference to
    // its packed reply before the next full bank is allocated.
    worker.postMessage = undefined
    return replies[0]
  }
  const normal = await run('ordinary', settings)
  assert.equal(normal.reusedOpening, false)
  // No transferable stream is needed to reuse the scan-independent bank.
  for (const mode of ['stream', 'late', 'no-stream']) {
    const cached = await run(mode, settings)
    assert.equal(cached.reusedOpening, true, mode)
    assert.deepEqual(cached.vertices, normal.vertices)
    assert.deepEqual(cached.heights, normal.heights)
    assert.deepEqual(cached.field.values, normal.field.values)
  }
  for (const mode of ['stream', 'late']) {
    const changed = await run(mode, { ...settings, terrainSeed: settings.terrainSeed + 1 })
    assert.equal(changed.reusedOpening, false, mode)
  }
})

test('a failed speculative scan does not fail startup when the app can fetch it', async t => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'waterfallOpening')
  Object.defineProperty(globalThis, 'waterfallOpening', { value: {}, configurable: true })
  t.after(() => {
    if (before) Object.defineProperty(globalThis, 'waterfallOpening', before)
    else delete globalThis.waterfallOpening
  })
  const calls = []
  browser(t, async url => {
    calls.push(url)
    return calls.length === 1 ? new Response(null, { status: 503 }) : landed()
  })
  const { fieldUrl, loadScans, startScanDownload } = await page()
  startScanDownload(fieldUrl)
  await Promise.all([loadScans(), loadScans()])
  assert.deepEqual(calls, [fieldUrl, fieldUrl])
})
