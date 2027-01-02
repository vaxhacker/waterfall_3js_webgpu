import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { resolve } from 'node:path'
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { observeStartupFrames, startupOutcome, startupRequests } from './startup-requests.mjs'
import { build } from 'esbuild'
import { withCommandSource } from './gpu-command-bundle.mjs'
import { followTap, readTap, tapResults, workerReport } from './tap-output.mjs'
import { packageMode, recordPackage, verifyPackage } from '../build/test-package.mjs'
import { checkTestSelection } from '../build/test-selection.mjs'
import { cpuLanes, testCpus, workerThreads } from './cores.mjs'
import { runUI, uiPlans, uiShard } from './ui-shard.mjs'
import { cpuPlan, defaultBatchSize, distribute, gpuLanes, nativePlan, partitionJobs, redwoodLanes, runJobs, sdkLanes, sdkPlan, testPlan } from './test-plan.mjs'

// These have their own CLI and often require local recordings, a native
// device or a reference checkout. Their helpers still need a caller.
const studies = [
  'player', // Standalone Player and its browser performance measurements.
  'firefox', // Installed Firefox, using a fresh profile and a production build.
  'spectra-meters-device', // Muted Chrome, with optional review pictures.
  'the-squirts/run', 'the-squirts/deep', 'the-squirts/listen-tour', 'the-squirts/report', 'the-squirts/music', 'the-squirts/map', 'the-squirts/masks', 'the-squirts/release', 'the-squirts/jog-listen',
  'felis-drink', 'felis-plates', 'felis-studio', 'felis-study/profiles', 'felis-study/run', 'felis-study/audit',
  'felis-study/workbench', 'felis-study/tables', // Bundled entry points in the reference workbench.
  'sdk-consumer', // Clean package installation, with optional muted Chrome checks.
  'donut-compatibility', // Compares an installed example with a local math-donuts checkout.
  'sdk-music-explorer-browser', // Desktop panes, owner jumps, folder gestures and touch layouts.
  'music-slider-storm', // Exhaustive Lit range inputs, including every pad and pattern cell.
  'music-pad-worklet-browser', // Sample comparisons during busy layouts and queued pad edits.
  'room-wasm-browser', // Minified room worklets recover after processor failure at three sample rates.
  'music-stress/run', // Seeded real-browser playback and profiling on an isolated desk.
  'sdk-music-titlebar', // Real devices in muted Chrome, with optional review pictures.
  'music-webmcp-browser', // Chrome's native WebMCP registry and tools on a built Music page.
  'sdk-music-chain-browser', // The device chain and its windows on a real desk, with optional pictures.
  'sdk-music-export-browser', // The Export window: files, progress, cancel and what the exported audio holds.
  'sdk-music-notes-audio', // Notes on the Constellation instruments, rendered and measured in muted Chrome.
  'sdk-music-returns-browser', // Four returns with real effects, live and in exports.
  'sdk-music-picker-browser', // The same for the device picker.
  'sdk-phosphor-bench', 'sdk-phosphor-orbits', 'sdk-phosphor-timing',
  'audio-rack-stress', 'audio-slider-travel', 'vintage-controls', 'vintage-room-bench',
  'bells-master', 'dial-response', 'insert-response',
  'limiter-device', 'limiter-stress', 'mixer-combinations', 'night-glass',
  ...(existsSync('src/audio/mastering.ts') ? ['mastering-delivery', 'mastering-rates'] : []),
  'audio-layout', 'check-link-release', 'dive-coverage', 'fader-study', 'field-delivery', 'field-desk-live', 'frame-cpu', 'gallery-native', 'loading-priority-native', 'loupe-gpu',
  'orrery-performance', 'performance-study', 'render-pairs', 'render-stress', 'rock-rebuilds', 'routing-matrix', 'scene-clipping', 'scene-performance',
  'slider-stress', 'sphere-motion', 'strip-isolation', 'studio-levels', 'studio-score', 'vintage-browser', 'webgpu-study',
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

test('a package pin can never silently select a rebuild or a different target', () => {
  const proof = '.cache/test-package.json'
  const input = 'package-' + 'a'.repeat(64)
  const record = { WATERFALL_RECORD_PACKAGE: '1' }
  const manifest = { WATERFALL_TEST_PACKAGE: proof }
  const pinned = { WATERFALL_CHECK_INPUT: input }
  const both = { ...pinned, ...manifest }
  const browser = (env, args = []) => packageMode(true, false, args, env)
  assert.deepEqual(browser(both), { proof, input, record: false })
  assert.equal(browser({ WATERFALL_CHECK_INPUT: 'some-other-check' }).proof, undefined)
  assert.equal(packageMode(false, false, [], record).record, true)
  assert.throws(() => browser(pinned), /requires WATERFALL_TEST_PACKAGE/)
  assert.throws(() => browser(manifest), /WATERFALL_CHECK_INPUT/)
  assert.throws(() => browser({ ...manifest, WATERFALL_CHECK_INPUT: 'package-short' }), /WATERFALL_CHECK_INPUT/)
  assert.throws(() => browser(both, ['--balance']), /packaged browser/)
  assert.throws(() => browser(both, ['--interface', '--write-paths']), /packaged browser/)
  assert.throws(() => browser(both, ['--artwork']), /packaged browser/)
  assert.throws(() => browser(both, ['--quality', '--baseline']), /packaged browser/)
  assert.throws(() => browser(record), /production build/)
  assert.throws(() => packageMode(false, true, [], record), /production build/)
  assert.throws(() => packageMode(false, false, [], both), /packaged browser/)
  assert.throws(() => packageMode(true, false, [], both, 'tests'), /same checkout/)
  assert.throws(() => packageMode(false, false, [], record, 'tests'), /same checkout/)
})

test('browser checks require both complete editions on the recorded revision', async t => {
  await mkdir('.cache', { recursive: true })
  const root = await mkdtemp('.cache/browser-check-')
  t.after(() => rm(root, { recursive: true, force: true }))
  const dist = root + '/dist'
  const site = ['index.html', 'version.json', 'audio/water.wav', 'audio/field/shore.mp3', 'audio/song.mp3']
  const audio = ['audio/water.wav', 'audio/song.mp3']
  const stamp = 'feedface01234567'
  const head = '1'.repeat(40), tree = '2'.repeat(40)
  const snapshot = () => ({ head, tree })
  const proof = root + '/.cache/test-package.json'
  const write = (name, contents) => writeFile(dist + '/' + name, contents)
  await mkdir(dist + '/audio/field', { recursive: true })
  await writeFile(root + '/package.json', JSON.stringify({ version: '1.2.3' }))
  await write('version.json', JSON.stringify(stamp))
  await write('site.json', JSON.stringify(site))
  for (const file of ['offline.html', ...site.filter(name => !name.endsWith('.json'))]) await write(file, file)

  const record = (files = audio, before = snapshot()) => recordPackage(before, '1.2.3', files, root, snapshot)
  await assert.rejects(record([...audio, site[3]]), /soak files/)
  await assert.rejects(record(audio, { head: tree, tree }), /checkout changed/)
  const pin = 'package-' + await record()
  const verify = (input = pin, inspect = snapshot) => verifyPackage(proof, input, root, inspect)
  assert.deepEqual(await verify(), audio)
  await assert.rejects(verify('wrong'), /WATERFALL_CHECK_INPUT/)
  await assert.rejects(verify(pin, () => ({ head: tree, tree })), /wrong commit/)
  await assert.rejects(verify(pin, () => ({ head, tree: head })), /wrong commit/)
  let calls = 0
  await assert.rejects(verify(pin, () => ({ head, tree: calls++ ? head : tree })), /checkout changed/)
  const body = await readFile(proof, 'utf8')
  await writeFile(proof, body + '\n')
  await assert.rejects(verify(), /WATERFALL_CHECK_INPUT/)
  await writeFile(proof, body)
  for (const file of ['index.html', 'audio/field/shore.mp3', 'offline.html']) {
    await write(file, 'modified')
    await assert.rejects(verify(), /changed /)
    await rm(dist + '/' + file)
    await assert.rejects(verify(), /missing package files/)
    await write(file, file)
  }
  await write('extra.js', 'stale')
  await assert.rejects(verify(), /unexpected/)
  await assert.rejects(record(), /unexpected/)
  await rm(dist + '/extra.js')
  await write('version.json', JSON.stringify('1000000000000000'))
  await assert.rejects(verify(), /wrong version/)
  await write('version.json', JSON.stringify(stamp))
  await write('site.json', JSON.stringify([...site, 'index.html']))
  await assert.rejects(verify(), /missing package files/)
  await write('site.json', JSON.stringify(site))
  if (process.platform !== 'win32') {
    await symlink('index.html', dist + '/alias.html')
    await assert.rejects(verify(), /regular file/)
    await rm(dist + '/alias.html')
    await symlink('audio', dist + '/nested')
    await assert.rejects(verify(), /regular file/)
    await rm(dist + '/nested')
  }
  assert.deepEqual(await verify(), audio)
})

test('every Node suite runs from one npm test entry and browser helpers have a test entry point', async t => {
  const { scripts } = JSON.parse(await readFile('package.json', 'utf8'))
  const [node, runner, mode, ...entries] = scripts.test.split(' ')
  assert.deepEqual([node, runner, mode], ['node', 'tests/parallel.mjs', '--cpu'])
  assert.ok(entries.length)
  for (const entry of entries) assert.match(entry, /^tests\/[-\w./]+\.mjs$/)
  assert.equal(new Set(entries).size, entries.length, 'A test group is listed twice')
  const browser = scripts['test:browser'].match(/^node (\S+\.mjs) .*--test\b/)?.[1]
  assert.ok(browser, 'Identify the browser test entry point')
  const pages = scripts['test:pages'].match(/^node (tests\/[-\w./]+\.mjs)$/)?.[1]
  assert.ok(pages, 'Identify the Pages test entry point')
  const donut = scripts['sdk:donut'].match(/^node (build\/[-\w./]+\.mjs)$/)?.[1]
  assert.ok(donut, 'Identify the Donut example builder and its browser checks')
  // The launcher imports this hook from the worker's generated entry.
  const hook = 'tests/worker-ready.mjs'
  const entryPoints = [...entries, browser, pages, donut, hook, ...studies]
  const { metafile } = await build({
    entryPoints, bundle: true, platform: 'node', format: 'esm',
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
  for (const file of await readdir('community')) {
    if (file.endsWith('.test.mjs')) suites.push('community/' + file)
  }
  const groups = entries.map(entry => reachable([entry], false))
  for (const file of suites) {
    const owners = entries.filter((_, i) => groups[i].has(file))
    assert.equal(owners.length, 1, `${file} registered by ${owners.join(', ') || 'no npm test entry'}`)
  }
  // An entry hands its files to several processes. Together they must run
  // every suite it registers, and every test of a divided file, only once.
  // A common helper can be reachable from hundreds of suites. Read and
  // scan its source once per audit. Still check every owner and every title.
  const titles = new Map()
  function titlesOf(file) {
    if (!titles.has(file)) titles.set(file, readFile(file, 'utf8').then(source =>
      Array.from(source.matchAll(/^ *test\((['"`])(.+?)\1, /gm), ([, , title]) => title)))
    return titles.get(file)
  }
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
      // Lit chooses its document during import. A test in the same process
      // can have a partial global document installed while the app loads.
      if (modules.has('tests/driven-app.mjs')) {
        for (const job of parts) assert.deepEqual(job.files, [file], `${file} must load the app in its own process`)
      }
      const patterns = parts.map(({ pattern = '' }) => new RegExp(pattern))
      for (const title of (await Promise.all([...modules].map(titlesOf))).flat()) {
        const runs = patterns.filter(pattern => pattern.test(title))
        assert.equal(runs.length, 1, `${file} runs “${title}” ${runs.length} times`)
      }
    }
  }
  // Browser and review scripts load helpers on demand. Include the ES
  // modules in browser fixture strings which are bundled a second time.
  const helpers = reachable(entryPoints, true)
  for (const file of [...helpers]) {
    const source = await readFile(file, 'utf8')
    for (const [, fixture] of source.matchAll(/^\s*import [^\n]+ from ['"]\.\/(tests\/[^'"]+\.mjs)['"]/gm))
      helpers.add(fixture)
  }
  assert.deepEqual(files.filter(file => !helpers.has(file)), [], 'Unreachable test modules')
  t.diagnostic(`${suites.length} Node test files, ${files.length} modules including browser checks and ${studies.length} standalone studies. Native WebGPU ${process.env.CASCADE_DAWN ? 'enabled' : 'off (set CASCADE_DAWN)'}. Browser audio ${process.env.CASCADE_AUDIO_BROWSER ? 'enabled' : 'off (run npm run test:browser -- --audio)'}.`)
})

test('startup waits for four main frames even when the loading canvas draws first', async () => {
  class GPUQueue {
    submit() {}
    async onSubmittedWorkDone() {}
  }
  class GPUCanvasContext {
    constructor(canvas) { this.canvas = canvas }
    getCurrentTexture() { return this.canvas }
  }
  const queue = new GPUQueue()
  const lab = { device: { queue }, canvas: { width: 1920, height: 714 }, sim: { time: 0 } }
  const scope = {
    GPUQueue, GPUCanvasContext, performance: { now: () => 120 },
    document: { querySelector: selector => selector === 'cascade-lab' ? { lab } : null },
    boot: { frames: [], reveal: 100 },
  }
  const submissions = []
  observeStartupFrames({ scope, onMain: at => submissions.push(at) })
  const main = new GPUCanvasContext(lab.canvas)
  const preview = new GPUCanvasContext({ dataset: { loadingView: 'opening' } })
  const other = new GPUCanvasContext({})
  for (let i = 0; i < 4; i++) {
    preview.getCurrentTexture()
    queue.submit([])
  }
  other.getCurrentTexture()
  queue.submit([])
  await Promise.resolve()
  assert.equal(scope.boot.previews.length, 4)
  assert.ok(scope.boot.previews.every(f => f.done && f.view === 'opening' && !('clock' in f)))
  assert.equal(scope.boot.frames.length, 0)
  assert.equal(startupOutcome(scope), false)
  for (let i = 0; i < 5; i++) {
    lab.sim.time = i / 60
    if (i === 1) Object.assign(lab.canvas, { width: 960, height: 357 })
    assert.equal(main.getCurrentTexture(), lab.canvas)
    new GPUQueue().submit([])
    assert.equal(scope.boot.frames.length, Math.min(i, 4))
    queue.submit([])
    assert.equal(scope.boot.frames.length, Math.min(i + 1, 4))
  }
  assert.equal(startupOutcome(scope), false)
  await Promise.resolve()
  assert.deepEqual(submissions, [120, 120, 120, 120, 120])
  assert.deepEqual(scope.boot.frames.map(f => [f.width, f.height]), [[1920, 714], [960, 357], [960, 357], [960, 357]])
  assert.deepEqual(scope.boot.frames.map(f => f.clock), [0, 1 / 60, 2 / 60, 3 / 60])
  assert.deepEqual(startupOutcome(scope), { error: null })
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

test('startup retry only reports failures from the new navigation', async () => {
  const { EventEmitter } = await import('node:events')
  const page = new EventEmitter()
  const url = 'http://127.0.0.1:1234/'
  const issues = startupRequests(page, url)
  const dropped = { url: () => url + 'assets/start.webp', failure: () => ({ errorText: 'net::ERR_EMPTY_RESPONSE' }) }
  const delayed = { ...dropped }
  page.emit('request', dropped)
  page.emit('requestfailed', dropped)
  page.emit('request', delayed)
  issues.reset()
  page.emit('requestfailed', delayed)
  const icon = { ...dropped, url: () => url + 'icon.svg', resourceType: () => 'other' }
  page.emit('request', icon)
  page.emit('request', { url: () => url, resourceType: () => 'document' })
  page.emit('requestfailed', icon)
  const retry = { ...dropped, resourceType: () => 'fetch' }
  page.emit('request', retry)
  page.emit('response', { status: () => 503, request: () => retry })
  assert.throws(() => issues.check('retry', 'Failed to fetch'), {
    message: 'retry startup failed — Failed to fetch\n/assets/start.webp HTTP 503',
  })
})

test('browser selectors keep intentional combinations and reject shadowed or mistyped suites', () => {
  for (const options of [
    '--background --window-performance --source-windows', '--background --two-cores --window-performance --tool-windows',
    '', '--analytics', '--px24', '--tools', '--background --tools', '--background --loupe', '--smoke-only --first-visit', '--smoke-only --toaster', '--tour-performance --prewarm', '--background --window-performance', '--interface --write-paths', '--smoke-only --source-windows', '--smoke-only --color', '--smoke-only --history', '--smoke-only --photo --sessions',
    '--background --audio --environmental', '--audio-soak', '--audio-soak --steady=Hydrogen', '--audio-soak --reported-cpus=8 --seconds=25', '--audio-soak --reported-cpus=2', '--background --audio-soak --seconds=15', '--background --two-cores --switch --opening',
    '--startup --network --card', '--artwork', '--balance --sound-patches --voices', '--balance --sound-tours --tour=A --tour=B',
    '--quality --gallery --scenes=0,97', '--balance --library --listen --scenes=351',
    '--balance --sound-tours --full --sensors --tour=Afterglow', '--smoke-only --pictures --preview-study', '--interface --tension',
    '--interface --sidechain', '--toolbar --sidechain', '--toolbar --window-titles',
  ]) checkTestSelection(['--serve', '--test', ...options.split(' ').filter(Boolean)])

  for (const options of [
    '--window-performance --source-windows --actions', '--window-performance --source-windows --tool-windows', '--toolbar --tool-windows', '--window-performance --windows', '--analytics --toolbar', '--analytics --worker', '--tools --toolbar', '--interface --source-windows',
    '--px24 --pathfinder', '--px24 --interface', '--px24 --analytics',
    '--sidechain', '--window-titles', '--interface --window-titles', '--toolbar --tension',
    '--interface --tension --sidechain', '--interface --write-paths --sidechain', '--interface --ui-performance --sidechain',
    '--toolbar --window-titles --sidechain', '--tools --sidechain', '--smoke-only --sidechain',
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

test('the CPU suite budget respects the assigned cores and its own override', () => {
  for (const bad of ['0', '17', '', '1.5', '-1', 'all', '04', ' 16', '16x']) assert.throws(() => cpuLanes(bad), /CASCADE_TEST_WORKERS/)
  for (let requested = 1; requested <= 16; requested++) {
    for (const available of [1, 3, 8, 12, 16, 32]) {
      assert.equal(cpuLanes(String(requested), available), Math.min(requested, available))
    }
  }
  assert.equal(cpuLanes(undefined, 32), Number(process.env.CASCADE_TEST_WORKERS ?? 16))
  assert.equal(redwoodLanes, cpuLanes())
})

// Keep the CLI fixtures separate from the parent test process.
function fixtureEnv(cwd) {
  const env = { ...process.env, XDG_CONFIG_HOME: resolve(cwd, 'config'), CASCADE_TEST_WORKERS: '1' }
  for (const key of ['NODE_TEST_CONTEXT', 'CASCADE_COMMAND_FIXTURE', 'CASCADE_TEST_BATCH_SIZE', 'CASCADE_TEST_SHARD',
    'CASCADE_BROWSER_CPUS', 'CASCADE_BROWSER_WORKERS', 'CASCADE_AUDIO_BROWSER', 'CASCADE_DAWN',
    'WATERFALL_REQUIRE_QUEUE', 'WATERFALL_CHECK_RUNNING'])
    delete env[key]
  return env
}

async function temporaryRunner(t) {
  await mkdir('.cache', { recursive: true })
  const cwd = await mkdtemp('.cache/runner-')
  t.after(() => rm(cwd, { recursive: true, force: true }))
  await mkdir(cwd + '/tests')
  return cwd
}

const runner = fileURLToPath(new URL('./parallel.mjs', import.meta.url))

test('child tool pools share the CPU allocation across simultaneous Node workers', () => {
  for (const [cpus, workers, share] of [[16, 16, 1], [16, 2, 8], [16, 1, 16], [5, 2, 2], [1, 1, 1]]) {
    const env = { GOMAXPROCS: '16', LP_NUM_THREADS: '1' }
    workerThreads(cpus, workers, env)
    assert.deepEqual(env, { GOMAXPROCS: String(share), RAYON_NUM_THREADS: String(share), LP_NUM_THREADS: '1' })
  }
})

test('parallel Chrome sessions share child thread budgets and finish even if one cannot launch', async t => {
  const env = { ...fixtureEnv(await temporaryRunner(t)), CASCADE_TEST_WORKERS: '16', GOMAXPROCS: '16',
    RAYON_NUM_THREADS: '16', LP_NUM_THREADS: '1' }
  // The child owns the Playwright stub and the available CPU set.
  const probe = `
    import assert from 'node:assert/strict'
    import { cpuBudget } from './tests/background.mjs'
    import { runParts } from './tests/side-by-side.mjs'
    const reports = []
    const log = console.log
    console.log = (label, json) => label === 'Browser timings' ? reports.push(JSON.parse(json)) : log(label, json)
    process.env.CASCADE_BROWSER_TIMINGS = '1'
    const entries = n => Object.fromEntries(Array.from({ length: n }, (_, i) => ['view' + i, async () => new Promise(setImmediate)]))
    for (const [requested, count, failed] of [[4, 9, false], [16, 17, false], [2, 1, false], [2, 5, true]]) {
      if (requested !== 4) process.env.CASCADE_BROWSER_WORKERS = String(requested)
      const lanes = Math.min(cpuBudget, requested, count)
      const shares = []
      let active = 0, peak = 0
      const launch = async ({env}) => {
        shares.push([env.GOMAXPROCS, env.RAYON_NUM_THREADS, env.LP_NUM_THREADS])
        if (failed && shares.length === 2) throw new Error('simulated launch failure')
        peak = Math.max(peak, ++active)
        return { close: async () => { active-- } }
      }
      const result = runParts({ alone: entries(1), sideBySide: entries(count) }, launch)
      if (failed) await assert.rejects(result, /Failed: view0/)
      else await result
      const report = reports.shift()
      assert.equal(report.workers, lanes)
      assert.equal(report.requested, requested)
      assert.equal(report.timings.length, count + 1)
      const [solo, ...parallel] = report.timings
      assert.ok(solo.isolated && solo.passed)
      assert.ok(parallel.every(t => !t.isolated && t.startMs >= solo.endMs && t.endMs >= t.startMs))
      assert.deepEqual(parallel.filter(t => !t.passed).map(t => t.name), failed ? ['view0'] : [])
      assert.equal(peak, lanes)
      assert.equal(active, 0)
      assert.equal(shares.length, count + 1)
      for (const [i, actual] of shares.entries()) {
        const share = String(i === 0 ? cpuBudget : Math.floor(cpuBudget / lanes))
        assert.deepEqual(actual, [share, share, '1'])
      }
      assert.equal(process.env.GOMAXPROCS, '16')
    }
    process.env.CASCADE_BROWSER_WORKERS = '17'
    await assert.rejects(runParts({ sideBySide: entries(1) }, () => assert.fail('unexpected launch')), /CASCADE_BROWSER_WORKERS/)
    process.env.CASCADE_BROWSER_WORKERS = '16'
    process.env.CASCADE_TEST_WORKERS = '1'
    const { browserLanes } = await import('./tests/cores.mjs')
    assert.equal(browserLanes(), 1)
  `
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', probe], { env, encoding: 'utf8', timeout: 20000 })
  assert.equal(result.status, 0, result.stderr + result.stdout)
})

test('one browser may use up to sixteen assigned CPUs independently of the Node pool', () => {
  for (const bad of ['', '0', '17', '-1', 'all', '2.5', '04', ' 8', '16x']) {
    assert.throws(() => testCpus(bad), /CASCADE_BROWSER_CPUS/)
  }
  for (let requested = 1; requested <= 16; requested++) {
    for (const available of [1, 3, 8, 12, 16, 32]) {
      assert.equal(testCpus(String(requested), available), Math.min(requested, available))
    }
  }
  assert.equal(testCpus(undefined, 32), cpuLanes(undefined, 32))
  assert.equal(testCpus(undefined, 1), 1)
  assert.equal(cpuLanes('8', 32), 8)
})

const measureBudget = `
  const { availableParallelism } = require('node:os')
  const { execFileSync } = require('node:child_process')
  const inner = execFileSync(process.execPath, ['-p', "require('node:os').availableParallelism()"])
  console.log(JSON.stringify([availableParallelism(), Number(inner), process.env.CASCADE_TEST_WORKERS, process.env.GOMAXPROCS]))
`

test('unconfigured tests and their child processes use up to sixteen assigned CPUs', async t => {
  const env = fixtureEnv(await temporaryRunner(t))
  delete env.CASCADE_TEST_WORKERS
  delete env.GOMAXPROCS
  const before = availableParallelism()
  for (const [args, override, maximum] of [
    [[], {}, 16],
    [['--test'], {}, 16],
    [['--test'], { CASCADE_TEST_WORKERS: '3' }, 3],
    [['--test'], { CASCADE_BROWSER_CPUS: '5' }, 5],
    [['--test'], { GOMAXPROCS: '1' }, 16],
  ]) {
    const result = spawnSync(process.execPath, ['--import', './tests/background.mjs', '-e', measureBudget, '--', 'build.mjs', ...args],
      { encoding: 'utf8', env: { ...env, ...override } })
    assert.equal(result.status, 0, result.stderr)
    const [own, inherited, , bundler] = JSON.parse(result.stdout.trim().split('\n').at(-1))
    const budget = Math.min(maximum, before)
    if (process.platform === 'linux' && !result.stderr.includes('Could not limit CPU affinity')) assert.equal(own, budget)
    assert.equal(own, inherited)
    assert.equal(bundler, override.GOMAXPROCS ?? String(budget))
    assert.equal(availableParallelism(), before)
  }
})

test('the browser CPU override respects background limits and leaves standalone checks alone', async t => {
  const env = { ...fixtureEnv(await temporaryRunner(t)), CASCADE_BROWSER_CPUS: '16' }
  const launch = (args, settings = env) => spawnSync(process.execPath,
    ['--import', './tests/background.mjs', '-e', measureBudget, '--', 'build.mjs', ...args],
    { encoding: 'utf8', env: settings })
  const before = availableParallelism()
  for (const [args, maximum] of [
    [[], 1],
    [['--test'], 16],
    [['--test', '--background'], Math.min(16, Math.ceil(before / 2))],
    [['--test', '--background', '--two-cores'], 2],
  ]) {
    const result = launch(args)
    assert.equal(result.status, 0, result.stderr)
    const [own, inherited, workers] = JSON.parse(result.stdout.trim().split('\n').at(-1))
    if (process.platform === 'linux' && !result.stderr.includes('Could not limit CPU affinity')) {
      assert.equal(own, Math.min(maximum, before))
    }
    assert.equal(own, inherited)
    assert.equal(workers, '1')
    assert.equal(availableParallelism(), before)
  }
  for (const [name, value] of [['CASCADE_BROWSER_CPUS', '17'], ['CASCADE_TEST_WORKERS', '17']]) {
    const result = launch(['--test'], { ...env, [name]: value })
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, new RegExp(name))
  }
})

test('the browser budget applies to child processes without changing the parent', async t => {
  const { GOMAXPROCS, ...env } = fixtureEnv(await temporaryRunner(t))
  const before = cpuLanes('16')
  // Import each standalone check in its own process. Importing the module
  // must constrain the browser it will launch without opening one here.
  for (const name of ['background', 'side-by-side', 'achievements-device', 'explorer', 'setting-jumps']) {
    const entry = './tests/' + name + '.mjs'
    const result = spawnSync(process.execPath, ['--import', entry, '-e', measureBudget], {
      encoding: 'utf8', env,
    })
    assert.equal(result.status, 0, result.stderr)
    const [own, inherited, , bundler] = JSON.parse(result.stdout)
    if (process.platform === 'linux' && !result.stderr.includes('Could not limit CPU affinity')) assert.equal(own, 1)
    assert.equal(own, inherited)
    assert.equal(bundler, '1')
  }
  assert.equal(cpuLanes('16'), before)
  assert.equal(process.env.GOMAXPROCS, GOMAXPROCS)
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
  for (const count of [1, 2, 4, 8, 16]) {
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

test('old workstation settings cannot prevent a direct test run', async t => {
  const cwd = await temporaryRunner(t)
  const file = 'tests/direct.test.mjs'
  await writeFile(resolve(cwd, file), "import { test } from 'node:test'; test('direct run', () => {})")
  const env = fixtureEnv(cwd)
  await mkdir(resolve(env.XDG_CONFIG_HOME, 'waterfallsim'), { recursive: true })
  await writeFile(resolve(env.XDG_CONFIG_HOME, 'waterfallsim/require-test-queue'), '')
  for (const vars of [env, { ...env, WATERFALL_REQUIRE_QUEUE: '1' }]) {
    const run = spawnSync(process.execPath, [runner, '--cpu', file], {
      cwd, env: vars, encoding: 'utf8', timeout: 20000,
    })
    assert.equal(run.status, 0, run.stderr + run.stdout)
    assert.equal(run.stdout.match(/^ok 1 - direct run$/gm)?.length, 1)
  }
})

test('a single CPU pool retains all file groups, name filters and isolated timing tests', async () => {
  const entries = ['tests/studio-suites.mjs', 'tests/world-suites.mjs', 'tests/simulation.test.mjs']
  for (const count of [1, 2, 4, 8, 16]) {
    const old = await Promise.all(entries.map(entry => testPlan(entry, count)))
    const plan = await cpuPlan(entries, count)
    assert.deepEqual(plan.groups, old)
    assert.deepEqual(new Set(plan.groups.flatMap(group => [...group.together, ...group.alone])), new Set([...plan.together, ...plan.alone]))
    const signature = jobs => jobs.map(job => JSON.stringify(job)).sort()
    assert.deepEqual(signature(plan.together), signature(old.flatMap(part => part.together)))
    assert.deepEqual(plan.alone, old.flatMap(part => part.alone))
    assert.equal(plan.together[0].files[0], 'tests/redwood-view.test.mjs')
    assert.deepEqual(plan.alone.map(job => job.files), [
      ['tests/gist-sharing.test.mjs'], ['tests/sdk-music-preset-tags.test.mjs'], ['tests/sdk-music-history.test.mjs'],
    ])
    const sound = plan.together.find(job => job.files.includes('tests/sound-output.test.mjs'))
    assert.deepEqual(sound.files, ['tests/sound-output.test.mjs'])
    for (const file of [
      'tests/sharing.test.mjs', 'tests/release-audit.test.mjs',
      'tests/sdk-music-edit-worker.test.mjs',
      'tests/sdk-music-held-sound.test.mjs', 'tests/sdk-music-export.test.mjs', 'tests/sdk-music-render-completion.test.mjs', 'tests/sdk-music-rendering.test.mjs',
    ]) {
      assert.deepEqual(plan.together.filter(job => job.files.includes(file)), [{ files: [file] }])
    }
  }
  await assert.rejects(cpuPlan([], 2), /each CPU test entry/)
  await assert.rejects(cpuPlan([...entries, entries[0]], 2), /each CPU test entry/)
  await assert.rejects(cpuPlan(['--gpu'], 2), /each CPU test entry/)
  await assert.rejects(cpuPlan(['tests/cores.mjs'], 2), /nonempty list/)
  await assert.rejects(cpuPlan([...entries, 'tests/runner.test.mjs'], 2), /More than one CPU group/)
  await assert.rejects(cpuPlan([...entries, 'tests/gist-sharing.test.mjs'], 2), /More than one CPU group/)
})

test('workers evaluate the same command source independently and clean up on failure', async () => {
  const script = `
    import assert from 'node:assert/strict'
    import { loadCommands, workerBundle } from './tests/gpu-command-bundle.mjs'
    import { pathToFileURL } from 'node:url'
    const path = await workerBundle('shared.mjs', async () => {
      assert.equal(process.env.BUILT, 'no', 'compiled again in the second worker')
      return 'export const isolated = { n: 0 }'
    })
    assert.equal((await import(pathToFileURL(path))).isolated.n++, 0)
    const { state, url } = await loadCommands()
    assert.equal(state.calls++, 0)
    assert.equal((await loadCommands()).state, state)
    console.log(url)
  `
  const source = 'export const state = { calls: 0 }, url = import.meta.url'
  const folders = new Set()
  for (const fail of [false, true]) {
    const task = withCommandSource(source, env => {
      const folder = resolve('.cache', env.CASCADE_COMMAND_FIXTURE)
      folders.add(folder)
      for (let i = 0; i < 2; i++) {
        const child = spawnSync(process.execPath, ['--input-type=module', '--eval', script], {
          env: { ...env, BUILT: i ? 'yes' : 'no' }, encoding: 'utf8', timeout: 20000,
        })
        assert.equal(child.status, 0, child.stderr)
        assert.equal(fileURLToPath(child.stdout.trim()), resolve(folder, 'gpu.mjs'))
      }
      if (fail) throw Error('fixture interrupted')
    })
    if (fail) await assert.rejects(task, /fixture interrupted/)
    else await task
    for (const folder of folders) assert.equal(existsSync(folder), false)
  }
  assert.equal(folders.size, 2)
})

test('the default bounds retained modules even on one CPU and honors larger explicit batches', async () => {
  const env = fixtureEnv(process.cwd())
  const script = `
    import { testPlan } from './tests/test-plan.mjs'
    const plan = await testPlan('tests/studio-suites.mjs', 1)
    console.log(Math.max(...plan.together.map(job => job.files.length)))
  `
  for (const [size, expected] of [[undefined, 12], ['3', 3], ['15', 15]]) {
    if (size) env.CASCADE_TEST_BATCH_SIZE = size
    const run = spawnSync(process.execPath, ['--input-type=module', '--eval', script], {
      env, encoding: 'utf8', timeout: 20000,
    })
    assert.equal(run.status, 0, run.stderr)
    assert.equal(Number(run.stdout), expected)
  }
})

test('smaller worker batches preserve every file, name filter and isolated timing test', async () => {
  const entries = ['tests/studio-suites.mjs', 'tests/world-suites.mjs', 'tests/simulation.test.mjs']
  const coverage = jobs => jobs.flatMap(job => job.files.map(file => [file, job.pattern]))
  for (const entry of entries) for (const workers of [1, 2, 4, 8, 16]) {
    const full = await testPlan(entry, workers, Number.MAX_SAFE_INTEGER)
    for (const size of [1, 4, defaultBatchSize]) {
      const limited = await testPlan(entry, workers, size)
      assert.ok(limited.together.every(job => job.files.length > 0 && job.files.length <= size))
      assert.deepEqual(coverage(limited.together), coverage(full.together))
      assert.deepEqual(limited.alone, full.alone)
    }
  }
  for (const size of [0, -1, 2.5, NaN, Infinity])
    await assert.rejects(testPlan(entries[0], 2, size), /CASCADE_TEST_BATCH_SIZE/)
})

test('UI sharding is explicit, standalone and incompatible with a partial suite or path changes', () => {
  const file = new URL('./interface.mjs', import.meta.url)
  const read = (...args) => uiShard(file, ['node', fileURLToPath(file), ...args])
  assert.equal(read(), undefined)
  assert.equal(read('--write-paths'), undefined)
  assert.deepEqual(read('--ui-shard=plan/3'), { suite: 'interface', part: 0, count: 3 })
  assert.deepEqual(read('--ui-shard=2/3'), { suite: 'interface', part: 2, count: 3 })
  for (const suffix of ['', '=1/0', '=0/3', '=4/3', '=01/2', '=1/17', '=1/', '=plan/3x', '=all/2', 's=1/3'])
    assert.throws(() => read(`--ui-shard${suffix}`), /shard/)
  for (const other of ['--write-paths', '--volume', '--tools', '--release-preflight', '--ui-shard=2/3']) {
    assert.throws(() => read('--ui-shard=1/3', other), /shard/)
    assert.throws(() => read(other, '--ui-shard=1/3'), /shard/)
  }
  assert.throws(() => uiShard(file, ['node', 'build.mjs', '--ui-shard=1/3']), /shard/)
})

test('UI shards preserve the real checks, isolated order, GPU checks and new groups exactly once', () => {
  const make = names => Object.fromEntries(names.map(name => [name, () => name]))
  const alone = make(['sound', 'performanceStudies'])
  const sideBySide = make(['moon', 'settings', 'river', 'unseen', 'windows from x to y', 'constructor', '__proto__'])
  const vulkan = [sideBySide.river]
  const parts = { alone, sideBySide, vulkan }
  const every = Object.entries(sideBySide)
  for (let count = 1; count <= every.length; ++count) {
    const shard = { suite: 'interface', count }
    const plans = uiPlans(shard, parts)
    assert.deepEqual(uiPlans(shard, parts), plans)
    assert.equal(plans.length, count)
    assert.deepEqual(plans.flatMap(p => Object.entries(p.alone)), Object.entries(alone))
    assert.deepEqual(plans[0].alone, alone)
    assert.deepEqual(plans.flatMap(p => Object.entries(p.sideBySide)).sort(), [...every].sort())
    for (const plan of plans) assert.equal(plan.vulkan, vulkan)
  }
  assert.deepEqual(Object.entries(sideBySide), every)
  assert.throws(() => uiPlans({ count: 8 }, parts), /independent/)
  assert.throws(() => uiPlans({ count: 1 }, { ...parts, alone: sideBySide }), /distinct/)
})

test('a UI plan starts no browser, a failed shard stays failed, and the default runs the entire suite', async () => {
  const capture = []
  const log = (...msg) => capture.push(msg)
  const shard = { suite: 'toolbar', count: 2, part: 0 }
  const parts = { alone: { sound: 1 }, sideBySide: { appMenu: 2, desktop: 3, other: 4 } }
  const original = process.env.CASCADE_BROWSER_WORKERS
  const never = () => assert.fail('Unexpected launch')
  await runUI(undefined, args => assert.equal(args, parts), parts, log)
  assert.deepEqual(capture, [])
  await runUI(shard, never, parts, log)
  const [[label, data]] = capture
  assert.equal(label, 'UI shard plan')
  const { names } = JSON.parse(data)
  assert.deepEqual(names.flat().sort(), ['appMenu', 'desktop', 'other', 'sound'])
  const part = { ...shard, part: 2 }
  await assert.rejects(runUI(part, async () => { throw Error('lost worker') }, parts, log), /lost worker/)
  assert.equal(capture.length, 2)
  assert.equal(capture[1][0], 'Running UI shard')
  assert.equal(process.env.CASCADE_BROWSER_WORKERS, original)
  await runUI(part, plan => {
    assert.deepEqual(Object.keys(plan.sideBySide), names[1])
    assert.deepEqual(plan.alone, {})
    assert.equal(process.env.CASCADE_BROWSER_WORKERS, original ?? '1')
  }, parts, log)
  assert.equal(capture.at(-1)[0], 'Passed UI shard')
  assert.deepEqual(JSON.parse(capture.at(-1)[1]), { ...part, names: names[1] })
  assert.equal(process.env.CASCADE_BROWSER_WORKERS, original)
})

test('CPU shards cover the full schedule once including filtered jobs and isolated tests', async () => {
  const entries = ['tests/world-suites.mjs', 'tests/studio-suites.mjs']
  const signature = jobs => jobs.map(job => JSON.stringify(job)).sort()
  // Core runs this check independently. A missing Studio shard must never
  // make the SDK inventory silently pass by omitting the check itself.
  const workflow = await readFile('.github/workflows/sdk.yml', 'utf8')
  const rows = [...workflow.matchAll(/^ +- \{ suite: ([\w-]+), shard: '([\d/]+)' \} *$/gm)]
  // Use the exact batch limits and runner counts in the SDK workflow.
  for (const [entry, count, batch] of [[entries[0], 4, 1], [entries[1], 8, 4]]) {
    const declared = rows.filter(([, suite]) => entry === 'tests/' + suite + '.mjs').map(([, , part]) => part)
    assert.deepEqual(declared.sort(), Array.from({ length: count }, (_, i) => (i + 1) + '/' + count).sort(), entry)
    const full = await cpuPlan([entry], 2, undefined, batch)
    for (const workers of [[2], [1, 2, 4, 8]]) {
      const plans = Array.from({ length: count }, (_, i) => cpuPlan([entry], workers[i % workers.length], (i + 1) + '/' + count, batch))
      const shards = await Promise.all(plans)
      assert.deepEqual(signature(shards.flatMap(plan => plan.together)), signature(full.together))
      assert.deepEqual(signature(shards.flatMap(plan => plan.alone)), signature(full.alone))
      assert.ok(shards.every(part => part.together.length > 0))
    }
  }
  for (const bad of ['0/4', '1/0', '5/4', '1/999', '1.5/4', '1'])
    await assert.rejects(cpuPlan([entries[0]], 2, bad), /shard/)
  await assert.rejects(cpuPlan(entries, 2, '1/4'), /shard/)
})

test('Studio runs every Core SDK source test, including the isolated timing checks', async () => {
  const { scripts } = JSON.parse(await readFile('package.json', 'utf8'))
  assert.equal(scripts['test:sdk'], 'node tests/parallel.mjs --sdk && node tests/sdk-consumer.mjs')
  const sdk = await sdkPlan()
  const jobs = [...sdk.together, ...sdk.alone]
  assert.ok(jobs.every(job => job.files.length === 1 && !job.pattern))
  const files = jobs.flatMap(job => job.files)
  assert.deepEqual(files.toSorted(), [scripts['test:sdk:1'], scripts['test:sdk:2']].flatMap(s => s.split(' ').slice(3)).sort())
  assert.deepEqual(sdk.alone.map(job => job.files[0]).sort(), ['tests/sdk-music-history.test.mjs', 'tests/sdk-music-preset-tags.test.mjs'])
  const plan = await cpuPlan(['tests/studio-suites.mjs'], 2, undefined, 4)
  const covered = new Set([...plan.together, ...plan.alone].flatMap(job => job.files))
  assert.deepEqual(files.filter(file => !covered.has(file)), [], 'Register SDK source tests in Studio')
})

test('SDK workers honor smaller CPU sets and require spare memory to expand beyond four', () => {
  const GiB = 2 ** 30
  assert.equal(sdkLanes('1', 32, 80 * GiB), 1)
  assert.equal(sdkLanes('16', 2, 80 * GiB), 2)
  assert.equal(sdkLanes('16', 32, 0), 4)
  assert.equal(sdkLanes('8', 32, 34 * GiB - 1), 7)
  assert.equal(sdkLanes('8', 32, 34 * GiB), 8)
  assert.equal(sdkLanes('16', 32, 80 * GiB), 16)
  assert.throws(() => sdkLanes('17'), /CASCADE_TEST_WORKERS/)
})

test('SDK window partitions preserve every other source file and the isolated timing checks', async () => {
  const file = 'tests/sdk-music-device-windows.test.mjs'
  const single = await sdkPlan(1)
  const studio = await testPlan(file, 2)
  const other = job => !job.files.includes(file)
  const titles = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', 'Four', 'From', 'a desk', 'the mixer', '1 track', '…']
  for (const lanes of [2, 4, 8, 10, 11, 16]) {
    const plan = await sdkPlan(lanes)
    assert.deepEqual(plan.alone, single.alone)
    assert.deepEqual(plan.together.filter(other), single.together.filter(other))
    const windows = plan.together.filter(job => !other(job))
    if (lanes <= 10) assert.deepEqual(windows, studio.together)
    assert.ok(windows.every(job => job.files.length === 1 && job.pattern))
    const patterns = windows.map(job => new RegExp(job.pattern))
    assert.equal(patterns.length, lanes > 10 ? 4 : 2)
    assert.ok(patterns.every(pattern => !pattern.test('<root>')))
    for (const title of titles) {
      const matches = patterns.filter(pattern => pattern.test(title) || pattern.test(' ' + title))
      assert.equal(matches.length, 1, title)
    }
    const held = plan.together.findIndex(job => job.files[0] === 'tests/sdk-music-held-sound.test.mjs')
    assert.ok(held >= 0 && held <= windows.length + 2)
  }
})

test('CPU scheduling distinguishes heavy surveys from short filtered jobs', async () => {
  const names = ['lake-cliff', 'scene-effects', 'palm-view', 'redwoods', 'release-audit',
    'sdk-music-device-windows', 'moving-path', 'sdk-music-held-sound']
  const { together } = await cpuPlan(names.map(name => 'tests/' + name + '.test.mjs'), 2)
  const index = (name, match = () => true) => {
    const i = together.findIndex(job => job.files[0] === 'tests/' + name + '.test.mjs' && match(job))
    assert.ok(i >= 0, name)
    return i
  }
  assert.ok(index('scene-effects') < index('lake-cliff'))
  assert.ok(index('palm-view') < index('redwoods'))
  assert.ok(index('redwoods') < index('palm-view', job => job.pattern.startsWith('^(?!')))
  assert.ok(index('sdk-music-device-windows') < index('release-audit'))
  assert.ok(index('sdk-music-held-sound') < index('moving-path'))
})

test('a two-worker shard budgets a gallery, other jobs and serial measurements separately', () => {
  const job = name => ({ files: ['tests/' + name + '.test.mjs'] })
  const work = ['redwood-view', 'looks', 'parameters', 'deer', 'example', 'short'].map(job)
  const serial = [job('gist-sharing'), job('sdk-music-history')]
  const plans = partitionJobs(work, serial, 3)
  assert.deepEqual(plans[0].together, [work[0]])
  assert.deepEqual(plans[1].together, [work[1], work[3]])
  assert.deepEqual(plans[2].together, [work[2], work[4], work[5]])
  assert.deepEqual(plans.map(part => part.alone), [[serial[0]], [serial[1]], []])
  assert.deepEqual(partitionJobs(work, serial, 1), [{ together: work, alone: serial }])
})

test('cost balancing spreads long files without changing group membership or import order', () => {
  const files = ['good-places', 'a', 'b', 'c', 'release-audit', 'd', 'e', 'f', 'looks', 'g', 'h', 'i', 'deer', 'j', 'k', 'l']
    .map(name => 'tests/' + name + '.test.mjs')
  const heavy = files.filter((_, i) => i % 4 === 0)
  const ordered = [...files]
  const hands = distribute(files, 2)
  assert.equal(hands.length, 4)
  assert.deepEqual(hands.flatMap(hand => hand.files).sort(), [...ordered].sort())
  for (const hand of hands) {
    assert.equal(hand.files.filter(file => heavy.includes(file)).length, 1)
    assert.deepEqual(hand.files, ordered.filter(file => hand.files.includes(file)))
  }
  assert.deepEqual(files, ordered)
  assert.deepEqual(distribute([], 2), [])
  assert.deepEqual(distribute(files.slice(0, 2), 8), files.slice(0, 2).map(file => ({ files: [file] })))
})

test('the slowest World modules do not land together at release capacity', async () => {
  const slow = ['looks', 'deer', 'lake-cliff', 'scene-effects'].map(name => 'tests/' + name + '.test.mjs')
  const plan = await cpuPlan(['tests/world-suites.mjs'], 4)
  const jobs = slow.map(file => plan.together.find(job => job.files.includes(file)))
  assert.ok(jobs.every(Boolean))
  assert.ok(new Set(jobs).size >= 3)
  assert.notEqual(jobs[0], jobs[1])
})

test('a worker reports failures early without dropping bytes or counting filtered tests', async () => {
  const preview = []
  const large = Buffer.from('    details: ' + 'x'.repeat(2 ** 20) + '\n')
  const batch = Buffer.from('ok 1 - choice # SKIP test name does not match pattern\n' +
    Array.from({ length: 49 }, (_, i) => `ok ${i + 2} - case\n`).join('') + 'ok 51 - flower ✓\n')
  const bytes = Buffer.from('not ok 52 - stopped ✓\n')
  async function* output() {
    yield large
    yield batch.subarray(0, batch.length - 2)
    yield batch.subarray(-2)
    yield bytes.subarray(0, 5)
    yield bytes.subarray(5)
    assert.deepEqual(preview, [[50, 'ok 51 - flower ✓'], [51, 'not ok 52 - stopped ✓']])
    yield Buffer.from('not ok 53 - no newline')
  }
  const full = await readTap(followTap(output(), (...args) => preview.push(args)))
  assert.equal(full, large.toString() + batch + bytes + 'not ok 53 - no newline')
  assert.deepEqual(preview.at(-1), [52, 'not ok 53 - no newline'])
})

test('a failed CPU group still reports the other groups and leaves timing checks until last', async t => {
  const cwd = await temporaryRunner(t)
  const files = ['first', 'second', 'gist-sharing'].map(name => 'tests/' + name + '.test.mjs')
  const imports = "import { test } from 'node:test'\nimport { writeFileSync, readFileSync } from 'node:fs'\n"
  await writeFile(cwd + '/' + files[0], imports +
    "test('first assertion', () => { writeFileSync('first', 'ran'); throw Error('expected failure') })")
  await writeFile(cwd + '/' + files[1], imports +
    "test('second assertion', () => writeFileSync('second', 'ran'))")
  await writeFile(cwd + '/' + files[2], imports +
    "test('isolated assertion', () => { for (const f of ['first', 'second']) readFileSync(f) })")
  const env = fixtureEnv(cwd)
  const run = spawnSync(process.execPath, [runner, '--cpu', ...files], {
    cwd, env, encoding: 'utf8', timeout: 30000,
  })
  assert.equal(run.status, 1, run.stderr)
  assert.match(run.stdout, /^# Worker \d+ .*not ok 1 - first assertion/m)
  assert.match(run.stdout, /^# Worker \d+ .*location: .*first\.test\.mjs:\d+/m)
  assert.match(run.stdout, /^# Worker \d+ .*failureType: .*testCodeFailure/m)
  const groups = run.stdout.split('TAP version 13').slice(1)
  assert.equal(groups.length, 3, run.stdout)
  assert.match(groups[0], /^not ok 1 - first assertion$/m)
  assert.match(groups[1], /^ok 1 - second assertion$/m)
  assert.match(groups[2], /^ok 1 - isolated assertion$/m)
  for (const [i, group] of groups.entries()) {
    assert.match(group, /^1\.\.1$/m)
    assert.match(group, /^# tests 1$/m)
    assert.match(group, i ? /^# pass 1$/m : /^# pass 0$/m)
    assert.match(group, i ? /^# fail 0$/m : /^# fail 1$/m)
    assert.match(group, /^# skipped 0$/m)
    assert.match(group, /^# duration_ms [\d.]+$/m)
  }
  assert.match(run.stdout, /^# CPU wall_ms [\d.]+$/m)
})

test('shared workers finish asynchronous module imports before tests can install a partial document', async t => {
  const cwd = await temporaryRunner(t)
  // One lane makes two batches. A synchronous registration and a late
  // import share each batch, just as in the World test that lost 26 cases.
  const files = ['writer1', 'writer2', 'reader1', 'reader2']
  await writeFile(cwd + '/tests/group.mjs', files.map(name => `import './${name}.test.mjs'`).join('\n'))
  for (const name of files) {
    const source = name.startsWith('writer')
      ? `test('${name}', t => {
          globalThis.document = {}
          t.after(() => { delete globalThis.document })
          assert.equal(globalThis.ready, true)
        })`
      : `await new Promise(resolve => setTimeout(resolve, 25))
        assert.equal(globalThis.document, undefined)
        globalThis.ready = true
        test('${name}', () => assert.equal(globalThis.document, undefined))`
    await writeFile(cwd + '/tests/' + name + '.test.mjs',
      "import { test } from 'node:test'\nimport assert from 'node:assert/strict'\n" + source)
  }
  const env = fixtureEnv(cwd)
  for (const serial of [false, true]) {
    const args = [runner, '--cpu', 'tests/group.mjs']
    if (serial) args.unshift('--test-reporter=tap')
    const run = spawnSync(process.execPath, args, { cwd, env, encoding: 'utf8', timeout: 30000 })
    assert.equal(run.status, 0, run.stderr + run.stdout)
    assert.match(run.stdout, /^# pass 4$/m)
    assert.match(run.stdout, /^# skipped 0$/m)
    for (const name of files) assert.match(run.stdout, new RegExp('^ok [0-9]+ - ' + name + '$', 'm'))
  }
})

test('a truncated worker cannot consume another worker’s real skips', async t => {
  await mkdir('.cache', { recursive: true })
  const folder = await mkdtemp('.cache/tap-totals-')
  t.after(() => rm(folder, { recursive: true, force: true }))
  const lines = [
    'TAP version 13', '# Subtest: sibling', 'ok 1 - sibling # SKIP test name does not match pattern',
    '  ---', '  duration_ms: 0.35', '  ...', 'ok 2 - room # SKIP hardware', 'ok 3 - ready',
  ].join('\n') + '\n'
  const footer = '1..3\n# tests 3\n# suites 0\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 2\n# todo 0\n# duration_ms 4\n'
  const totals = { tests: 2, suites: 0, pass: 1, fail: 0, cancelled: 0, skipped: 1, todo: 0 }
  for (const limit of [10, 10000]) {
    const read = input => readTap([Buffer.from(input)], folder, limit)
    const shown = []
    const good = workerReport(await read(lines + footer), '^ready', line => shown.push(line))
    assert.deepEqual(good, totals)
    assert.deepEqual(shown.filter(line => line.startsWith('ok ')), ['ok 2 - room # SKIP hardware', 'ok 3 - ready'])
    const partial = []
    assert.equal(workerReport(await read(lines), '^ready', line => partial.push(line)), undefined)
    assert.ok(partial.every(line => line.startsWith('# ')))
    assert.ok(partial.some(line => line.includes('ok 3 - ready')))
    assert.equal(workerReport(await read(lines + footer.replace('skipped 2', 'skipped 0')), '^ready', () => {}), undefined)
    assert.deepEqual(good, totals)
  }
})

test('a worker that exits mid-report produces one failure and no phantom pass', async t => {
  const cwd = await temporaryRunner(t)
  const file = 'tests/truncated.test.mjs'
  await writeFile(cwd + '/' + file, "import { writeSync } from 'node:fs'\nwriteSync(1, 'TAP version 13\\nok 1 - partial\\n')\nprocess.exit(7)")
  const run = spawnSync(process.execPath, [runner, '--cpu', file], {
    cwd, env: fixtureEnv(cwd), encoding: 'utf8', timeout: 30000,
  })
  assert.equal(run.status, 1, run.stderr)
  assert.match(run.stdout, /^# Incomplete report .*ok 1 - partial$/m)
  assert.deepEqual(run.stdout.match(/^(?:not )?ok .+$/gm), ['not ok 1 - tests/truncated.test.mjs stopped with exit code 7'])
  assert.match(run.stdout, /^1\.\.1$/m)
  assert.match(run.stdout, /^# tests 1$/m)
  assert.match(run.stdout, /^# pass 0$/m)
  assert.match(run.stdout, /^# fail 1$/m)
})

// Windows terminates the process directly instead of delivering a POSIX signal.
if (process.platform !== 'win32') test('an interrupted scheduler closes active workers before returning and stops dispatch', async t => {
  for (const serial of [false, true]) {
    const cwd = await temporaryRunner(t)
    const first = 'tests/interrupted.test.mjs', next = 'tests/next.test.mjs'
    await writeFile(cwd + '/' + first, "import { writeFileSync } from 'node:fs'\n" +
      "process.once('SIGTERM', () => setTimeout(() => { writeFileSync('closed', 'yes'); process.exit(0) }, 30))\n" +
      "process.stderr.write('ready\\n')\nsetTimeout(() => process.exit(9), 5000)")
    await writeFile(cwd + '/' + next, "import { writeFileSync } from 'node:fs'\nwriteFileSync('unexpected', 'started')")
    const args = [runner, '--cpu', first, next]
    if (serial) args.unshift('--test-reporter=tap')
    const child = spawn(process.execPath, args, { cwd, env: fixtureEnv(cwd), timeout: 15000 })
    const closed = once(child, 'close')
    // The worker inherits stderr. The scheduler's streams can remain
    // open even if the scheduler itself exited without waiting for it.
    let closedAtExit = false
    child.once('exit', () => { closedAtExit = existsSync(cwd + '/closed') })
    let out = '', err = '', sent = false
    child.stdout.on('data', chunk => { out += chunk })
    child.stderr.on('data', chunk => {
      err += chunk
      if (!sent && err.includes('ready\n')) sent = child.kill(serial ? 'SIGINT' : 'SIGTERM')
    })
    const [code, signal] = await closed
    assert.ok(sent, err + out)
    assert.equal(signal, null)
    assert.equal(code, serial ? 130 : 143, err + out)
    assert.ok(closedAtExit, 'the scheduler exited before its worker')
    assert.equal(await readFile(cwd + '/closed', 'utf8'), 'yes')
    assert.ok(!(await readdir(cwd)).includes('unexpected'))
    assert.doesNotMatch(out, /^# pass /m)
  }
})

test('nested failures appear with their locations before the parent finishes', async () => {
  const preview = []
  const lines = '    not ok 1 - child\n      ---\n      location: nested.mjs:4\n      ...\nnot ok 1 - parent\n'
  async function* output() {
    yield Buffer.from(lines.slice(0, -18))
    assert.deepEqual(preview, [[0, 'not ok 1 - child'], [0, 'location: nested.mjs:4']])
    yield Buffer.from(lines.slice(-18))
  }
  assert.equal(await readTap(followTap(output(), (...args) => preview.push(args))), lines)
  assert.deepEqual(preview.at(-1), [1, 'not ok 1 - parent'])
})

test('a Node 20 stack supplies a missing failure location only once', async () => {
  const preview = []
  const path = 'file:///work/some%20dir/first.test.mjs:4:32'
  const trace = '  stack: |-\n    process.nextTick (node:internal:1:2)\n    at check (' + path + ')\n    file:///work/more.mjs:1:2\n  ...\n'
  const body = Buffer.from('not ok 1 - old\n' + trace + 'not ok 2 - new\n  location: fn.mjs:1:2\n' + trace)
  assert.equal(await readTap(followTap([body], (n, line) => preview.push([n, line]))), body.toString())
  assert.deepEqual(preview, [[1, 'not ok 1 - old'], [1, 'location: ' + path], [2, 'not ok 2 - new'], [2, 'location: fn.mjs:1:2']])
})

test('Chrome, Dawn and the survey start directly with legacy workstation settings', async t => {
  await mkdir('.cache', { recursive: true })
  const dir = await mkdtemp('.cache/guard-')
  t.after(() => rm(dir, { recursive: true, force: true }))
  const binding = dir + '/binding.cjs'
  await writeFile(binding, 'module.exports = { create: options => ({ options }), globals: { marker: true } }')
  // A child process owns its environment and the Playwright stub. Never
  // touch a real GPU, launch a browser or mutate the parent test worker.
  const probe = [
    "import assert from 'node:assert/strict'",
    "import { chromium } from 'playwright-core'",
    "import { launchChrome } from './tests/launch-chrome.mjs'",
    "import { nativeGpu } from './tests/native-gpu.mjs'",
    "import { redwoodSurvey } from './tests/redwood-survey.mjs'",
    'const options = { channel: "stub" }',
    'let launches = 0',
    'chromium.launch = input => { launches++; return input }',
    'assert.equal(launches, 0)',
    'const empty = "data:text/javascript," + encodeURIComponent("export const presets = [], treeLooks = {}")',
    'assert.deepEqual(await redwoodSurvey(empty), [])',
    'assert.equal(launchChrome(options), options)',
    'assert.equal(launches, 1)',
    'assert.deepEqual(nativeGpu(["stub"]), { gpu: { options: ["stub"] }, globals: { marker: true } })',
  ].join('\n')
  const env = { ...process.env, CASCADE_TEST_WORKERS: '2', CASCADE_DAWN: binding, WATERFALL_REQUIRE_QUEUE: '1' }
  delete env.NODE_TEST_CONTEXT
  delete env.WATERFALL_CHECK_RUNNING
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', probe], { env, encoding: 'utf8', timeout: 20000 })
  assert.equal(result.status, 0, result.stderr + result.stdout)
})

test('the relocated surface study resolves gallery imports before checking the image size', async t => {
  await mkdir('.cache', { recursive: true })
  const cwd = await mkdtemp('.cache/pan-probe-')
  t.after(() => rm(cwd, { recursive: true, force: true }))
  await mkdir(resolve(cwd, '.cache'))
  const env = fixtureEnv(cwd)
  const study = resolve('reports/evidence/surface-pan.mjs')
  // Use an invalid width to stop after import resolution and before drawing.
  const probe = spawnSync(process.execPath, [study, '--width=129'], { cwd, env, encoding: 'utf8', timeout: 20000 })
  assert.equal(probe.status, 1, probe.stderr + probe.stdout)
  assert.match(probe.stderr, /Use a width divisible by 64/)
  const files = await readdir(resolve(cwd, '.cache'), { recursive: true })
  assert.ok(files.some(name => name.startsWith('surface-pan-')))
  assert.equal(files.some(name => name.endsWith('driver.mjs')), false)
})

test('test and review scripts share the Chrome and Dawn launchers', async () => {
  for (const directory of ['build', 'tests', 'docs', 'reports']) {
    for (const name of await readdir(directory, { recursive: true })) {
      if (!name.endsWith('.mjs')) continue
      const file = directory + '/' + name.replaceAll('\\', '/')
      const source = await readFile(file, 'utf8')
      if (file !== 'tests/launch-chrome.mjs')
        assert.doesNotMatch(source, /^(?:\s*import .* from ['"]playwright-core['"]|.*\bimport\(['"]playwright-core['"]\))/m, file)
      if (file !== 'tests/native-gpu.mjs' && /CASCADE_DAWN|dawn\.node/.test(source))
        assert.doesNotMatch(source, /\bcreateRequire\s*\(/, file)
    }
  }
})
