import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

test('the reusable audio code builds without the simulation, UI or renderer', async () => {
  const files = (await readdir('src/audio', { recursive: true }))
    .filter(name => name.endsWith('.ts')).map(name => `src/audio/${name}`)
  assert.ok(files.length)
  const { metafile } = await build({
    entryPoints: files, bundle: true, write: false, metafile: true,
    format: 'esm', target: 'es2022', outdir: 'out',
  })
  for (const name of Object.keys(metafile.inputs)) {
    if (name.startsWith('src/')) assert.ok(name.startsWith('src/audio/'), `Audio imports ${name}`)
  }
})
