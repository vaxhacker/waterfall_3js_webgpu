import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

test('simulation modules load without the UI, renderer or app shell', async () => {
  // Include entry points used only by a worker or a test. esbuild discards
  // type-only imports and follows re-exports and dynamic imports.
  const files = (await readdir('packages/waterfall-core/src/sim', { recursive: true }))
    .filter(name => name.endsWith('.ts') && !name.endsWith('.d.ts'))
  assert.ok(files.length)
  const { metafile } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: files.map(name => 'import ' + JSON.stringify('./packages/waterfall-core/src/sim/' + name.replaceAll('\\', '/'))).join('\n'),
    },
    bundle: true, write: false, format: 'esm', external: ['lit', 'three'], metafile: true,
    loader: { '.bin': 'empty', '.svg': 'empty', '.webp': 'empty', '.css': 'empty', '.wgsl': 'empty' },
    outdir: '.cache',
  })
  const violations = []
  for (const [file, input] of Object.entries(metafile.inputs)) {
    for (const { path } of input.imports) {
      assert.ok(!path.startsWith('@waterfallsim/'), path)
      if (/^packages\/waterfall-core\/src\/(?:(?:ui|gpu)\/|(?:main|lab)\.ts$)/.test(path)) violations.push([file, path])
    }
  }
  assert.deepEqual(violations, [])
})
