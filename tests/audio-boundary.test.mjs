import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

test('the reusable audio code builds without the simulation, UI or renderer', async () => {
  const files = (await readdir('packages/waterfall-core/src/audio', { recursive: true }))
    .filter(name => name.endsWith('.ts')).map(name => `packages/waterfall-core/src/audio/${name}`)
  assert.ok(files.length)
  const { metafile } = await build({
    entryPoints: files, bundle: true, write: false, metafile: true,
    format: 'esm', target: 'es2022', outdir: 'out',
  })
  for (const name of Object.keys(metafile.inputs)) {
    if (name.startsWith('packages/waterfall-core/src/')) assert.ok(name.startsWith('packages/waterfall-core/src/audio/'), `Audio imports ${name}`)
  }
})

test('a standalone tape deck and analyzer need only audio modules and typed arrays', async () => {
  // Build for a different host with zero WaterfallSim imports. Execute
  // the minified artifact in a fresh realm without a DOM or Web Audio.
  const { runInNewContext } = await import('node:vm')
  const { outputFiles, metafile } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export { createTapeDeck, neutralTape } from './packages/waterfall-core/src/audio/tape-deck'
      export { tapeProbe } from './packages/waterfall-core/src/audio/tape-analysis'
    ` },
    globalName: 'recorder', format: 'iife', platform: 'neutral',
    minify: true, write: false, bundle: true, metafile: true, target: 'es2022',
  })
  for (const path of Object.keys(metafile.inputs)) {
    assert.ok(path === '<stdin>' || path.startsWith('packages/waterfall-core/src/audio/'), path)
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

// These are the public IDs in WaterfallSim 1.27. The music host owns new devices.
// Read the running registries so hiding a menu item cannot mask a new insert.
test('WaterfallSim preserves its existing instruments and rack choices as WaterfallMusic grows', async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        export { definedApps } from './packages/waterfall-core/src/ui/apps'
        export { channelIds } from './packages/waterfall-core/src/sim/insert-design'
        export { availableEffects, effectOrder, readEffectChains } from './packages/waterfall-core/src/sim/effect-chains'
      `,
    },
    bundle: true, minify: true, platform: 'node', format: 'esm', write: false,
  })
  const sim = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
  const sounds = sim.definedApps.filter(app => app.group === 'Sound' || app.bus || app.voice)
  assert.deepEqual(sounds.map(app => app.id).sort(), [
    'agate', 'apollo', 'avenue', 'beatdevil', 'bells', 'birds', 'brin', 'carrier', 'chant', 'choir', 'city',
    'crickets', 'didgeridoo', 'drone', 'drums', 'falls', 'field', 'fire', 'grains', 'infinity',
    'leakypipe', 'metal', 'noisemachine', 'panford', 'puremoods', 'rainmaker', 'sankyoku',
    'scripture', 'scrubz', 'spectra', 'spirit', 'steel', 'synth', 'tekher', 'wf2080', 'wf33',
  ])
  const effects = [
    'Tape', 'EQ', 'Glue', 'Converter', 'EQ+', 'Reverb', 'BLKH0LE', 'FUMAR0LE', 'AUDIOWARMER',
    'Gate', 'TURBULENCE', 'Spectrum', 'Trails', 'Peak', 'Dotted', 'Drive', 'ROT0R', 'Wavefolder',
    'SPACEDUB', 'Comb', 'RIPTIDE', 'MISTBANK', 'UNDERTOW',
  ]
  assert.ok(sim.channelIds.includes('Apollo'))
  for (const id of ['Master', ...sim.channelIds]) {
    assert.deepEqual([...sim.availableEffects(id)].sort(), [...effects].sort(), id)
    assert.deepEqual(sim.effectOrder({}, id), id === 'Master' ? ['Tape', 'EQ', 'Glue', 'Converter'] : ['Tape', 'EQ', 'Glue'])
    const saved = { [id]: ['BLKH0LE', 'EQ'] }
    assert.deepEqual(sim.readEffectChains(saved), saved)
    assert.throws(() => sim.readEffectChains({ [id]: ['music-only-device'] }), /Invalid effect order/)
  }
})
