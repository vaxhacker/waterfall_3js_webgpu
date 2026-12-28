import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { checkEntry } from '../build/sdk-boundary.mjs'

const controls = 'packages/sdk/controls.ts'
const range = 'src/ui/range-field.ts'
const duration = 'src/ui/duration-input.ts'
const eq = 'packages/sdk/audio/eq.ts'
const equalizer = 'src/sim/equalizer.ts'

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

test('SDK controls report lazy edges, distinct peers and all emitted asset sizes', async () => {
  const graph = await fixture(controls, {
    [controls]: 'export * from "../../src/ui/range-field"',
    [range]: 'export { html } from "lit"; export const load = () => import("./duration-input")',
    [duration]: '/*! Fixture attribution */\nexport { nothing } from "lit"',
  })
  const js = graph.outputs['out/index.js'].bytes
  const notice = graph.outputs['out/index.js.LEGAL.txt'].bytes
  assert.ok(js > 0 && notice > 0)
  assert.deepEqual(checkEntry('controls', graph), {
    direct: [range], transitive: [duration],
    lazy: [{ from: range, to: duration }], external: ['lit'],
    assets: { 'index.js': js, 'index.js.LEGAL.txt': notice }, bytes: js + notice,
  })
})

test('SDK EQ classifies circular imports once and needs no peers', async () => {
  const graph = await fixture(eq, {
    [eq]: 'export * from "../../../src/sim/equalizer"',
    [equalizer]: 'export const gain = 1; export { read } from "./eq-graph"',
    'src/sim/eq-graph.ts': 'import { gain } from "./equalizer"; export const read = () => gain',
  })
  const report = checkEntry('audio/eq', graph)
  assert.deepEqual(report.direct, [equalizer])
  assert.deepEqual(report.transitive, ['src/sim/eq-graph.ts'])
  assert.deepEqual(report.external, [])
  assert.deepEqual(report.lazy, [])
})

test('SDK controls reject settings even when tree shaking removes every byte', async () => {
  const settings = 'src/sim/settings.ts'
  const graph = await fixture(controls, {
    [controls]: 'export { field } from "../../src/ui/range-field"',
    [range]: 'export const field = 1; export { unused } from "../sim/settings"',
    [settings]: 'export const unused = 2',
  })
  assert.ok(graph.inputs[settings])
  assert.ok(!graph.outputs['out/index.js'].inputs[settings])
  assert.throws(() => checkEntry('controls', graph), /controls.*range-field\.ts.*settings\.ts/)
})

test('SDK controls reject lazy audio imports', async () => {
  const graph = await fixture(controls, {
    [controls]: 'export const load = () => import("../../src/sim/equalizer")',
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
  graph.inputs['src/ui/other.ts'] = { bytes: 1, imports: [] }
  assert.throws(() => checkEntry('controls', graph), /controls.*other\.ts/)
})
