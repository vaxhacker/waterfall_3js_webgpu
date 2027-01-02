// Run from the repository root only when a local test slot is available.
// Compare the generated worklet with and without the optional module.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { compileFunction } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { vintageSource } from './src/sim/vintage-kernel'
    export { vintagePlan } from './src/sim/vintage-filter'
    export { starting, vintageUnits } from './src/sim/vintage-design'
    export { prepareVintageBlock } from './src/audio/vintage-block'
  ` },
  bundle: true, minify: true, write: false, target: 'es2022', format: 'esm',
})
const { vintageSource, vintagePlan, vintageUnits, starting, prepareVintageBlock } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const module = await prepareVintageBlock()
assert.ok(module, 'Missing EQ+ SIMD module')
const rate = 48000
const size = 128
const blocks = 64
const repeats = 9
const inputs = Array.from({ length: blocks }, (_, block) =>
  [440, 1550].map(hz => Float32Array.from({ length: size }, (_, i) => {
    const t = (block * size + i) / rate
    return 0.1 * Math.sin(2 * Math.PI * hz * t) + 0.07 * Math.sin(2 * Math.PI * 60 * t)
  })))
const output = () => [new Float32Array(size), new Float32Array(size)]
function plan(id, values) {
  const unit = vintageUnits.find(u => u.id === id)
  return vintagePlan({ id, on: true, values: { ...starting(unit), ...unit.example, ...values } }, rate)
}

// Count successful calls separately from timing. Passing a module through
// processorOptions alone cannot prove the worklet uses it.
let calls = 0
let instances = 0
class CountedInstance {
  constructor(...args) {
    instances++
    const { exports } = new WebAssembly.Instance(...args)
    this.exports = { ...exports, process: n => {
      calls++
      return exports.process(n)
    } }
  }
}
function register(instance = WebAssembly.Instance) {
  let Processor
  class Base { port = {} }
  const install = compileFunction(vintageSource(), ['sampleRate', 'AudioWorkletProcessor', 'registerProcessor', 'WebAssembly', 'currentTime'])
  install(rate, Base, (_name, type) => { Processor = type },
    { Module: WebAssembly.Module, Memory: WebAssembly.Memory, Instance: instance }, 0)
  return Processor
}
const counted = register(CountedInstance)
const normal = register()
function create(Processor, plan, accelerated) {
  const processorOptions = { plan, loudness: 1, ...(accelerated && { vintageModule: module }) }
  return new Processor({ processorOptions: structuredClone(processorOptions) })
}

const clear = plan('console', { color: 0, hp: 0 })
const changed = plan('console', { color: 0, hp: 0, b: 8, c: -4, bQ: 2 })
const valve = plan('programEx', { color: 5, oversample: 4 })
assert.equal(clear.sections.length, 4)
const switcher = create(counted, valve, true)
assert.equal(instances, 0, 'a valve board must not reserve a cascade memory')
for (const next of [clear, changed, valve, clear]) {
  switcher.port.onmessage({ data: { plan: next } })
  for (let i = 0; i < 10; i++) switcher.process([inputs[i]], [output()])
  assert.equal(instances, 1, 'switching back to the clean board must reuse its memory')
}
calls = 0
const js = create(counted, clear, false)
const simd = create(counted, clear, true)
for (let i = 0; i < 96; i++) {
  if (i % 12 === 0) {
    const next = [clear, changed, valve, clear][i / 12 % 4]
    for (const dsp of [js, simd]) dsp.port.onmessage({ data: { plan: next } })
  }
  const input = inputs[i % blocks]
  const channels = i % 7 === 0 ? [] : i % 5 === 0 ? [input[0]] : input
  const n = i % 4 === 0 ? 97 : size
  const run = dsp => {
    const result = [new Float32Array(n), new Float32Array(n)]
    dsp.process([channels], [result])
    return result
  }
  assert.deepEqual(run(simd), run(js), 'EQ+ output differs on block ' + i)
}
assert.ok(calls > 0, 'No EQ+ SIMD calls reached the worklet')
console.log('Crossfade, mono and disconnected input parity passed. SIMD calls:', calls)

function measure(label, first, second) {
  const results = [false, true].map(accelerated => {
    const dsp = create(normal, first, accelerated)
    return { dsp, result: inputs.map(output), times: [], hash: createHash('sha256') }
  })
  for (let round = -2; round < repeats; round++) {
    for (let i = 0; i < 2; i++) {
      const { dsp, result, times, hash } = results[(round + i) & 1]
      const start = performance.now()
      for (let k = 0; k < blocks; k++) {
        if (second && k % 8 === 0) dsp.port.onmessage({ data: { plan: k % 16 ? first : second } })
        dsp.process([inputs[k]], [result[k]])
      }
      const elapsed = (performance.now() - start) * 1000 / blocks
      if (round < 0) continue
      times.push(elapsed)
      for (const channels of result) for (const channel of channels) hash.update(channel)
    }
  }
  const hashes = results.map(r => r.hash.digest('hex'))
  assert.equal(hashes[0], hashes[1], label + ' PCM differs')
  const medians = results.map(r => r.times.sort((a, b) => a - b)[Math.floor(repeats / 2)])
  console.log(label, { scalarUs: medians[0], simdUs: medians[1], pcm: hashes[0] })
}

measure('Tracking Four clear', clear)
measure('Tracking Four edits', clear, changed)
measure('Tracking Four circuit 2x', plan('console', { color: 5, oversample: 2 }))
measure('Spillway EX valve 2x', plan('programEx', { color: 5, oversample: 2 }))
measure('Spillway EX valve 4x', valve)
