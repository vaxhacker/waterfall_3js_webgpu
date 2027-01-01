// node tests/performance-study.mjs [--cpu] [.cache/tour-profile.json ...]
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

const files = process.argv.slice(2).filter((arg) => arg !== '--cpu')
for (const path of files) {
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
// the exact opening of Chasing daylight. No GPU uploads or browser scheduling here.
const bundle = await build({
  stdin: {
    contents: `
      export { LandscapeCache } from './packages/waterfall-core/src/gpu/cache'
      export { chasingDaylight } from './packages/waterfall-core/src/sim/chasing-daylight'
      export { cueSettings, sceneIndex } from './packages/waterfall-core/src/sim/tours'
      export { preset } from './packages/waterfall-core/src/sim/settings'
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { morph } from './packages/waterfall-core/src/sim/slides'
      export { liveSettings } from './packages/waterfall-core/src/sim/modulation'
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
const {
  LandscapeCache,
  chasingDaylight,
  cueSettings,
  preset,
  prepare,
  sceneIndex,
  Simulation,
  morph,
  liveSettings,
} = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`
)
const opening = chasingDaylight.cues[0]
const settings = cueSettings(opening, preset(0))
const reduced = { ...settings, drift:0, intro:0 }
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

function scene(name) {
  const index = sceneIndex(name)
  assert.ok(index >= 0, `Unknown benchmark scene ${name}`)
  return preset(index)
}

// Reproduce the interactive workloads in docs/PERFORMANCE.md on the checked-out version.
// Each row measures a separate task. Never include terrain construction in a pour sample.
function measureCpu() {
  const geometry = {}
  for (const [name, base] of [
    ['Hidden Sanctuary', scene('Hidden Sanctuary')],
    [opening.scene, settings],
  ]) {
    for (const miniature of [false, true]) {
      const samples = []
      for (let attempt = 0; attempt < 5; attempt++) {
        const start = performance.now()
        const data = prepare(base, miniature)
        samples.push(performance.now() - start)
        assert.ok(data.vertices.length && data.terrain.heights.length)
      }
      geometry[name + (miniature ? ' preview' : ' full')] = summarize(samples)
    }
  }
  console.log('Fresh landscapes (ms)')
  console.table(geometry)
  const river = { ...scene('Niagara · Horseshoe Falls'), pourLocked: true, pourZ: -4, pourX: -0.72 }
  const { terrain } = prepare(river)
  const pours = {}
  for (const waterfallShape of ['Horseshoe', 'Victoria', 'Natural']) {
    const base = { ...river, waterfallShape }
    const times = []
    const bodies = []
    for (let trial = 0; trial < 3; trial++) {
      const sim = new Simulation()
      sim.terrain = terrain
      for (let i = 0; i < 105; i++) {
        sim.impacts.length = 0
        const start = performance.now()
        sim.advance(1 / 60, base)
        const ms = performance.now() - start
        if (i >= 45) {
          times.push(ms)
          bodies.push(sim.bodies.length)
        }
      }
    }
    assert.ok(bodies.every((n) => n > 0))
    pours[waterfallShape] = { bodies: summarize(bodies).median, ...summarize(times) }
  }
  console.log('Pinned pour, two simulation ticks (ms) and median body count')
  console.table(pours)
  const first = preset(0)
  const second = preset(1)
  const controls = {}
  for (const name of ['Lunar Dub', 'Bees in the Amp', 'Morph']) {
    const base = name === 'Morph' ? undefined : scene(name)
    const times = []
    const clock = { time: 0, signalTime: 0 }
    for (let trial = 0; trial < 3; trial++) {
      for (let i = 0; i < 550; i++) {
        clock.time = clock.signalTime = i / 60
        const start = performance.now()
        const live = base ? liveSettings(base, clock, 0.3) : morph(first, second, (i % 100) / 100, true)
        const ms = performance.now() - start
        assert.ok(Number.isFinite(live.flow))
        if (i > 50) times.push(ms)
      }
    }
    controls[name] = summarize(times)
  }
  console.log('Live settings per sample (ms)')
  console.table(controls)
}

if (process.argv.includes('--cpu')) measureCpu()
