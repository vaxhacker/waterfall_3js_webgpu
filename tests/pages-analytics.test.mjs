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
      querySelector() {}, addEventListener() {},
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

test('analytics modes gate the beacon and all event writes, including reload and blocked storage', async t => {
  const { run, read } = await stage(t)
  assert.equal(run(token, 'https://metrics.thewaterfall.co/event').status, 0)
  const loader = (await read('index.html')).match(/<script>(.*?)<\/script>/s)[1]
  const scripts = [], sends = []
  const saved = new Map()
  const localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) }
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
  assert.equal(tab.mode, 'standard')
  tab.report('scene_rating', 0, 0, 8, 'water', 5)
  tab.report('app_launch', 0, 0, 1)
  tab.report('scene_select', 0, 0, 2)
  tab.report('sound')
  tab.report('launch')
  assert.equal(sends.length, 1)
  assert.equal(sends[0].credentials, 'omit')
  assert.equal(sends[0].referrerPolicy, 'no-referrer')
  tab.set('off')
  tab.report('fatal')
  const next = load()
  assert.equal(next.mode, 'off')
  next.report('ready')
  assert.equal(sends.length, 1)
  assert.equal(scripts.length, 1)
  next.set('standard')
  assert.equal(load().mode, 'standard')
  assert.equal(sends.length, 2)
  localStorage.getItem = () => {throw Error('blocked')}
  assert.equal(load().mode, 'off')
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
  assert.deepEqual(points, [{indexes: ['fatal'], blobs: ['fatal', '1.15.0', 'desktop', 'live', ''], doubles: [1000, 0, -1, 0]}])
  const row = ['app_rating', '1.15.0', 'desktop', 0, 0, 17]
  for (const invalid of [row, [...row,'water',4], [...row,'fun',6], [...row, 'fun', -1],
    [...row,'secret text',4], ['scene','1.15.0','desktop',10000,60,4], [...valid, '', 0]]) {
    assert.equal(await post(invalid), 400)
  }
  assert.equal(await post([...row,'fun',4]), 204)
  assert.equal(await post([...row,'fun',0]), 204)
  assert.deepEqual(points[1].doubles,[0,0,17,4])
  assert.equal(points[1].blobs[4], 'fun')
  assert.equal(points.length, 3)
})

test('standard FPS excludes the scene ID and the extended minute starts after opt-in', async () => {
  const { build } = await import('esbuild')
  const { outputFiles } = await build({
    entryPoints: ['packages/waterfall-core/src/analytics.ts'], write: false, format: 'iife', globalName: 'analytics',
  })
  const events = []
  const state = { mode: 'off', available: true, revision: 0, report: (...event) => events.push(event) }
  const sample = runInNewContext(outputFiles[0].text + '\nnew analytics.PlaybackSample()', {window: {waterfallAnalytics: state}})
  const play = (seconds, index) => {
    for (let i = 0; i < seconds; i++) sample.add(index, 1000, 30)
  }
  play(60, 1)
  state.mode = 'standard'
  sample.add(1, 60000, 2)
  play(9, 1)
  play(9, 2)
  assert.deepEqual(events, [])
  play(1, 2)
  play(60, 3)
  state.mode = 'extended'
  state.revision++
  play(59, 3)
  assert.deepEqual(events, [['scene', 10000, 30]])
  play(61, 3)
  assert.deepEqual(events, [['scene', 10000, 30], ['minute']])
})

test('Extended collects only new catalog ratings, coalesces edits and drops pending rows on downgrade', async () => {
  const { build } = await import('esbuild')
  const { analyticsScript } = await import('../build/analytics-client.mjs')
  const result = await build({
    stdin: { contents: `
      export { analyticsCatalog, popularity } from './packages/waterfall-core/src/analytics'
      export { sceneRatings, appRatings } from './packages/waterfall-core/src/ui/ratings-store'`, resolveDir: process.cwd() },
    format: 'iife', bundle: true, write: false, globalName: 'app', loader: {'.bin':'binary'},
  })
  const sent = []
  const saved = new Map([['waterfallsim.analytics','on'], ['cascade.scene-ratings.v1','{"Falls":{"overall":2}}']])
  const window = new EventTarget()
  const document = Object.assign(new EventTarget(), {querySelector: () => ({content:'1.15.0'}), hidden:true})
  const localStorage = {getItem: key => saved.get(key) ?? null, setItem: (key,value) => saved.set(key,value)}
  const app = runInNewContext(analyticsScript('', 'https://metrics.thewaterfall.co/event') + ';\n' + result.outputFiles[0].text + '\napp', {
    window, document, localStorage, setTimeout, clearTimeout, Event, EventTarget, TextEncoder, TextDecoder,
    matchMedia: () => ({matches:false}), fetch: async (_, opts) => { sent.push(JSON.parse(opts.body)) },
  })
  const settings = window.waterfallAnalytics
  assert.equal(settings.mode,'standard')
  app.analyticsCatalog([{name:'Falls'}], {waterfallscript:{}, mixer:{}}, [{name:'Day'}])
  const flush = () => document.dispatchEvent(new Event('visibilitychange'))
  app.sceneRatings.rate('Falls','water',4)
  app.popularity('app_launch','mixer')
  settings.set('extended')
  assert.equal(app.sceneRatings.all().get('Falls').overall, 2)
  flush()
  assert.equal(sent.length, 1)
  app.appRatings.rate('mixer','fun',1)
  app.appRatings.rate('mixer','fun',5)
  app.sceneRatings.rate('Falls','water',4)
  app.sceneRatings.rate('private scene','overall',5)
  app.popularity('app_launch','private app')
  flush()
  assert.deepEqual(sent.slice(1), [
    ['app_rating','1.15.0','desktop',0,0,1,'fun',5],
    ['scene_rating','1.15.0','desktop',0,0,0,'water',4],
  ])
  app.popularity('scene_select',0)
  app.popularity('scene_select',0)
  app.appRatings.rate('mixer','overall',3)
  saved.set('waterfallsim.analytics','off')
  window.dispatchEvent(Object.assign(new Event('storage'), {key:'waterfallsim.analytics'}))
  assert.equal(settings.mode, 'off')
  flush()
  assert.equal(sent.length, 5)
  settings.set('extended')
  app.appRatings.rate('mixer','fun',0)
  flush()
  assert.equal(sent.at(-1).at(-1), 0)
  for (let i = 0; i < 150; i++) app.popularity('app_launch', 'waterfallscript')
  assert.equal(sent.length, 121)
  settings.set('standard')
  settings.report('fatal')
  assert.equal(sent.at(-1)[0], 'fatal')
})

test('popularity separates direct choices, launches, favorites, clears and scores', async () => {
  const { rankings } = await import('../analytics/rankings.mjs')
  const row = (blob1, double3, total, double4 = 0, blob5 = '') => ({ blob1, double3, total, double4, blob5 })
  const result = rankings([
    row('scene_select', 0, 5), row('scene_select', 1, 3), row('scene_random', 1, 40),
    row('scene_rating', 0, 2, 5, 'overall'), row('scene_rating', 0, 1, 2, 'overall'),
    row('scene_rating', 0, 3, 0, 'overall'), row('scene_rating', 0, 9, 1, 'water'),
    row('app_launch', 0, 7), row('app_favorite', 0, 2, 1), row('app_favorite', 0, 1, 0),
    row('app_rating', 0, 1, 3, 'fun'), row('tour_start', 0, 2), row('tour_complete', 0, 1),
  ], { scenes: ['Water', 'Sky'], apps: ['Mixer'], tours: ['Sun'] })
  assert.deepEqual(result.scenes.map(s => s.name), ['Water', 'Sky'])
  assert.equal(result.scenes[0].overall, '4.00')
  assert.equal(result.scenes[0].votes, 3)
  assert.equal(result.ratings.find(r => r.category === 'overall').clears, 3)
  assert.equal(result.apps[0].launches, 7)
  assert.equal(result.apps[0].favorites, 2)
  assert.equal(result.apps[0].removals, 1)
  assert.equal(result.apps[0].overall, '—')
  assert.equal(result.tours[0].completions, 1)
})
