// These parts can be used without the app. One import of a value from
// settings.ts would bring every scene along, about 93,000 lines.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const parts = {
  // The page waits for this one before it can prepare any picture.
  'src/first-pipelines.ts': 6000,
  'src/simulation/core/dynamics.ts': 20000,
  'src/renderer/water/pool/solver.ts': 20000,
  'src/renderer/core/reconstruction.ts': 200,
  'src/simulation/lisp/lisp.ts': 1100,
  'src/interface/controls/tags/tag-shelf.ts': 700,
  'src/interface/controls/tree-view.ts': 800,
  'src/interface/controls/row-table.ts': 500,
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
    assert.ok(!files.includes('src/simulation/settings/settings.ts'), 'settings.ts came along')
    const lines = await Promise.all(
      files.map(async (name) => (await readFile(name, 'utf8')).split('\n').length),
    )
    const total = lines.reduce((sum, n) => sum + n, 0)
    assert.ok(total <= limit, `${total} lines in ${files.length} files`)
  })
