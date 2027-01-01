// Opt in on a quiet runner with Node 24 and the same CPU for both revisions.
// Set BENCH to this file's absolute path. Run the first command in the old
// checkout with --legacy to omit 'retire', then compare in the new checkout.
//   node --single-threaded "$BENCH" --legacy > before.json
//   node --single-threaded tests/vintage-room-bench.mjs --baseline before.json --ratio 1.15
//   node --single-threaded tests/vintage-room-bench.mjs --budget-us 2667
// Both limits apply to mean and p95 thread CPU per 128-frame callback group.
// On systems with coarse CPU accounting, p95 can move in millisecond steps.
// This times the worklets alone. The browser also has to run the surrounding graph.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { compileFunction } from 'node:vm'
import { build } from 'esbuild'

const { values } = parseArgs({ options: {
  legacy: { type: 'boolean', default: false },
  baseline: { type: 'string' },
  ratio: { type: 'string' },
  'budget-us': { type: 'string' },
} })
const { legacy } = values
const baseline = values.baseline === undefined ? undefined : JSON.parse(readFileSync(values.baseline, 'utf8'))
const ratio = Number(values.ratio ?? 1.15), budget = Number(values['budget-us'] ?? Infinity)
const positive = x => Number.isFinite(x) && x > 0
assert.ok(positive(ratio) && (values.ratio === undefined || baseline), '--ratio requires a positive factor and --baseline')
assert.ok(values['budget-us'] === undefined || positive(budget), '--budget-us requires a positive number')
assert.ok(process.threadCpuUsage, 'Use a Node build with process.threadCpuUsage()')

const rate = 48000, frames = 128, blocksPerSecond = rate / frames, overlap = blocksPerSecond * .2
const format = { version: 1, rate, frames, passes: 6 }
if (values.baseline !== undefined) assert.deepEqual(baseline?.format, format, 'Incompatible baseline')
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export { tankSource } from './packages/waterfall-core/src/sim/vintage-room-processor'
      export { reverbPresets } from './packages/waterfall-core/src/sim/reverb-design'
      export { valveTable } from './packages/waterfall-core/src/audio/quad-valve'`,
  },
  bundle: true, minify: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const spring = m.reverbPresets['Spring runoff'], plate = m.reverbPresets['Steel mist']
assert.ok(spring.audioTankModel === 3 && plate.audioTankModel === 2 && spring.audioTankValve && plate.audioTankValve)
const source = m.tankSource(), filter = m.valveTable(rate)
assert.ok(legacy || source.includes('retire'), 'Use --legacy with worklets predating retirement')
let Processor
class Worklet {
  port = { postMessage: data => { this.meter = ArrayBuffer.isView(data) ? data : data.values } }
}
// The tank advances on samples. The wrapper passes currentTime through unused.
compileFunction(source, ['registerProcessor', 'AudioWorkletProcessor', 'sampleRate', 'currentTime'])(
  (_, type) => { Processor = type }, Worklet, rate, 0,
)

// Give each return independent stereo tones with repeating broadband transients.
const inputs = Array.from({ length: 4 }, (_, voice) => {
  let seed = voice + 42
  const ears = [0, 1].map(ear => Float32Array.from({ length: (blocksPerSecond + overlap) * frames }, (_, i) => {
    const t = i / rate, p = 2 * Math.PI * t
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return .12 * Math.sin(p * (113 + voice * 57 + ear * 13)) + .05 * Math.cos(p * (851 + voice * 129 - ear * 113))
      + .16 * Math.exp(-28 * (t % .125)) * (seed / 2147483648 - 1)
  }))
  return Array.from({ length: blocksPerSecond + overlap }, (_, i) =>
    [ears.map(ear => ear.subarray(i * frames, (i + 1) * frames))])
})
function clock() {
  const t = process.threadCpuUsage()
  return t.user + t.system
}
const samples = new Map()
function measure(name, voices, first, length) {
  if (!samples.has(name)) samples.set(name, { times: [], faults: 0, peak: 0 })
  const row = samples.get(name)
  for (const v of voices) v.peak = 0
  for (let i = first; i < first + length; i++) {
    const start = clock()
    for (const v of voices) v.open = v.unit.process(v.input[i], v.output)
    row.times.push(clock() - start)
    // Scan and request meters outside the timed section.
    for (const v of voices) {
      assert.ok(v.open, name)
      for (const ear of v.output[0]) for (const x of ear) v.peak = Math.max(v.peak, Math.abs(x))
    }
  }
  for (const v of voices) {
    assert.ok(v.peak > 0 && v.peak <= 1.25, `${name} silent or invalid output`)
    row.peak = Math.max(row.peak, v.peak)
    v.unit.port.onmessage({ data: 'read' })
    const faults = v.unit.meter[1]
    row.faults += faults - v.faults
    v.faults = faults
  }
}
function trial(n, valve) {
  const open = preset => Array.from({ length: n }, (_, i) => {
    const processorOptions = { ...preset, extraOversampling: true, filter }
    if (!valve) processorOptions.audioTankValve = 0
    const unit = new Processor({ processorOptions })
    return { unit, input: inputs[i], output: [[new Float32Array(frames), new Float32Array(frames)]], faults: 0 }
  })
  const name = n + (valve ? '-valve' : '-clean')
  const springs = open(spring)
  measure(`${name}-steady`, springs, 0, blocksPerSecond)
  const plates = open(plate)
  if (!legacy) for (const v of springs) v.unit.port.onmessage({ data: 'retire' })
  // Both sets run for the full 200 ms before the graph closes the old ports.
  measure(`${name}-switch`, springs.concat(plates), blocksPerSecond, overlap)
  for (const v of [...springs, ...plates]) v.unit.port.onmessage({ data: 'close' })
}
for (const valve of [false, true]) trial(1, valve)
samples.clear()
// Alternate directions so late warmup and clock changes are shared.
for (let pass = 0; pass < format.passes; pass++) {
  const order = pass % 2 ? [4, 2, 1] : [1, 2, 4]
  for (const n of order) for (const valve of [false, true]) trial(n, valve)
}

const results = {}, failures = []
for (const [name, { times, faults, peak }] of samples) {
  times.sort((a, b) => a - b)
  const meanUs = times.reduce((sum, x) => sum + x, 0) / times.length
  const p95Us = times[Math.ceil(.95 * times.length) - 1]
  // Report brief spikes as well, including the start of the input fade.
  // Keep the hard gates on sustained cost and the less noisy 95th percentile.
  results[name] = {
    blocks: times.length, meanUs, p95Us, p99Us: times[Math.ceil(.99 * times.length) - 1], maxUs: times.at(-1),
    cpuMsPerSecond: meanUs * blocksPerSecond / 1000, faults, peak,
  }
  if (faults !== 0) failures.push(`${name} valve faults ${faults}`)
  for (const [metric, measured] of Object.entries({ meanUs, p95Us })) {
    let limit = budget
    if (baseline) {
      const prior = baseline.results?.[name]
      assert.ok(prior?.blocks === times.length && prior.faults === 0 && positive(prior[metric]), `Invalid baseline for ${name}`)
      limit = Math.min(limit, ratio * prior[metric])
    }
    if (measured > limit) failures.push(`${name} ${metric} ${measured.toFixed(1)} > ${limit.toFixed(1)}`)
  }
}
console.log(JSON.stringify({ format, node: process.version, legacy, results, failures }, null, 2))
if (failures.length) process.exitCode = 1
