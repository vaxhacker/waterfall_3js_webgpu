import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { build, context } from 'esbuild'
import { publicImports } from '../build/host.mjs'
import { checkEntry } from '../build/sdk-boundary.mjs'

const controls = 'packages/waterfall-core/sdk/controls.ts'
const range = 'packages/waterfall-core/src/ui/range-field.ts'
const duration = 'packages/waterfall-core/src/ui/duration-input.ts'
const eq = 'packages/waterfall-core/sdk/audio/eq.ts'
const equalizer = 'packages/waterfall-core/src/sim/equalizer.ts'

for (const folder of [
  'packages/waterfall-core/src', 'packages/waterfall-core/music', 'packages/waterfall-core/phosphor',
  'packages/waterfall-core/extensions/map', 'examples/fresh',
  'node_modules/@waterfallsim/donut', 'node_modules/@calculatorsimulator/sdk',
]) {
  test('the live build rejects a same-folder shortcut in ' + folder + ' and recovers after a fix', async t => {
    const root = await mkdtemp(join(tmpdir(), 'sdk-rebuild-'))
    t.after(() => rm(root, { recursive: true, force: true }))
    await mkdir(join(root, folder), { recursive: true })
    const edit = source => writeFile(join(root, folder, 'editor.ts'), source)
    await writeFile(join(root, folder, 'panel.ts'), 'export const value = 1')
    await writeFile(join(root, folder, 'package.json'), JSON.stringify({
      name: '@waterfallsim/studio', exports: { './panel': './panel.ts' },
    }))
    await writeFile(join(root, folder, 'style.css'), 'body {}')
    const legal = "import './style.css'; export { value } from '@waterfallsim/studio/panel'"
    await edit(legal)
    const host = await context({
      absWorkingDir: root, entryPoints: [folder + '/editor.ts'], plugins: [publicImports],
      outdir: 'out', bundle: true, write: false, logLevel: 'silent', format: 'esm',
    })
    try {
      const before = await host.rebuild()
      await edit("export { value } from './panel'")
      await assert.rejects(host.rebuild(), /public SDK import for .\/panel/)
      await edit(legal)
      assert.deepEqual((await host.rebuild()).outputFiles.map(f => f.hash), before.outputFiles.map(f => f.hash))
    } finally {
      await host.dispose()
    }
  })
}

// Real resolution and tree shaking, independent of the checkout's source files.
async function fixture(entry, files) {
  const dir = await mkdtemp(join(tmpdir(), 'sdk-boundary-'))
  try {
    for (const [name, contents] of Object.entries(files)) {
      const path = join(dir, name)
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, contents)
    }
    const { metafile } = await build({
      absWorkingDir: dir, entryPoints: [entry], outfile: 'out/index.js',
      bundle: true, write: false, metafile: true, format: 'esm',
      packages: 'external', platform: 'neutral', legalComments: 'external',
    })
    return metafile
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test('Core keeps public siblings external and reports lazy edges and emitted assets', async () => {
  const id = '@waterfallsim/sdk/controls/duration'
  const graph = await fixture(controls, {
    [controls]: '/*! Fixture attribution */\nexport const load = () => import("' + id + '")',
  })
  const js = graph.outputs['out/index.js'].bytes
  const notice = graph.outputs['out/index.js.LEGAL.txt'].bytes
  assert.ok(js > 0 && notice > 0)
  assert.deepEqual(checkEntry('controls', graph), {
    source: controls, lazy: [{ from: controls, to: id }], external: [id],
    assets: { 'index.js': js, 'index.js.LEGAL.txt': notice }, bytes: js + notice,
  })
})

test('even a former entry implementation must be reached through its public name', async () => {
  const graph = await fixture(eq, {
    [eq]: 'export * from "../../src/sim/equalizer"',
    [equalizer]: 'export const gain = 1',
  })
  assert.throws(() => checkEntry('audio/eq', graph), /audio\/eq.*equalizer\.ts/)
})

test('SDK rejects private code even when tree shaking removes every byte', async () => {
  // Retain the import during TypeScript erasure and let tree shaking remove it.
  const sideEffect = await fixture(range, {
    [range]: 'import "./duration-input"; export const field = 1',
    [duration]: 'export const unused = 2',
  })
  assert.ok(sideEffect.inputs[duration])
  assert.ok(!sideEffect.outputs['out/index.js'].inputs[duration])
  assert.throws(() => checkEntry('controls/range', sideEffect), /range-field\.ts.*duration-input\.ts/)
})

test('SDK controls reject lazy audio imports', async () => {
  const graph = await fixture(controls, {
    [controls]: 'export const load = () => import("../src/sim/equalizer")',
    [equalizer]: 'export const gain = 1',
  })
  assert.throws(() => checkEntry('controls', graph), /controls.*dynamic-import.*equalizer\.ts/)
})

test('SDK rejects unlisted packages and EQ cannot import the controls peer', async () => {
  const ui = await fixture(controls, { [controls]: 'export * from "three"' })
  const audio = await fixture(eq, { [eq]: 'export const load = () => import("lit")' })
  assert.throws(() => checkEntry('controls', ui), /controls.*three/)
  assert.throws(() => checkEntry('audio/eq', audio), /audio\/eq.*dynamic-import.*lit/)
})

test('SDK rejects a mismatched entry and unexpected inputs without incoming edges', async () => {
  const graph = await fixture(controls, { [controls]: 'export const value = 1' })
  assert.throws(() => checkEntry('unknown', graph), /Unknown SDK entry/)
  assert.throws(() => checkEntry('audio/eq', graph), /Missing SDK entry/)
  graph.inputs['packages/waterfall-core/src/ui/other.ts'] = { bytes: 1, imports: [] }
  assert.throws(() => checkEntry('controls', graph), /controls.*other\.ts/)
})
