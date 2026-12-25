import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { LandscapeWorker } from './src/renderer/land/terrain/landscape-worker'
      export { preset } from './src/simulation/settings/settings'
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
