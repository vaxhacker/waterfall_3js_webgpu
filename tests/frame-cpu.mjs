// Run from the checkout under test. Optionally pass an earlier checkout as
// argv[2]. The two codebases are bundled with the same esbuild and Node.
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { checkoutImports } from '../build/checkout-paths.mjs'

async function simulation(dir) {
  const { version } = JSON.parse(await readFile(resolve(dir, 'package.json')))
  const bundle = await build({
    stdin: {
      resolveDir: dir,
      contents: checkoutImports(dir, `
      export { preset } from './src/simulation/settings/settings'
      export { sceneIndex } from './src/simulation/tours/tours'
      export { Simulation } from './src/simulation/core/dynamics'
      export * from './src/simulation/modulation/modulation'
      export { pairedMorph } from './src/simulation/tours/transitions/slides'
      export { prepare } from './src/renderer/land/terrain/preparation'
      export { DeviceBudget, frameSize } from './src/simulation/performance/device-budget'
      export { AutoFit } from './src/simulation/performance/auto-fit'
    `),
    },
    platform: 'node',
    target: 'es2022',
    format: 'esm',
    bundle: true,
    write: false,
    minify: true,
    loader: { '.bin': 'binary' },
  })
  return {
    version,
    model: await import(
      `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`
    ),
  }
}

function percentiles(values) {
  const ordered = values.toSorted((a, b) => a - b)
  const pct = (q) => Number(ordered[Math.floor((ordered.length - 1) * q)].toFixed(4))
  return { median: pct(0.5), p95: pct(0.95), p99: pct(0.99), max: pct(1) }
}

const releases = []
for (const dir of [...process.argv.slice(2), process.cwd()]) releases.push(await simulation(resolve(dir)))

function bench({ version, model: m }, name, kind) {
  const index = m.sceneIndex(name)
  assert.ok(index >= 0, name)
  const base = m.preset(index)
  const sample = m.renderSettings ?? m.liveSettings
  const sim = new m.Simulation()
  sim.terrain = m.prepare(base).terrain
  const paired = m.pairedMorph(base, m.preset(m.sceneIndex('Niagara · Horseshoe Falls')))
  const samples = []
  let guard = 0
  for (let i = 0; i < 310; i++) {
    sim.impacts.length = 0
    const t = performance.now()
    if (kind === 'simulation') {
      const live = sample(base, sim)
      m.advanceLive(sim, 1 / 60, base, live)
      guard += live.flow
    } else if (kind === 'morph') {
      guard += paired.at((i % 103) / 103, true, 0.36)[0].flow
    } else {
      guard += sample(base, { time: i / 60, signalTime: i / 60 }, 0.42).flow
    }
    if (i >= 70) samples.push(performance.now() - t)
  }
  assert.ok(Number.isFinite(guard))
  return { version, kind, name, routes: Object.keys(base.routes).length, ...percentiles(samples) }
}

const measurements = []
for (const [kind, name] of [
  ['simulation', 'Hidden Sanctuary'],
  ['simulation', 'Niagara · Horseshoe Falls'],
  ['simulation', 'Lunar Dub'],
  ['control', 'Lunar Dub'],
  ['control', 'Bees in the Amp'],
  ['morph', 'Hidden Sanctuary'],
]) {
  for (const release of releases) {
    if (release.model.sceneIndex(name) < 0) continue
    const measured = bench(release, name, kind)
    measurements.push(measured)
    console.log(JSON.stringify(measured))
  }
}
console.log('Main-thread times in ms. 70 warmup frames + 240 samples. Physics at 60 Hz. No GPU, audio or UI.')
console.table(measurements)
