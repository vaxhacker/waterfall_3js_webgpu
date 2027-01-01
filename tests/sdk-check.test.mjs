import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { after, test } from 'node:test'
import { API } from 'typescript/sync'
import { libraries, libraryModules, mixerHosts, music, publicModules } from '../build/sdk-examples.mjs'
import { classify, diagnostic, importsOf, policy } from '../build/sdk-check.mjs'

const api = new API()
after(() => api.close())
const read = path => JSON.parse(readFileSync(path + '/package.json', 'utf8'))
const musicManifest = read(music.root)
const rules = policy(read('packages/waterfall-core/sdk'), read('packages/waterfall-core/src'), read('packages/waterfall-core/extensions/donut'), [musicManifest, ...Object.values(libraries).map(lib => read(lib.root))])
const editor = 'packages/waterfall-core/src/ui/new-editor.ts'
const parse = (code, file = editor) => importsOf(api, file, code)
const compare = next => next.map(edge => classify(edge, rules)).filter(Boolean)

test('an example cannot disguise a private import, the app launcher or an escaping path as a library', () => {
  const manifest = read(libraries.map.root)
  const verify = patch => libraryModules('map', { ...manifest, ...patch })
  for (const target of ['../mixer/transport.ts','./main.ts','./lib/../studio.ts','./packages/waterfall-core/src/private.js','./studio.ts?raw']) {
    assert.throws(() => verify({ exports: { './fake': target } }))
  }
  assert.throws(() => verify({ name: '@waterfallsim/sdk' }))
  assert.throws(() => verify({ exports: { './*': './model.ts' } }))
  assert.throws(() => verify({ exports: { './foo': './model.ts', './bar': './model.ts' } }))
})

test('MapSimulator boots through a public entry and cannot reach private host code', () => {
  const entry = 'examples/map/main.ts'
  for (const id of ['@mapsimulator/sdk/studio', '@mapsimulator/sdk/apps', '@mapsimulator/sdk/model'])
    assert.deepEqual(compare(parse('import ' + JSON.stringify(id), entry)), [])
  for (const id of ['./model.js', '@mapsimulator/sdk/src/private', '../mixer/desktop.js', '@waterfallsim/studio/src/lab'])
    assert.equal(compare(parse('import ' + JSON.stringify(id), entry)).length, 1, id)
})

test('Phosphor imports only its public modules and the SDK surface', () => {
  const entry = 'examples/phosphor/main.ts'
  for (const id of ['@phosphor/sdk/studio', '@phosphor/sdk/music', '@phosphor/sdk/automation'])
    assert.deepEqual(compare(parse('import ' + JSON.stringify(id), entry)), [])
  for (const id of ['./studio.js', '@phosphor/sdk/src/private', '../video/main.js', '@waterfallsim/studio/src/lab'])
    assert.equal(compare(parse('import ' + JSON.stringify(id), entry)).length, 1, id)
})

test('only the build-time loader imports a compiled module from memory', () => {
  const code = "import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))"
  const file = 'packages/waterfall-core/generated.mjs'
  assert.deepEqual(compare(parse(code, file)), [])
  assert.equal(compare(parse('import(userInput)', file)).length, 1)
  for (const name of ['manifest', 'player', 'build', 'index'])
    assert.equal(compare(parse(code, 'packages/waterfall-core/' + name + '.mjs')).length, 1)
})

test('WaterfallCore keeps browser, build and manifest dependencies separate', () => {
  const browser = 'packages/waterfall-core/index.mjs'
  const build = 'packages/waterfall-core/build.mjs'
  const manifest = 'packages/waterfall-core/manifest.mjs'
  const host = 'examples/waterfallsim/build.mjs'
  for (const [file, imports] of [
    [browser, ['./manifest.mjs', '@waterfallmusic/sdk/launch', '@waterfallsim/studio/app/launch']],
    [build, ['./manifest.mjs', 'esbuild', 'node:fs/promises', './editions.mjs']],
    ['packages/waterfall-core/editions.mjs', ['./build.mjs', './shader-text.mjs', 'node:crypto']],
    ['examples/new/build.mjs', ['@waterfallsuite/core/editions', '@waterfallsuite/core/audio']],
    [host, ['./build/host.mjs', './build/suite.mjs', '@waterfallsuite/core/build']],
    ['examples/fresh/main.ts', ['@waterfallsuite/core', '@waterfallsuite/core/manifest']],
  ]) for (const id of imports) assert.deepEqual(compare(parse('import ' + JSON.stringify(id), file)), [])
  for (const [file, imports] of [
    [browser, ['esbuild', 'node:fs/promises', './build.mjs', './music/waterfallmusic/main.ts', '@waterfallmusic/sdk/host']],
    [build, ['./music/waterfallmusic/launch.ts', '@waterfallmusic/sdk/launch']],
    [manifest, ['@waterfallmusic/sdk/launch', 'node:path', './index.mjs']],
    [host, ['../../packages/waterfall-core/build.mjs', './build/other.mjs', '@waterfallsuite/core/private']],
    ['examples/fresh/main.ts', ['@waterfallsuite/core/build', '@waterfallsuite/core/manifest.mjs']],
  ]) for (const id of imports) assert.equal(compare(parse('import ' + JSON.stringify(id), file)).length, 1, id)
})

test('example hosts use public Core extensions and the products stay independent of them', () => {
  const atlas = libraries.map.root + '/model.ts'
  const game = libraries['4x'].root + '/studio.ts'
  assert.equal(rules.engineExports.get('@mapsimulator/sdk/model'), atlas)
  assert.deepEqual(compare(parse("import '@mapsimulator/sdk/model'", game)), [])
  for (const [file, id] of [
    [atlas, '@4xsimulator/sdk/studio'],
    [game, '@calastudio/sdk/desktop'],
    [editor, '@mapsimulator/sdk/model'],
    [music.root + '/waterfallmusic/launch.ts', '@calculatorsimulator/sdk/app'],
    ['examples/map/main.ts', '../../packages/waterfall-core/extensions/map/studio'],
  ]) assert.equal(compare(parse('import ' + JSON.stringify(id), file)).length, 1, id)
})

test('the shared visualizer loads independently of the Phosphor example', () => {
  const entry = libraries.phosphor.root + '/model.ts'
  assert.equal(rules.engineExports.get('@phosphor/sdk/model'), entry)
  for (const id of ['./looks.json', '@phosphor/sdk/programs', '@waterfallsim/sdk/history'])
    assert.deepEqual(compare(parse('import ' + JSON.stringify(id), entry)), [])
  for (const id of ['@waterfallmusic/sdk/host', '@mapsimulator/sdk/studio', '../music/clips.css',
    '../../../examples/phosphor/looks.json', './music.ts', '@phosphor/sdk/hidden'])
    assert.equal(compare(parse('import ' + JSON.stringify(id), entry)).length, 1, id)
})

test('WaterfallMusic boots from its declared exports and cannot bypass the simulator SDK', () => {
  const entry = music.root + '/waterfallmusic/launch.ts'
  for (const id of ['@waterfallmusic/sdk/studio', '@waterfallmusic/sdk/project', '@waterfallmusic/sdk/transport',
    '@waterfallmusic/sdk/launch', '@waterfallmusic/sdk/start'])
    assert.deepEqual(compare(parse('import ' + JSON.stringify(id), entry)), [])
  for (const id of ['./project.js', '@waterfallmusic/sdk/src/private', '../transport.js', '@waterfallsim/studio/src/lab'])
    assert.equal(compare(parse('import ' + JSON.stringify(id), entry)).length, 1, id)
})

test('WaterfallMusic ships separately from its Duet consumers', () => {
  assert.equal(Object.hasOwn(libraries, 'mixer'), false)
  assert.deepEqual(mixerHosts.filter(file => file.endsWith('.ts')), ['main.ts', 'duet.ts'])
  const modules = publicModules(music, musicManifest)
  assert.ok(modules.includes('waterfallmusic/launch.ts'))
  assert.ok(!modules.includes('waterfallmusic/main.ts'))
  for (const target of ['./waterfallmusic/main.ts', '../mixer/main.ts', './folder/../private.ts'])
    assert.throws(() => publicModules(music, { ...musicManifest, exports: { './fake': target } }))
  const entry = music.root + '/waterfallmusic/launch.ts'
  for (const id of ['./midi-mixer.css', '@phosphor/sdk/visualizer', '@waterfallsim/sdk/dom', '@waterfallmusic/sdk/host'])
    assert.deepEqual(compare(parse('import ' + JSON.stringify(id), entry)), [])
  for (const id of ['../../../../examples/mixer/clips.css', './node_modules/x.css', '@phosphor/sdk/studio',
    '@mapsimulator/sdk/studio', '@waterfallmusic/sdk/waterfallmusic/launch.ts', '@waterfallsim/studio/app/launch'])
    assert.equal(compare(parse('import ' + JSON.stringify(id), entry)).length, 1, id)
  for (const source of ['desk.shadowRoot', 'eval(source)', 'window.toolManager'])
    assert.equal(compare(parse(source, entry)).length, 1, source)
})

test('libraries share the same gate as their launchers, including type-only imports', () => {
  for (const [file, id] of [
    [libraries.phosphor.root + '/studio.ts', './model.js'],
    [libraries.map.root + '/apps.ts', './model.js'],
    [music.root + '/waterfallmusic/editors.ts', './sequence.js'],
  ]) {
    assert.equal(compare(parse("import type { X } from '" + id + "'", file)).length, 1)
  }
})

test('examples and Studio use the shared tool registrar and never evaluate browser code as a script', () => {
  for (const file of [editor, 'examples/video/main.ts']) {
    for (const access of ['window.toolManager', 'navigator?.modelContext', 'registry["registerTool"]', 'r.unregisterTool']) {
      const [violation] = compare(parse('const api = ' + access, file))
      assert.match(violation.error, /SDK WebMCP registrar/)
    }
  }
  for (const source of [
    'const {toolManager: manager} = window',
    "const {['modelContext']: api} = navigator",
    'function load({registerTool: add}) { add(tool) }',
    '({unregisterTool} = registry)',
  ]) assert.match(compare(parse(source, editor))[0].error, /SDK WebMCP registrar/)
  for (const source of ['eval(source)', 'new Function(source)', 'Function(source)()',
    'const run = (0, eval)', 'window.eval(source)', "const run = globalThis['Function']"]) {
    const [violation] = compare(parse(source, 'examples/controls/main.ts'))
    assert.match(violation.error, /SDK WaterfallScript interpreter/)
  }
  assert.deepEqual(compare(parse('registry.registerTool(tool)', 'packages/waterfall-core/sdk/webmcp.ts')), [])
  assert.deepEqual(compare(parse("import { appAutomation } from '@waterfallsim/sdk/automation'", 'examples/notes/main.ts')), [])
})

test('an example cannot reach through another component to use its internal layout', () => {
  const file = 'examples/next/main.ts'
  for (const expression of ['windowHost.renderRoot', 'child?.shadowRoot', 'desk["renderRoot"]', "widget?.['shadowRoot']"]) {
    const [violation] = compare(parse('const el = ' + expression + '?.querySelector("button")', file))
    assert.match(violation.error, /public component method/, expression)
  }
  for (const source of ['const {shadowRoot: view} = child', '({renderRoot: view} = widget)'])
    assert.match(compare(parse(source, file))[0].error, /public component method/)
  assert.deepEqual(compare(parse("class Panel { draw() { return this.renderRoot.querySelector('canvas') } }", file)), [])
})

test('a new example may consume another public SDK without getting a private path exemption', () => {
  const entry = 'examples/fresh/main.ts'
  for (const source of [
    "import './helper.js'", "type Options = import('./helper').Options", "export * from './inner'",
    "import '../mixer/clips.css'", "import './node_modules/inner.css'", "import '@mapsimulator/sdk/private'",
  ]) assert.equal(compare(parse(source, entry)).length, 1, source)
  for (const id of ['./panel.css', '@mapsimulator/sdk/model', '@4xsimulator/sdk/campaign', '@waterfallmusic/sdk/sequence'])
    assert.deepEqual(compare(parse('import ' + JSON.stringify(id), entry)), [])
  assert.equal(compare(parse("import '@waterfallmusic/sdk/sequence'", editor)).length, 1)
})

test('the same directory, a public target and an old import are all subject to the same rule', () => {
  for (const source of [
    "import type { Settings } from '../sim/./settings.js'",
    "export type { CameraRig } from '../sim/camera'",
    "import { preset } from '../sim/settings'",
    "const load = () => import('../sim/settings')",
    "import './local-helper'",
    "export * from './local-helper.ts'",
    "type X = import('./local-helper.js').X",
    "import './eq-plot'",
    "import './x.json?raw'",
    "import './x.ts#fake.css'",
    "import './node_modules/private.css'",
  ]) assert.equal(compare(parse(source)).length, 1, source)
})

test('explain each violation at its source line, including re-exports and imports erased by the bundler', () => {
  const found = compare(parse([
    "// import { ignored } from '../sim/settings'",
    "export { type Settings } from '../sim/settings'",
    "type Lens = import('../sim/camera').CameraRig",
    "import '../sim/terrain'",
    "const open = () => import(`./eq-plot`)",
  ].join('\n')))
  assert.deepEqual(found.map(item => [item.line, item.kind]), [[2, 'type'], [3, 'type'], [4, 'runtime'], [5, 'runtime']])
  assert.match(diagnostic(found[0]), /src\/ui\/new-editor.ts:2.*@waterfallsim\/studio\/scene\/settings/)
  assert.match(diagnostic(found[2]), /Private import/)
  assert.match(diagnostic(found[3]), /@waterfallsim\/studio\/ui\/eq-plot/)
})

test('hosts, implementations and examples cannot bypass public names', () => {
  for (const [file, source] of [
    ['packages/waterfall-core/src/launch.ts', "import './lab'"],
    ['packages/waterfall-core/src/ui/designer-worker.ts', "import './designer-paint'"],
    [editor, "export * from './range-field.js'"],
    [editor, "import '@waterfallsim/donut/math'"],
    ['packages/waterfall-core/extensions/donut/scene.ts', "import '@waterfallsim/donut/desktop'"],
    ['packages/waterfall-core/extensions/donut/scene.ts', "import '@waterfallmusic/sdk/host'"],
    ['packages/waterfall-core/extensions/donut/math/sum.ts', "import '@waterfallsim/studio/ui/icons'"],
    ['examples/donut/main.ts', "import '@waterfallsim/donut/src/scene'"],
    ['packages/waterfall-core/extensions/donut/apps.ts', "import './scene'"],
    ['packages/waterfall-core/extensions/donut/apps.ts', "import '../../src/ui/styles/encascada-book.css'"],
    ['packages/waterfall-core/extensions/donut/internal.ts', "import '@waterfallsim/donut/math'"],
    [editor, "import type { X } from '@waterfallsim/sdk/internal'"],
    [editor, "import '@waterfallsim/studio/src/lab'"],
    [editor, "import '../main'"],
    ['packages/waterfall-core/src/sim/eq-graph.ts', "import type { Settings } from './settings'"],
    ['packages/waterfall-core/src/sim/eq-graph.ts', "import './audio-nodes'"],
    ['packages/waterfall-core/src/sim/new.ts', "import '@waterfallsim/studio/ui/eq-plot'"],
    ['packages/waterfall-core/src/sim/new.ts', "import '@waterfallsim/studio/app/launch'"],
    ['packages/waterfall-core/src/sim/new.ts', "import '@waterfallsim/sdk/controls'"],
    ['packages/waterfall-core/src/sim/new.ts', "import '@waterfallsim/sdk/dot-matrix'"],
    ['packages/waterfall-core/src/sim/new.ts', "import '@waterfallsim/sdk/dot-matrix/controls'"],
    ['examples/calculator/main.ts', "import './app.ts'"],
    ['examples/calculator/main.ts', "import '@calculatorsimulator/sdk/private'"],
    ['examples/extra/helper.ts', "export * from '../../packages/waterfall-core/src/sim/settings'"],
    ['examples/extra/main.ts', "import '../notes/main'"],
    [music.root + '/desktop.ts', "import '../../../packages/waterfall-core/src/ui/studio-window'"],
    ['examples/waterfallsim/tools.ts', "import type { CascadeLab } from '../../packages/waterfall-core/src/launch'"],
    ['examples/video/main.ts', "import '@waterfallsim/studio/src/gpu/video-effects'"],
    [editor, 'const load = () => import(path)'],
    [editor, "const load = () => import('./' + name)"],
    [editor, "const mod = require('./private')"],
    [editor, "import.meta.resolve('./file')"],
    ['packages/waterfall-core/sdk/controls.ts', "export { rangeField } from '../../packages/waterfall-core/src/ui/range-field'"],
    ['packages/waterfall-core/src/controls/gamepads.ts', "import './input-names'"],
    ['packages/waterfall-core/src/sim/eq-graph.ts', "import './equalizer'"],
    ['packages/waterfall-core/src/sim/new.ts', "import '@waterfallsim/sdk/controls/range'"],
    [editor, '/// <reference path="../main.ts" />'],
  ]) {
    const edges = parse(source, file)
    assert.equal(compare(edges).length, 1, file + ' ' + source)
  }
})

test('public calls, static resources and example-owned code pass', () => {
  const result = compare([
    ...parse("import '@waterfallsim/donut/math/sum'", 'packages/waterfall-core/extensions/donut/scene.ts'),
    ...parse("import '@waterfallsim/donut/desktop'", 'examples/donut/main.ts'),
    ...parse("import type { Settings } from '@waterfallsim/studio/scene/settings'"),
    ...parse("import './editor.css'"),
    ...parse("import '@waterfallsim/sdk/dot-matrix/frame'", 'packages/waterfall-core/src/sim/new.ts'),
    ...parse("import '@calculatorsimulator/sdk/app'", 'examples/calculator/main.ts'),
    ...parse("import '@waterfallsim/studio/ui/eq-plot'"),
    ...parse("export { rangeField } from '@waterfallsim/sdk/controls/range'", 'packages/waterfall-core/sdk/controls.ts'),
    ...parse("import '@waterfallsim/sdk/audio/nodes'", 'packages/waterfall-core/src/sim/eq-graph.ts'),
    ...parse("import '@waterfallmusic/sdk/clip-transport'", 'examples/mixer/main.ts'),
    ...parse("import '@waterfallsim/sdk/audio/eq'", music.root + '/transport.ts'),
    ...parse("import { Desktop } from '@waterfallsim/studio/ui/desktop'", music.root + '/desktop.ts'),
    ...parse("import type { DesktopHost } from '@waterfallsim/studio/ui/desktop'", 'examples/waterfallsim/tools.ts'),
  ])
  assert.deepEqual(result, [])
})

test('the default CLI rejects existing and unused code without Git or a baseline', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'sdk-check-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const write = (file, contents) => writeFileSync(join(cwd, file), contents)
  const run = (...args) => spawnSync(process.execPath, [resolve('build/sdk-check.mjs'), ...args], { cwd, encoding: 'utf8' })
  const dirs = ['packages/waterfall-core/src/sim', 'packages/waterfall-core/src/ui', 'packages/waterfall-core/sdk', 'packages/waterfall-core/extensions/donut', music.root, libraries.phosphor.root, 'examples/mixer']
  for (const dir of dirs) mkdirSync(join(cwd, dir), { recursive: true })
  for (const { root, name, optional } of Object.values(libraries)) {
    if (!optional) continue
    mkdirSync(join(cwd, root), { recursive: true })
    write(root + '/package.json', JSON.stringify({ name, exports: { './fixture': './fixture.ts' } }))
    write(root + '/fixture.ts', 'export const fixture = 1')
  }
  write(libraries.phosphor.root + '/package.json', JSON.stringify({ name: '@phosphor/sdk', exports: { './model': './model.ts' } }))
  write(libraries.phosphor.root + '/model.ts', 'export const model = 1')
  write(music.root + '/package.json', JSON.stringify({ name: music.name, exports: { './host': './host.ts' } }))
  write(music.root + '/host.ts', 'export const host = 1')
  write('packages/waterfall-core/extensions/donut/package.json', JSON.stringify({ name: '@waterfallsim/donut', exports: {} }))
  write('packages/waterfall-core/sdk/package.json', JSON.stringify({ name: '@waterfallsim/sdk', exports: {} }))
  write('packages/waterfall-core/src/package.json', JSON.stringify({ name: '@waterfallsim/studio', exports: { './scene/settings': './sim/settings.ts' } }))
  write('tsconfig.json', JSON.stringify({ compilerOptions: { paths: {} } }))
  write('packages/waterfall-core/src/sim/settings.ts', 'export interface Settings {}')
  write(editor, "import type { Settings } from '../sim/settings'")
  assert.equal(run().status, 1)
  assert.equal(run('--strict').status, 1)
  assert.equal(run('--base', 'HEAD').status, 1)
  write(editor, "import type { Settings } from '@waterfallsim/studio/scene/settings'")
  const valid = run()
  assert.equal(valid.status, 0, valid.stderr)
  write('packages/waterfall-core/src/ui/unused.ts', "\nexport type { Settings } from '../sim/settings'")
  const regression = run()
  assert.equal(regression.status, 1)
  assert.match(regression.stderr, /src\/ui\/unused.ts:2.*@waterfallsim\/studio\/scene\/settings/)
  const report = JSON.parse(readFileSync(join(cwd, '.cache/sdk/architecture.json'), 'utf8'))
  assert.equal(report.violations.length, 1)
  assert.equal(report.publicImports, 1)
  write('packages/waterfall-core/src/ui/unused.ts', '')
  write(music.root + '/host.ts', "import '@waterfallmusic/sdk/hidden'")
  assert.match(run().stderr, /packages\/waterfall-core\/music\/host.ts:1.*@waterfallmusic\/sdk\/hidden/)
  write(music.root + '/host.ts', '')
  write('examples/mixer/old-engine.ts', '')
  assert.match(run().stderr, /Unregistered Duet launcher/)
})

test('Cala uses its published SDK for both launcher and tools', () => {
  for (const entry of ['examples/cala/main.ts', libraries.cala.root + '/src/desktop.ts']) {
    for (const id of ['@calastudio/sdk/automation', '@calastudio/sdk/document', '@calastudio/sdk/desktop'])
      assert.deepEqual(compare(parse('import ' + JSON.stringify(id), entry)), [])
    for (const id of ['./document.js', '@calastudio/sdk/src/document', '../map/apps', '@waterfallsim/studio/src/lab'])
      assert.equal(compare(parse('import ' + JSON.stringify(id), entry)).length, 1, id)
  }
})

test('WaterfallSim and its processors cannot load the WaterfallMusic catalog', () => {
  const modules = [
    '', '/host', '/devices/bank', '/generators/bank', '/constellation/bank', '/guitar/face', '/elements', '/processors',
  ]
  for (const file of ['packages/waterfall-core/src/launch.ts', 'packages/waterfall-core/src/sim/sound-studio.ts', 'packages/waterfall-core/src/audio/mastering-worklet.ts', editor]) {
    for (const module of modules) {
      const name = '@waterfallmusic/sdk' + module
      for (const code of [`import '${name}'`, `import('${name}')`, `export * from '${name}'`])
        assert.equal(compare(parse(code, file)).length, 1, file + ' imports ' + name)
    }
  }
})
