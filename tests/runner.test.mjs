import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { test } from 'node:test'
import { startupOutcome, startupRequests } from './startup-requests.mjs'
import { build } from 'esbuild'
import { readTap, tapResults } from './tap-output.mjs'
import { checkTestSelection } from '../build/test-selection.mjs'
import { gpuLanes, nativePlan, redwoodLanes, runJobs, testPlan } from './test-plan.mjs'

// These have their own CLI and often require local recordings, a native
// device or a reference checkout. Their helpers still need a caller.
const studies = [
  'dive-coverage', 'fader-study', 'frame-cpu', 'gallery-native', 'loupe-gpu',
  'orrery-performance', 'performance-study', 'render-pairs', 'scene-clipping', 'scene-performance', 'sphere-motion',
  'studio-levels', 'studio-score', 'webgpu-study',
].map(name => `tests/${name}.mjs`)

test('an oversized diagnostic keeps every worker result and the original bytes', async t => {
  await mkdir('.cache', { recursive: true })
  const folder = await mkdtemp('.cache/report-')
  t.after(() => rm(folder, { recursive: true, force: true }))
  const header = 'TAP version 13\nok 1 - clean\n'
  const footer = 'not ok 2 - failed ✓\n1..2\n# tests 2\n# pass 1\n# fail 1\n# duration_ms 25'
  const short = Buffer.from(header + footer)
  const split = short.indexOf('✓') + 1
  const chunks = [short.subarray(0, split), short.subarray(split)]
  assert.equal(await readTap(chunks, folder, short.length), short.toString())
  assert.deepEqual(await readdir(folder), [])

  // Split the check mark across two 64 KiB reads. A very long non-result
  // must not hide the next line or turn its own contents into a result.
  const noise = 'ok 3 - noise\n'
  const pad = 2 * 65536 - 1 - Buffer.byteLength(header + '# ' + noise + 'not ok 2 - failed ')
  const prefix = '# ' + 'x'.repeat(pad)
  const all = Buffer.from(header + prefix + noise + footer)
  assert.equal(all.indexOf('✓') % 65536, 65535)
  const report = await readTap([all.subarray(0, 40), all.subarray(40, 5000), all.subarray(5000)], folder, 256)
  assert.deepEqual(await readFile(report.path), all)
  assert.deepEqual([...tapResults(report)].slice(1), ['ok 1 - clean', ...footer.split('\n')])
  const truncated = await readTap([Buffer.from(header + 'diagnostic'.repeat(8000))], folder, 100)
  assert.deepEqual([...tapResults(truncated)].slice(1), ['ok 1 - clean'])
  assert.notEqual(report.path, truncated.path)
})

test('every Node suite runs from one npm test entry and browser helpers have a test entry point', async t => {
  const { scripts } = JSON.parse(await readFile('package.json', 'utf8'))
  const entries = scripts.test.split(' && ').map((command) => {
    const entry = command.match(/^node (tests\/[-\w./]+\.mjs)$/)?.[1]
    assert.ok(entry, 'Identify the npm test entry point for ' + command)
    return entry
  })
  assert.equal(new Set(entries).size, entries.length, 'A test group is listed twice')
  const browser = scripts['test:browser'].match(/^node (\S+\.mjs) .*--test\b/)?.[1]
  assert.ok(browser, 'Identify the browser test entry point')
  const { metafile } = await build({
    entryPoints: [...entries, browser, ...studies], bundle: true, platform: 'node', format: 'esm',
    packages: 'external', write: false, metafile: true, outdir: 'out',
  })
  function reachable(roots, dynamic) {
    const visited = new Set(roots)
    for (const file of visited) {
      for (const edge of metafile.inputs[file].imports)
        if (!edge.external && (dynamic || edge.kind === 'import-statement')) visited.add(edge.path)
    }
    return visited
  }
  const files = (await readdir('tests', { recursive: true }))
    .filter(file => file.endsWith('.mjs'))
    .map(file => `tests/${file.replaceAll('\\', '/')}`)
  // Node caches imports within a group. Two top-level processes registering
  // the same suite, however, would run all of its tests twice.
  const suites = files.filter(file => file.endsWith('.test.mjs'))
  const groups = entries.map(entry => reachable([entry], false))
  for (const file of suites) {
    const owners = entries.filter((_, i) => groups[i].has(file))
    assert.equal(owners.length, 1, `${file} registered by ${owners.join(', ') || 'no npm test entry'}`)
  }
  // An entry hands its files to several processes. Together they must run
  // every suite it registers, and every test of a divided file, only once.
  for (const [i, entry] of entries.entries()) {
    const { together, alone } = await testPlan(entry, 8)
    const jobs = [...together, ...alone]
    const planned = Array.from(new Set(jobs.flatMap((job) => job.files)), (file) => [file, reachable([file], false)])
    for (const file of suites.filter((file) => groups[i].has(file))) {
      const owners = planned.filter(([, modules]) => modules.has(file)).map(([owner]) => owner)
      assert.equal(owners.length, 1, `${entry} runs ${file} through ${owners.join(', ') || 'no process'}`)
    }
    for (const [file, modules] of planned) {
      const parts = jobs.filter((job) => job.files.includes(file))
      const sources = await Promise.all([...modules].map((module) => readFile(module, 'utf8')))
      const titles = sources.flatMap((source) => Array.from(source.matchAll(/^ *test\((['"`])(.+?)\1, /gm), ([, , title]) => title))
      for (const title of titles) {
        const runs = parts.filter(({ pattern = '' }) => new RegExp(pattern).test(title))
        assert.equal(runs.length, 1, `${file} runs “${title}” ${runs.length} times`)
      }
    }
  }
  // Browser and review scripts load helpers on demand. Include the ES
  // modules in browser fixture strings which are bundled a second time.
  const helpers = reachable([...entries, browser, ...studies], true)
  for (const file of [...helpers]) {
    const source = await readFile(file, 'utf8')
    for (const [, fixture] of source.matchAll(/^\s*import [^\n]+ from ['"]\.\/(tests\/[^'"]+\.mjs)['"]/gm))
      helpers.add(fixture)
  }
  assert.deepEqual(files.filter(file => !helpers.has(file)), [], 'Unreachable test modules')
  t.diagnostic(`${suites.length} Node test files, ${files.length} modules including browser checks and ${studies.length} standalone studies. Native WebGPU ${process.env.CASCADE_DAWN ? 'enabled' : 'off (set CASCADE_DAWN)'}. Browser audio ${process.env.CASCADE_AUDIO_BROWSER ? 'enabled' : 'off (run npm run test:browser -- --audio)'}.`)
})

test('startup stops at the inline retry notice even if the application never registered', () => {
  const app = {}
  const notice = { firstChild: { textContent: ' The simulator couldn’t load. ' } }
  const cover = { querySelector: selector => selector === '[role="alert"]' ? notice : null }
  const nodes = new Map([['cascade-lab', app]])
  const page = { document: { querySelector: selector => nodes.get(selector) }, boot: { frames: [] } }
  assert.equal(startupOutcome(page), false)
  nodes.set('launch-status[failure]', cover)
  assert.deepEqual(startupOutcome(page), { error: 'The simulator couldn’t load.' })
  cover.failure = 'Device unavailable'
  assert.deepEqual(startupOutcome(page), { error: 'Device unavailable' })
  app.error = 'Failed to fetch'
  assert.deepEqual(startupOutcome(page), { error: 'Failed to fetch' })
  delete app.error
  delete cover.failure
  notice.firstChild = null
  assert.deepEqual(startupOutcome(page), { error: 'Application failed to load' })
  nodes.delete('launch-status[failure]')
  page.boot.frames[3] = { done: 121 }
  assert.equal(startupOutcome(page), false)
  page.boot.reveal = 145
  assert.deepEqual(startupOutcome(page), { error: null })
  delete page.boot.frames[3]
  assert.equal(startupOutcome(page), false)
})

test('failed startup identifies the visit and its local requests before the GPU exists', async () => {
  const { EventEmitter } = await import('node:events')
  const page = new EventEmitter()
  const url = 'http://127.0.0.1:1234/'
  const issues = startupRequests(page, url)
  const request = path => {
    const item = { url: () => path, failure: () => ({ errorText: 'net::ERR_FAILED' }) }
    page.emit('request', item)
    return item
  }
  const mesh = request(url + 'assets/mesh.bin?token=hidden')
  page.emit('requestfailed', mesh)
  page.emit('requestfailed', request('https://other.invalid/unrelated'))
  const terrain = request(url + 'terrain.js')
  page.emit('response', { status: () => 503, request: () => terrain })
  page.emit('requestfailed', terrain)
  issues.check('cold', '')
  assert.throws(() => issues.check('cold', 'Failed to fetch'), {
    message: 'cold startup failed — Failed to fetch\n/assets/mesh.bin net::ERR_FAILED\n/terrain.js HTTP 503',
  })
  issues.reset()
  page.emit('requestfailed', mesh)
  assert.throws(() => issues.check('repeat', 'Device lost'), { message: 'repeat startup failed — Device lost' })
})

test('browser selectors keep intentional combinations and reject shadowed or mistyped suites', () => {
  for (const options of [
    '--background --window-performance --source-windows', '--background --two-cores --window-performance --tool-windows',
    '', '--tools', '--background --tools', '--background --loupe', '--smoke-only --first-visit', '--smoke-only --toaster', '--tour-performance --prewarm', '--background --window-performance', '--interface --write-paths', '--smoke-only --source-windows', '--smoke-only --color', '--smoke-only --history', '--smoke-only --photo --sessions',
    '--background --audio --environmental', '--audio-soak', '--audio-soak --steady=Hydrogen', '--audio-soak --reported-cpus=8 --seconds=25', '--audio-soak --reported-cpus=2', '--background --audio-soak --seconds=15', '--background --two-cores --switch --opening',
    '--startup --network --card', '--artwork', '--balance --sound-patches --voices', '--balance --sound-tours --tour=A --tour=B',
    '--quality --gallery --scenes=0,97', '--balance --library --listen --scenes=351',
    '--balance --sound-tours --full --sensors --tour=Afterglow', '--smoke-only --pictures --preview-study', '--interface --tension',
  ]) checkTestSelection(['--serve', '--test', ...options.split(' ').filter(Boolean)])

  for (const options of [
    '--window-performance --source-windows --actions', '--window-performance --source-windows --tool-windows', '--toolbar --tool-windows', '--window-performance --windows', '--tools --toolbar', '--interface --source-windows',
    '--audio-soak --reported-cpus=0', '--audio-soak --reported-cpus=2 --reported-cpus=8', '--audio --reported-cpus=2',
    '--audio-soak --steady=', '--audio-soak --steady=a --steady=b', '--audio --steady=a',
    '--audio-soak --seconds=7201', '--audio-soak --seconds=11', '--audio-soak --seconds=120 --seconds=150',
    '--audio-soak --audio', '--audio-soak --seconds=no', '--audio --seconds=120', '--interface --smoke-only', '--smoke-only --toaster --crossfader', '--audio --toolbar', '--balance --audio', '--interface --capture',
    '--smoke-only --write-paths', '--smoke-only --links --capture', '--quality --probe',
    '--startup --card', '--startup --first-frame --card',
    '--tension', '--smoke-only --tension', '--interface --tension --write-paths',
    '--quality --scenes=0 --scenes=1', '--balance --library --scenes=3 --scenes=7', '--artwork --cover=custom.webp',
    '--balance --sound-tours --library', '--quality --scenes=', '--audoi',
  ]) assert.throws(() => checkTestSelection(options.split(' ')), /--/, options)
})

test('native suites keep isolated processes and run every gallery part and the remaining shader tests once', () => {
  for (const bad of ['0', '5', '', '1.5', '-1', 'four']) assert.throws(() => gpuLanes(bad), /CASCADE_GPU_WORKERS/)
  assert.equal(gpuLanes('1'), 1)
  assert.ok(gpuLanes('4') >= 1 && gpuLanes('4') <= 4)
  assert.throws(() => nativePlan([]), /No native tests/)
  const palms = 'tests/palm-view.test.mjs', another = 'tests/dye.test.mjs'
  const audit = 'tests/webgpu-audit.test.mjs'
  const { together } = nativePlan([another, palms, audit])
  assert.deepEqual(together[0], { files: [audit] })
  assert.ok(together.every(job => job.files.length === 1))
  assert.deepEqual(together.at(-1), { files: [another] })
  const jobs = together.filter(({ files }) => files[0] === palms)
  assert.equal(jobs.length, 5)
  for (const title of ['a bent space is the one the shader draws', 'another test',
    ...[1, 2, 3, 4].map(part => `no look hides the falls of a scene that opens, part ${part} of 4`)]) {
    assert.equal(jobs.filter(({ pattern }) => new RegExp(pattern).test(title)).length, 1, title)
  }
})

test('long gallery workers fit in the same budget as the other tests', async () => {
  const files = ['redwood-view', 'ice-front', 'dye', 'palm-view', 'redwood-view', 'settings']
  for (const count of [1, 2, 4, 8]) {
    let busy = 0
    const started = []
    const jobs = files.map(name => ({ files: [`tests/${name}.test.mjs`], name }))
    await runJobs(jobs, count, async job => {
      const cost = job.name === 'redwood-view' ? Math.min(redwoodLanes, count) : 1
      started.push(job.name)
      busy += cost
      assert.ok(busy <= count)
      await new Promise(setImmediate)
      busy -= cost
    })
    assert.equal(busy, 0)
    assert.deepEqual(started, files)
  }
})
