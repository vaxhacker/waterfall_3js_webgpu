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

test('a standalone tape deck and analyzer need only audio modules and typed arrays', async () => {
  // Build for a different host with zero WaterfallSim imports. Execute
  // the minified artifact in a fresh realm without a DOM or Web Audio.
  const { runInNewContext } = await import('node:vm')
  const { outputFiles, metafile } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export { createTapeDeck, neutralTape } from './src/audio/tape-deck'
      export { tapeProbe } from './src/audio/tape-analysis'
    ` },
    globalName: 'recorder', format: 'iife', platform: 'neutral',
    minify: true, write: false, bundle: true, metafile: true, target: 'es2022',
  })
  for (const path of Object.keys(metafile.inputs)) {
    assert.ok(path === '<stdin>' || path.startsWith('src/audio/'), path)
  }

  const { createTapeDeck, neutralTape, tapeProbe } =
    runInNewContext(outputFiles[0].text + '\nrecorder', {})
  assert.ok(Object.isFrozen(neutralTape))
  assert.ok(!('Group' in neutralTape))
  const settings = { ...neutralTape, Quality: 1, Profile: 2, RecEQ: 4, Saturation: 50 }
  const output = new Float32Array(4800), silent = new Float32Array(output.length)
  const left = Float32Array.from(silent, (_, i) => .1 * Math.sin(Math.PI * i / 24))
  const a = createTapeDeck(48000)
  const b = createTapeDeck(48000)
  a.process(settings, left, silent, output, silent.slice())
  assert.ok(output.every(Number.isFinite) && output.some(v => v > .08))
  // If two hosts accidentally share a head or delay line, the second
  // deck will hear some of the first deck's tone even on silent input.
  b.process(settings, silent, silent, output, silent.slice())
  assert.ok(output.every(v => v === 0))
  const response = tapeProbe(settings)
  assert.ok(Math.abs(response.third + 60) < 1)
  assert.equal(response.loop.length, 98)
})
