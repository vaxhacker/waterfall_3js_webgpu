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
  for (const [name, input] of Object.entries(metafile.inputs)) {
    assert.ok(name.startsWith('src/audio/'), `Audio imports ${name}`)
    const layer = name.split('/')[2]
    const allowed = new Set([layer, 'core'])
    if (layer === 'mixer') allowed.add('instruments')
    for (const dependency of input.imports) {
      assert.ok(allowed.has(dependency.path.split('/')[2]), `${name} imports ${dependency.path}`)
    }
  }
})

test('registering audio settings never builds the mixer or installs effects', async () => {
  const { metafile } = await build({
    entryPoints: ['src/sim/audio-design.ts'], bundle: true, write: false, metafile: true,
    format: 'esm', target: 'es2022',
  })
  const inputs = Object.keys(metafile.inputs)
  assert.ok(inputs.includes('src/sim/mixer-design.ts'))
  for (const name of ['mixer', 'insert', 'insert-path', 'sound-studio', 'voice-rack']) {
    assert.ok(!inputs.includes(`src/sim/${name}.ts`), `Audio settings import ${name}`)
  }
})

test('the audio playground browser entry has a real Mixer and no simulator entry point', async () => {
  const { metafile } = await build({
    entryPoints: ['build/playground/client.mjs'], bundle: true, write: false, metafile: true,
    format: 'esm', target: 'es2022', external: ['shared-pointers'],
    loader: { '.css': 'empty', '.webp': 'empty', '.wgsl': 'text', '.bin': 'empty' },
  })
  const inputs = Object.keys(metafile.inputs)
  for (const name of ['src/ui/mixer.ts', 'src/sim/sound.ts', 'src/ui/signal-check.ts'])
    assert.ok(inputs.includes(name), name)
  for (const name of ['src/main.ts', 'src/lab.ts']) assert.ok(!inputs.includes(name), name)
})
