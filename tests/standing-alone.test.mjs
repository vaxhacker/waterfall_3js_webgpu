// These parts can be used without the app. One import of a value from
// settings.ts would bring every scene along, about 93,000 lines.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const parts = {
  // The page waits for this one before it can prepare any picture.
  'src/first-pipelines.ts': 6000,
  'src/sim/dynamics.ts': 20000,
  'src/gpu/solver.ts': 20000,
  'src/gpu/reconstruction.ts': 200,
  'src/sim/lisp.ts': 1100,
  'src/ui/tag-shelf.ts': 700,
  'src/ui/tree-view.ts': 800,
  'src/ui/row-table.ts': 500,
}
for (const [part, limit] of Object.entries(parts))
  test(`${part} brings no scenes along`, async () => {
    const { metafile } = await build({
      entryPoints: [part],
      bundle: true,
      write: false,
      metafile: true,
      format: 'esm',
      packages: 'external',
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
    assert.ok(!files.includes('src/sim/settings.ts'), 'settings.ts came along')
    if (part === 'src/first-pipelines.ts') {
      const imports = Object.values(metafile.outputs).flatMap(output => output.imports)
      assert.ok(!imports.some(item => item.path === 'three'), 'Opening pipelines imported Three.js')
    }
    const lines = await Promise.all(
      files.map(async (name) => (await readFile(name, 'utf8')).split('\n').length),
    )
    const total = lines.reduce((sum, n) => sum + n, 0)
    assert.ok(total <= limit, `${total} lines in ${files.length} files`)
  })
