// These parts can be used without the app. One import of a value from
// settings.ts would bring every scene along, about 93,000 lines.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const parts = {
  // The page waits for this one before it can prepare any picture.
  'src/first-pipelines.ts': 6000,
  'src/sim/dynamics.ts': 21000,
  'src/gpu/solver.ts': 20000,
  'src/gpu/reconstruction.ts': 200,
  'src/sim/waterfall-script.ts': 1100,
  'src/ui/tag-shelf.ts': 700,
  'src/ui/tree-view.ts': 800,
  'src/ui/row-table.ts': 500,
  'src/ui/duration-input.ts': 50,
  'src/ui/select-field.ts': 60,
  'src/ui/toggle-button.ts': 50,
  'src/ui/range-field.ts': 60,
}
for (const [part, limit] of Object.entries(parts))
  test(`${part} brings no scenes along`, async () => {
    const { metafile } = await build({
      entryPoints: [part],
      bundle: true,
      write: false,
      metafile: true,
      format: 'esm',
      external: ['lit', 'three'],
      loader: {
        '.bin': 'empty',
        '.webp': 'empty',
        '.svg': 'empty',
        '.css': 'empty',
        '.wgsl': 'empty',
      },
      outdir: '.cache',
    })
    const files = Object.keys(metafile.inputs).filter(
      (name) => name.startsWith('src/') && name.endsWith('.ts'),
    )
    if (part.startsWith('src/ui/'))
      assert.ok(!files.includes('src/controls/input-dispatcher.ts'), 'Standalone controls loaded the app dispatcher')
    assert.ok(!files.includes('src/sim/settings.ts'), 'settings.ts came along')
    if (part === 'src/sim/dynamics.ts')
      assert.ok(!files.includes('src/sim/lake-cliff.ts'), 'Standalone flow loaded the cliff mesh')
    if (part === 'src/first-pipelines.ts') {
      for (const heavy of ['src/gpu/opening.ts', 'src/sim/machines.ts'])
        assert.ok(!files.includes(heavy), 'Opening pipelines imported ' + heavy)
      const imports = Object.values(metafile.outputs).flatMap(output => output.imports)
      assert.ok(!imports.some(item => item.path === 'three'), 'Opening pipelines imported Three.js')
    }
    const lines = await Promise.all(
      files.map(async (name) => (await readFile(name, 'utf8')).split('\n').length),
    )
    const total = lines.reduce((sum, n) => sum + n, 0)
    assert.ok(total <= limit, `${total} lines in ${files.length} files`)
  })

test('a cleared hold keeps its value, a cleared fade turns off, and edits clamp once', async () => {
  const { outputFiles } = await build({
    entryPoints: ['src/ui/duration-input.ts'], bundle: true, write: false,
    platform: 'node', format: 'esm',
  })
  const { durationInput } = await import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  )
  function edit(valueAsNumber, options = {}) {
    const changes = []
    const field = durationInput({ label: 'Seconds', seconds: 3, ...options }, value => changes.push(value))
    const index = field.strings.findIndex(part => part.endsWith('@change='))
    const currentTarget = { valueAsNumber }
    field.values[index]({ currentTarget })
    return [currentTarget.value, changes]
  }
  assert.deepEqual(edit(NaN), ['3', []])
  assert.deepEqual(edit(NaN, { empty: 0 }), ['0', [0]])
  assert.deepEqual(edit(0, { min: 0.25 }), ['0.25', [0.25]])
  assert.deepEqual(edit(200, { max: 180 }), ['180', [180]])
  assert.deepEqual(edit(3), ['3', []])
  assert.deepEqual(edit(2.75), ['2.75', [2.75]])
  assert.deepEqual(edit(5, { disabled: true }), ['5', []])
})
