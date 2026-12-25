import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { checkTestSelection } from '../build/test-selection.mjs'
import { testPlan } from './test-plan.mjs'

// These have their own CLI and often require local recordings, a native
// device or a reference checkout. Their helpers still need a caller.
const studies = [
  'dive-coverage', 'fader-study', 'frame-cpu', 'gallery-native', 'loupe-gpu',
  'orrery-performance', 'performance-study', 'render-pairs', 'scene-clipping', 'scene-performance', 'sphere-motion',
  'studio-levels', 'studio-score', 'webgpu-study',
].map(name => `tests/${name}.mjs`)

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

test('audio and worker page stubs stay out of other suites while Lit loads', async () => {
  const standalone = ['ensemble', 'scripture', 'old-growth', 'scene-preparation']
  for (const workers of [1, 8]) {
    const { together, alone } = await testPlan('tests/studio-suites.mjs', workers)
    for (const name of standalone) {
      const file = 'tests/' + name + '.test.mjs'
      const groups = [...together, ...alone].filter(job => job.files.includes(file))
      assert.deepEqual(groups.map(job => job.files), [[file]])
    }
  }
})

test('browser selectors keep intentional combinations and reject shadowed or mistyped suites', () => {
  for (const options of [
    '--background --window-performance --source-windows', '--background --two-cores --window-performance --tool-windows',
    '', '--tools', '--background --tools', '--background --loupe', '--smoke-only --first-visit', '--tour-performance --prewarm', '--background --window-performance', '--interface --write-paths', '--smoke-only --source-windows', '--smoke-only --color', '--smoke-only --history', '--smoke-only --photo --sessions',
    '--background --audio --environmental', '--audio-soak', '--audio-soak --steady=Hydrogen', '--audio-soak --reported-cpus=8 --seconds=25', '--audio-soak --reported-cpus=2', '--background --audio-soak --seconds=15', '--background --two-cores --switch --opening',
    '--artwork', '--balance --sound-patches --voices', '--balance --sound-tours --tour=A --tour=B',
    '--quality --gallery --scenes=0,97', '--balance --library --listen --scenes=351',
    '--balance --sound-tours --full --sensors --tour=Afterglow', '--smoke-only --pictures --preview-study',
  ]) checkTestSelection(['--serve', '--test', ...options.split(' ').filter(Boolean)])

  for (const options of [
    '--window-performance --source-windows --actions', '--window-performance --source-windows --tool-windows', '--toolbar --tool-windows', '--window-performance --windows', '--tools --toolbar', '--interface --source-windows',
    '--audio-soak --reported-cpus=0', '--audio-soak --reported-cpus=2 --reported-cpus=8', '--audio --reported-cpus=2',
    '--audio-soak --steady=', '--audio-soak --steady=a --steady=b', '--audio --steady=a',
    '--audio-soak --seconds=7201', '--audio-soak --seconds=11', '--audio-soak --seconds=120 --seconds=150',
    '--audio-soak --audio', '--audio-soak --seconds=no', '--audio --seconds=120', '--interface --smoke-only', '--audio --toolbar', '--balance --audio', '--interface --capture',
    '--smoke-only --write-paths', '--smoke-only --links --capture', '--quality --probe',
    '--quality --scenes=0 --scenes=1', '--balance --library --scenes=3 --scenes=7', '--artwork --cover=custom.webp',
    '--balance --sound-tours --library', '--quality --scenes=', '--audoi',
  ]) assert.throws(() => checkTestSelection(options.split(' ')), /--/, options)
})
