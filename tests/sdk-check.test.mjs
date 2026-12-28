import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { after, test } from 'node:test'
import { API } from 'typescript/sync'
import { compareImports, diagnostic, importsOf, policy } from '../build/sdk-check.mjs'

const api = new API()
after(() => api.close())
const read = path => JSON.parse(readFileSync(path + '/package.json', 'utf8'))
const rules = policy(read('packages/sdk'), read('src'))
const editor = 'src/ui/new-editor.ts'
const parse = (code, file = editor) => importsOf(api, file, code)
const compare = (next, old = []) => compareImports(next, old, rules)

test('an old private import cannot be traded for a different caller, target or runtime load', () => {
  const old = parse("import type { Settings } from '../sim/settings'")
  const same = compare(parse("\nimport type { Settings } from '../sim/./settings.js'"), old)
  assert.equal(same.legacy.length, 1)
  assert.deepEqual(same.violations, [])
  assert.deepEqual(compare([], old).legacy, [])
  for (const next of [
    parse("import type { Settings } from '../sim/settings'", 'src/ui/another.ts'),
    parse("export type { CameraRig } from '../sim/camera'"),
    parse("import { preset } from '../sim/settings'"),
    parse("const load = () => import('../sim/settings')"),
  ]) assert.equal(compare(next, old).violations.length, 1)
  const reduced = compare(old, parse("import { preset } from '../sim/settings'"))
  assert.deepEqual(reduced.violations, [])
})

test('explain each violation at its source line, including re-exports and imports erased by the bundler', () => {
  const found = compare(parse([
    "// import { ignored } from '../sim/settings'",
    "export { type Settings } from '../sim/settings'",
    "type Lens = import('../sim/camera').CameraRig",
    "import '../sim/terrain'",
    "const open = () => import(`./eq-plot`)",
  ].join('\n'))).violations
  assert.deepEqual(found.map(item => [item.line, item.kind]), [[2, 'type'], [3, 'type'], [4, 'runtime'], [5, 'runtime']])
  assert.match(diagnostic(found[0]), /src\/ui\/new-editor.ts:2.*@waterfallsim\/studio\/scene\/settings/)
  assert.match(diagnostic(found[2]), /private import across layers/)
  assert.match(diagnostic(found[3]), /@waterfallsim\/studio\/ui\/eq-plot/)
})

test('absolute package boundaries apply even if an identical shortcut was in the base', () => {
  for (const [file, source] of [
    ['src/main.ts', "import './lab'"],
    ['src/ui/designer-worker.ts', "import './designer-paint'"],
    [editor, "export * from './range-field.js'"],
    [editor, "import type { X } from '@waterfallsim/sdk/internal'"],
    [editor, "import '@waterfallsim/studio/src/lab'"],
    [editor, "import '../main'"],
    ['src/sim/eq-graph.ts', "import type { Settings } from './settings'"],
    ['src/sim/eq-graph.ts', "import './audio-nodes'"],
    ['src/sim/new.ts', "import '@waterfallsim/studio/ui/eq-plot'"],
    ['src/sim/new.ts', "import '@waterfallsim/sdk/controls'"],
    ['examples/extra/helper.ts', "export * from '../../src/sim/settings'"],
    ['examples/extra/main.ts', "import '../notes/main'"],
    [editor, 'const load = () => import(path)'],
    [editor, "const load = () => import('./' + name)"],
    [editor, "const mod = require('./private')"],
    [editor, '/// <reference path="../main.ts" />'],
  ]) {
    const edges = parse(source, file)
    assert.equal(compare(edges, edges).violations.length, 1, file + ' ' + source)
  }
})

test('legal public calls and private helpers within their own component pass', () => {
  const result = compare([
    ...parse("import type { Settings } from '@waterfallsim/studio/scene/settings'"),
    ...parse("import './local-helper'"),
    ...parse("export { rangeField } from '../../src/ui/range-field'", 'packages/sdk/controls.ts'),
    ...parse("import '@waterfallsim/sdk/audio/nodes'", 'src/sim/eq-graph.ts'),
    ...parse("import './transport.js'", 'examples/mixer/main.ts'),
    ...parse("import '@waterfallsim/sdk/audio/eq'", 'examples/mixer/transport.ts'),
  ])
  assert.deepEqual(result, { violations: [], legacy: [] })
})

test('the CLI uses the specified Git base and finds untracked files outside the shipped graph', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'sdk-check-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  const write = (file, contents) => writeFileSync(join(cwd, file), contents)
  const run = (...args) => spawnSync(process.execPath, [resolve('build/sdk-check.mjs'), ...args], { cwd, encoding: 'utf8' })
  git('init', '--quiet', '--initial-branch=main')
  for (const dir of ['src/sim', 'src/ui', 'packages/sdk', 'examples']) mkdirSync(join(cwd, dir), { recursive: true })
  for (const dir of ['src', 'packages/sdk']) write(dir + '/package.json', JSON.stringify(read(dir)))
  write('src/sim/settings.ts', 'export interface Settings {}')
  write(editor, "import type { Settings } from '../sim/settings'")
  git('add', '.')
  const base = git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit-tree', git('write-tree'), '-m', 'Base')
  const initial = run('--base', base)
  assert.equal(initial.status, 0, initial.stderr)
  assert.match(initial.stdout, /1 existing private imports/)
  assert.equal(run('--base', base, '--strict').status, 1)
  write(editor, "import type { Settings } from '@waterfallsim/studio/scene/settings'")
  write('src/ui/unused.ts', "\nexport type { Settings } from '../sim/settings'")
  const regression = run('--base', base)
  assert.equal(regression.status, 1)
  assert.match(regression.stderr, /src\/ui\/unused.ts:2.*@waterfallsim\/studio\/scene\/settings/)
  const report = JSON.parse(readFileSync(join(cwd, '.cache/sdk/architecture.json'), 'utf8'))
  assert.equal(report.base, base)
  assert.equal(report.legacy.length, 1)
  assert.equal(report.legacy[0].introduced, true)
  assert.equal(report.violations.length, 1)
})
