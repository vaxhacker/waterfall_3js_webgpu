// node tests/performance-study.mjs .cache/showcase-profile.json [other profiles...]
// CPU only. The two instrumented sections omit most of the browser frame.
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import assert from 'node:assert/strict'

function summarize(values) {
  const sorted = values.toSorted((a, b) => a - b)
  const n = sorted.length
  const total = values.reduce((a, b) => a + b, 0)
  const round = (v) => Number(v.toFixed(3))
  return {
    n,
    mean: round(total / n),
    median: round((sorted[Math.floor((n - 1) / 2)] + sorted[Math.floor(n / 2)]) / 2),
    p95: round(sorted[Math.ceil(n * 0.95) - 1]),
    max: round(sorted.at(-1)),
    total: round(total),
    over60HzBudget: values.filter((v) => v > 1000 / 60).length,
    atLeast50ms: values.filter((v) => v >= 50).length,
  }
}

for (const path of process.argv.slice(2)) {
  const rows = JSON.parse(await readFile(path, 'utf8'))
  const openings = rows.filter((r, i) => !i || r.lap !== rows[i - 1].lap)
  const cpu = (r) => r.advance + r.draw
  console.log(path, 'advance + draw (ms)')
  console.table(
    Object.fromEntries(
      [
        ['all', rows],
        ['first in lap', openings],
        ['later holds', rows.filter((r) => r.phase === 'hold' && !openings.includes(r))],
        ['first morph', rows.filter((r) => r.phase === 'start' && r.position === 0)],
        ['later morphs', rows.filter((r) => r.phase === 'start' && r.position !== 0)],
        ...['start', 'blend', 'end'].map((phase) => [phase, rows.filter((r) => r.phase === phase)]),
      ]
        .filter(([, selection]) => selection.length)
        .map(([name, selection]) => [name, summarize(selection.map(cpu))]),
    ),
  )
}

// Separately measure a cold main-thread landscape build and a cache hit for
// the exact first Showcase cue. No GPU uploads or browser scheduling here.
const bundle = await build({
  stdin: {
    contents: `
      export { LandscapeCache } from './src/gpu/cache'
      export { highlights } from './src/sim/show'
      export { cueSettings } from './src/sim/tours'
      export { preset } from './src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  platform: 'node',
  target: 'es2022',
  format: 'esm',
  bundle: true,
  write: false,
  loader: { '.bin': 'binary' },
})
const { LandscapeCache, highlights, cueSettings, preset } = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`
)
const opening = highlights(false).cues[0]
const settings = cueSettings(opening, preset(0))
const reduced = cueSettings(highlights(true).cues[0], preset(0))
const cold = [],
  warm = []
for (let i = -1; i < 5; i++) {
  const cache = new LandscapeCache()
  const start = performance.now()
  const entry = cache.read(settings)
  const built = performance.now()
  const hit = cache.read(reduced)
  const end = performance.now()
  assert.equal(entry, hit)
  if (i >= 0) {
    cold.push(built - start)
    warm.push(end - built)
  } else console.log(opening.scene, 'vertex bytes', entry.vertices.byteLength)
  cache.dispose()
}
console.log(process.version, 'landscape CPU time (ms), one warmup then five pairs')
console.table({ cold: summarize(cold), cached: summarize(warm) })
