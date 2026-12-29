import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { after, test } from 'node:test'
import { API } from 'typescript/sync'
import { classify, diagnostic, importsOf, policy } from '../build/sdk-check.mjs'

const api = new API()
after(() => api.close())
const read = path => JSON.parse(readFileSync(path + '/package.json', 'utf8'))
const rules = policy(read('packages/sdk'), read('src'), read('packages/donut'))
const editor = 'src/ui/new-editor.ts'
const parse = (code, file = editor) => importsOf(api, file, code)
const compare = next => next.map(edge => classify(edge, rules)).filter(Boolean)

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
    ['src/main.ts', "import './lab'"],
    ['src/ui/designer-worker.ts', "import './designer-paint'"],
    [editor, "export * from './range-field.js'"],
    [editor, "import '@waterfallsim/donut/math'"],
    ['packages/donut/scene.ts', "import '@waterfallsim/donut/desktop'"],
    ['packages/donut/math/sum.ts', "import '@waterfallsim/studio/ui/icons'"],
    ['examples/donut/main.ts', "import '@waterfallsim/donut/src/scene'"],
    ['packages/donut/apps.ts', "import './scene'"],
    ['packages/donut/apps.ts', "import '../../src/ui/styles/encascada-book.css'"],
    ['packages/donut/internal.ts', "import '@waterfallsim/donut/math'"],
    [editor, "import type { X } from '@waterfallsim/sdk/internal'"],
    [editor, "import '@waterfallsim/studio/src/lab'"],
    [editor, "import '../main'"],
    ['src/sim/eq-graph.ts', "import type { Settings } from './settings'"],
    ['src/sim/eq-graph.ts', "import './audio-nodes'"],
    ['src/sim/new.ts', "import '@waterfallsim/studio/ui/eq-plot'"],
    ['src/sim/new.ts', "import '@waterfallsim/sdk/controls'"],
    ['examples/extra/helper.ts', "export * from '../../src/sim/settings'"],
    ['examples/extra/main.ts', "import '../notes/main'"],
    ['examples/mixer/desktop.ts', "import '../../src/ui/studio-window'"],
    ['examples/waterfallsim/tools.ts', "import type { CascadeLab } from '../../src/main'"],
    ['examples/video/main.ts', "import '@waterfallsim/studio/src/gpu/video-effects'"],
    [editor, 'const load = () => import(path)'],
    [editor, "const load = () => import('./' + name)"],
    [editor, "const mod = require('./private')"],
    [editor, "import.meta.resolve('./file')"],
    ['packages/sdk/controls.ts', "export { rangeField } from '../../src/ui/range-field'"],
    ['src/controls/gamepads.ts', "import './input-names'"],
    ['src/sim/eq-graph.ts', "import './equalizer'"],
    ['src/sim/new.ts', "import '@waterfallsim/sdk/controls/range'"],
    [editor, '/// <reference path="../main.ts" />'],
  ]) {
    const edges = parse(source, file)
    assert.equal(compare(edges).length, 1, file + ' ' + source)
  }
})

test('public calls, static resources and example-owned code pass', () => {
  const result = compare([
    ...parse("import '@waterfallsim/donut/math/sum'", 'packages/donut/scene.ts'),
    ...parse("import '@waterfallsim/donut/desktop'", 'examples/donut/main.ts'),
    ...parse("import type { Settings } from '@waterfallsim/studio/scene/settings'"),
    ...parse("import './editor.css'"),
    ...parse("import '@waterfallsim/studio/ui/eq-plot'"),
    ...parse("export { rangeField } from '@waterfallsim/sdk/controls/range'", 'packages/sdk/controls.ts'),
    ...parse("import '@waterfallsim/sdk/audio/nodes'", 'src/sim/eq-graph.ts'),
    ...parse("import './transport.js'", 'examples/mixer/main.ts'),
    ...parse("import '@waterfallsim/sdk/audio/eq'", 'examples/mixer/transport.ts'),
    ...parse("import { Desktop } from '@waterfallsim/studio/ui/desktop'", 'examples/mixer/desktop.ts'),
    ...parse("import type { DesktopHost } from '@waterfallsim/studio/ui/desktop'", 'examples/waterfallsim/tools.ts'),
  ])
  assert.deepEqual(result, [])
})

test('the default CLI rejects existing and unused code without Git or a baseline', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'sdk-check-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const write = (file, contents) => writeFileSync(join(cwd, file), contents)
  const run = (...args) => spawnSync(process.execPath, [resolve('build/sdk-check.mjs'), ...args], { cwd, encoding: 'utf8' })
  for (const dir of ['src/sim', 'src/ui', 'packages/sdk', 'packages/donut', 'examples']) mkdirSync(join(cwd, dir), { recursive: true })
  write('packages/donut/package.json', JSON.stringify({ name: '@waterfallsim/donut', exports: {} }))
  write('packages/sdk/package.json', JSON.stringify({ name: '@waterfallsim/sdk', exports: {} }))
  write('src/package.json', JSON.stringify({ name: '@waterfallsim/studio', exports: { './scene/settings': './sim/settings.ts' } }))
  write('tsconfig.json', JSON.stringify({ compilerOptions: { paths: {} } }))
  write('src/sim/settings.ts', 'export interface Settings {}')
  write(editor, "import type { Settings } from '../sim/settings'")
  assert.equal(run().status, 1)
  assert.equal(run('--strict').status, 1)
  assert.equal(run('--base', 'HEAD').status, 1)
  write(editor, "import type { Settings } from '@waterfallsim/studio/scene/settings'")
  const valid = run()
  assert.equal(valid.status, 0, valid.stderr)
  write('src/ui/unused.ts', "\nexport type { Settings } from '../sim/settings'")
  const regression = run()
  assert.equal(regression.status, 1)
  assert.match(regression.stderr, /src\/ui\/unused.ts:2.*@waterfallsim\/studio\/scene\/settings/)
  const report = JSON.parse(readFileSync(join(cwd, '.cache/sdk/architecture.json'), 'utf8'))
  assert.equal(report.violations.length, 1)
  assert.equal(report.publicImports, 1)
})
