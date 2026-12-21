import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { checkTestSelection } from '../build/test-selection.mjs'

test('npm test statically imports every Node test file, including nested suites', async (t) => {
  const { scripts } = JSON.parse(await readFile('package.json', 'utf8'))
  const entry = scripts.test.match(/\btests\/[^\s]+\.mjs\b/)?.[0]
  assert.ok(entry, 'Identify the npm test entry point')
  const { metafile } = await build({
    entryPoints: [entry], bundle: true, platform: 'node', format: 'esm',
    packages: 'external', write: false, metafile: true,
  })
  // Dynamic imports might be gated behind --audio or another flag.
  const visited = new Set([entry])
  for (const file of visited) {
    for (const edge of metafile.inputs[file].imports)
      if (!edge.external && edge.kind === 'import-statement') visited.add(edge.path)
  }
  const files = (await readdir('tests', { recursive: true }))
    .filter((file) => file.endsWith('.test.mjs'))
    .map((file) => `tests/${file.replaceAll('\\', '/')}`)
  assert.deepEqual(files.filter((file) => !visited.has(file)), [], 'Test files omitted by npm test')
  t.diagnostic(`${files.length} Node test files. Native WebGPU ${process.env.CASCADE_DAWN ? 'enabled' : 'off (set CASCADE_DAWN)'}. Browser audio ${process.env.CASCADE_AUDIO_BROWSER ? 'enabled' : 'off (run npm run test:browser -- --audio)'}.`)
})

test('browser selectors keep intentional combinations and reject shadowed or mistyped suites', () => {
  for (const options of [
    '', '--background --window-performance', '--interface --write-paths', '--smoke-only --source-windows', '--smoke-only --color', '--smoke-only --photo --sessions',
    '--background --audio --environmental', '--background --two-cores --switch --opening',
    '--quality --gallery --scenes=0,97', '--balance --library --listen --scenes=351',
    '--balance --sound-tours --full --sensors --tour=Afterglow', '--smoke-only --pictures --preview-study',
  ]) checkTestSelection(['--serve', '--test', ...options.split(' ').filter(Boolean)])

  for (const options of [
    '--interface --smoke-only', '--audio --toolbar', '--balance --audio', '--interface --capture',
    '--smoke-only --write-paths', '--smoke-only --links --capture', '--quality --probe',
    '--balance --sound-tours --library', '--quality --scenes=', '--audoi',
  ]) assert.throws(() => checkTestSelection(options.split(' ')), /--/, options)
})
