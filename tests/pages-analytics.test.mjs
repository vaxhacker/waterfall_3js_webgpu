import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import worker from '../analytics/worker.mjs'

const token = 'a'.repeat(32)
const html = '<head><meta name="cascade-version" content="1234"></head><body>Waterfall</body>'

async function stage(t) {
  const dir = await mkdtemp(join(tmpdir(), 'waterfall-pages-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const write = (file, value) => writeFile(join(dir, file), value)
  const read = (file) => readFile(join(dir, file), 'utf8')
  const run = (value, endpoint = '') => spawnSync(process.execPath, ['build/pages-analytics.mjs', dir], {
    env: { ...process.env, WATERFALL_ANALYTICS_ENDPOINT: endpoint, CLOUDFLARE_ANALYTICS_TOKEN: value }, encoding: 'utf8',
  })
  await write('CNAME', 'thewaterfall.co\n')
  await write('index.html', html)
  return { read, write, run }
}

test('Pages analytics only loads on the production origins and leaves the offline copy alone', async t => {
  const { read, write, run } = await stage(t)
  await write('offline.html', html)
  const result = run(token)
  assert.equal(result.status, 0, result.stderr)
  const page = await read('index.html')
  assert.equal(await read('offline.html'), html)
  assert.equal(page.replace(/<!-- Cloudflare Web Analytics -->.*<!-- End Cloudflare Web Analytics -->\n/s, ''), html)
  const loader = page.match(/<script>(.*?)<\/script>/s)[1]
  const liveSites = ['https://thewaterfall.co', 'https://www.thewaterfall.co']
  const copies = ['https://fork.github.io', 'https://otherthewaterfall.co', 'http://localhost:5173', 'null']
  for (const origin of [...liveSites, ...copies]) {
    const scripts = []
    const document = {
      querySelector() {},
      createElement(tag) { return { tag, setAttribute(key, value) { this[key] = value } } },
      head: { append(script) { scripts.push(script) } },
    }
    runInNewContext(loader, { location: { origin }, document, window: new EventTarget(),
      localStorage: {getItem() {return null}}, matchMedia: () => ({matches: false}) })
    const live = liveSites.includes(origin)
    assert.equal(scripts.length, live ? 1 : 0, origin)
    if (live) {
      assert.equal(scripts[0].tag, 'script')
      assert.equal(scripts[0].type, 'module')
      assert.equal(scripts[0].src, 'https://static.cloudflareinsights.com/beacon.min.js')
      assert.deepEqual(JSON.parse(scripts[0]['data-cf-beacon']), { token })
    }
  }
  assert.match(run(token).stderr, /already installed/)
  assert.equal(await read('index.html'), page)
})

test('Pages analytics rejects missing or unsafe IDs, other sites and unbuilt HTML before writing', async t => {
  const { read, write, run } = await stage(t)
  for (const value of ['', '</script>']) assert.match(run(value).stderr, /CLOUDFLARE_ANALYTICS_TOKEN/)
  assert.match(run(token, 'https://example.com/</script>').stderr, /endpoint/)
  await write('CNAME', 'other.example')
  assert.match(run(token).stderr, /CNAME/)
  assert.equal(await read('index.html'), html)
  await write('CNAME', 'thewaterfall.co')
  await write('index.html', '<body>Template</body>')
  assert.match(run(token).stderr, /built WaterfallSim/)
  assert.equal(await read('index.html'), '<body>Template</body>')
})

test('one switch gates the beacon and all event writes, including reload and blocked storage', async t => {
  const { run, read } = await stage(t)
  assert.equal(run(token, 'https://metrics.thewaterfall.co/event').status, 0)
  const loader = (await read('index.html')).match(/<script>(.*?)<\/script>/s)[1]
  const scripts = [], sends = []
  const saved = new Map()
  const localStorage = { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) }
  function load() {
    const window = new EventTarget()
    const document = Object.assign(new EventTarget(), {
      querySelector: () => ({content: '1.15.0'}),
      createElement: () => ({setAttribute() {}}),
      head: {append: script => scripts.push(script)},
    })
    runInNewContext(loader, { window, document, localStorage, Event, location: {origin: 'https://thewaterfall.co'},
      matchMedia: () => ({matches: false}), fetch: async (_, options) => { sends.push(options) } })
    return window.waterfallAnalytics
  }
  const tab = load()
  tab.report('launch')
  assert.equal(sends.length, 1)
  assert.equal(sends[0].credentials, 'omit')
  assert.equal(sends[0].referrerPolicy, 'no-referrer')
  tab.set(false)
  tab.report('fatal')
  const next = load()
  assert.equal(next.enabled, false)
  next.report('ready')
  assert.equal(sends.length, 1)
  assert.equal(scripts.length, 1)
  next.set(true)
  assert.equal(load().enabled, true)
  assert.equal(sends.length, 2)
  localStorage.getItem = () => {throw Error('blocked')}
  assert.equal(load().enabled, false)
  assert.equal(sends.length, 2)
  assert.equal(scripts.length, 2)
})

test('the collector accepts bounded metrics and rejects other origins and raw details', async () => {
  const points = []
  const post = async (row, origin = 'https://thewaterfall.co') => {
    const body = JSON.stringify(row)
    const headers = { Origin: origin, 'Content-Type': 'text/plain', 'Content-Length': String(Buffer.byteLength(body)) }
    const request = new Request('https://metrics.thewaterfall.co/event', {method: 'POST', headers, body})
    return (await worker.fetch(request, { EVENTS: {writeDataPoint: point => points.push(point)} })).status
  }
  const valid = ['fatal', '1.15.0', 'desktop', 1000, 0, -1]
  assert.equal(await post(valid, 'https://fake.thewaterfall.co'), 403)
  assert.equal(await post([...valid, 'private text']), 400)
  assert.equal(await post(['not-allowed', ...valid.slice(1)]), 400)
  assert.equal(await post(['scene', '1.15.0', 'desktop', 12000, 8888, 42]), 400)
  assert.equal(await post(['x'.repeat(300)]), 413)
  assert.equal(await post(valid), 204)
  assert.deepEqual(points, [{indexes: ['fatal'], blobs: ['fatal', '1.15.0', 'desktop', 'live'], doubles: [1000, 0, -1]}])
})

test('playback summarizes one qualifying scene and one active minute', async () => {
  const { build } = await import('esbuild')
  const { outputFiles } = await build({
    entryPoints: ['src/analytics.ts'], write: false, format: 'iife', globalName: 'analytics',
  })
  const events = []
  const state = { enabled: false, report: (...event) => events.push(event) }
  const sample = runInNewContext(outputFiles[0].text + '\nnew analytics.PlaybackSample()', {window: {waterfallAnalytics: state}})
  const play = (seconds, index) => {
    for (let i = 0; i < seconds; i++) sample.add(index, 1000, 30)
  }
  play(60, 1)
  state.enabled = true
  sample.add(1, 60000, 2)
  play(9, 1)
  play(9, 2)
  assert.deepEqual(events, [])
  play(1, 2)
  play(40, 3)
  assert.deepEqual(events, [['scene', 10000, 30, 2]])
  play(61, 3)
  assert.deepEqual(events, [['scene', 10000, 30, 2], ['minute', 60000]])
})
