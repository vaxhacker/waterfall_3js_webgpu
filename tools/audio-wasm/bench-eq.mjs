// From any checkout root, run node /path/to/tools/audio-wasm/bench-eq.mjs.
// The current directory supplies the EQ. Use --js to withhold Wasm modules.
// Measure worklet rendering separately from plotting and automation edits.
import assert from 'node:assert/strict'
import { resolveObjectURL } from 'node:buffer'
import { createHash } from 'node:crypto'
import { compileFunction } from 'node:vm'
import { build } from 'esbuild'

const js = process.argv[2] === '--js'
assert.equal(process.argv.length, js ? 3 : 2, 'Usage: node tools/audio-wasm/bench-eq.mjs [--js]')
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { bands, eqPlan, filterChoices, outputEQDefaults } from '@waterfallsim/sdk/audio/eq/bands'
    export { movingPath, readyToMove, bandTable } from '@waterfallsim/sdk/audio/eq/moving-path'
    export { stereoSpectrum } from './packages/waterfall-core/src/sim/audio-nodes'
    export { prepareFourier } from './packages/waterfall-core/src/audio/fourier'
  ` },
  bundle: true, minify: true, write: false, target: 'es2022', format: 'esm',
})
const { bands, eqPlan, filterChoices, outputEQDefaults, movingPath, readyToMove, bandTable, stereoSpectrum, prepareFourier } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

// Use the shipped registration code and real node options. Keep the DSP in
// the same V8 realm as its buffers, without a VM proxy on every Math lookup.
const rate = 48000, frames = 128, processors = new Map()
class Processor {
  port = { postMessage(data) { assert.notEqual(data, 'failed') } }
}
const context = {
  sampleRate: rate,
  audioWorklet: {
    async addModule(url) {
      const source = await resolveObjectURL(url).text()
      const install = compileFunction(source, ['sampleRate', 'AudioWorkletProcessor', 'registerProcessor'])
      install(rate, Processor, (name, type) => processors.set(name, type))
    },
  },
}
globalThis.AudioWorkletNode = class {
  port = {}
  connect(to) { return to }
  constructor(_ctx, name, options) {
    const copy = structuredClone(options)
    const params = copy.processorOptions
    const modules = Object.keys(params).filter(key => params[key] instanceof WebAssembly.Module)
    if (js) for (const key of modules) delete params[key]
    this.module = !js && modules.length > 0
    this.processor = new (processors.get(name))(copy)
  }
}

const blocks = 64, warm = 2, repeats = 7
let seed = 101
const inputs = Array.from({ length: blocks * (warm + repeats) }, (_, b) => [[0, 1].map(channel =>
  Float32Array.from({ length: frames }, (_, i) => {
    const time = (b * frames + i) / rate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return (.24 + .16 * Math.sin(35 * time + channel)) *
      (seed / 2 ** 32 - .5 + .4 * Math.sin(2 * Math.PI * (channel ? 740 : 110) * time))
  }))])
const outputs = Array.from({ length: blocks }, () => [[new Float32Array(frames), new Float32Array(frames)]])

async function bench(label, { count = 8, split = false, steep = false, spectral = false, rest = false } = {}) {
  const settings = { ...outputEQDefaults, audioEqMode: split ? 2 : 0, audioEqEngine: 1 }
  for (const prefix of split ? ['audioEq', 'audioEqSide'] : ['audioEq']) {
    for (const { id } of bands.slice(0, count)) {
      const key = prefix + id
      settings[key + 'On'] = 1
      settings[key + 'Range'] = -12
      settings[key + 'Threshold'] = rest ? 0 : -48
      settings[key + 'Spectral'] = Number(spectral)
      if (steep) settings[key + 'Type'] = filterChoices.findIndex(([name]) => name === 'Bell · 96 dB/oct')
    }
  }
  const setup = performance.now()
  const plan = eqPlan('audio', settings)
  await readyToMove(context, () => [plan])
  const { output, frames: delay } = movingPath({ context, connect() {} }, plan)
  const { processor } = output, ready = performance.now()
  const times = [], hash = createHash('sha256')
  let at = 0, worst = 0
  processor.process(inputs[at++], outputs[0])
  const first = performance.now() - ready
  for (let batch = 0; batch < warm + repeats; batch++) {
    const start = performance.now()
    for (let i = batch ? 0 : 1; i < blocks; i++) processor.process(inputs[at++], outputs[i])
    const elapsed = performance.now() - start
    if (batch < warm) continue
    times.push(elapsed / blocks)
    for (const [channels] of outputs) for (const channel of channels) {
      assert.ok(channel.every(Number.isFinite))
      hash.update(channel)
    }
  }
  // A disabled path can be deceptively fast. Compare to the same dry block
  // with the worklet's declared latency, including the spectral delay.
  const dry = inputs[at - 1 - delay / frames][0]
  for (const [ear, channel] of outputs.at(-1)[0].entries()) {
    assert.ok(channel.some(x => x !== 0))
    assert.equal(channel.some((x, n) => x !== dry[ear][n]), !rest, label)
  }
  const median = times.sort((a, b) => a - b)[Math.floor(repeats / 2)]
  // Profile individual calls separately to avoid timing overhead in the
  // batch measurements. Wall time includes OS and runtime interruptions.
  for (const block of inputs) {
    const start = performance.now()
    processor.process(block, outputs[0])
    worst = Math.max(worst, performance.now() - start)
  }
  const us = ms => (ms * 1000).toFixed(2).padStart(10)
  console.log(label.padEnd(26), output.module ? 'yes' : 'no ', us(median), hash.digest('hex').slice(0, 16),
    us(ready - setup), us(first), us(worst))
}

console.log(process.version, rate, 'Hz, stereo,', frames, 'frames, median over', repeats, 'batches of', blocks)
console.log('Worklet                   Wasm sent   µs/block   PCM checksum      setup µs   first µs   worst µs')
await bench('Linked ×1', { count: 1 })
await bench('Linked ×8')
await bench('Linked ×8, 96 dB/oct', { steep: true })
await bench('Left/right ×8 per lane', { split: true })
await bench('Linked ×8, below threshold', { rest: true })
await bench('Spectral ×8', { spectral: true })

function edits(label, count, update) {
  const times = [], hash = createHash('sha256')
  for (let batch = 0; batch < warm + repeats; batch++) {
    let last
    const start = performance.now()
    for (let i = 0; i < count; i++) last = update(i)
    if (batch < warm) continue
    times.push((performance.now() - start) * 1000 / count)
    hash.update(ArrayBuffer.isView(last) ? last : JSON.stringify(last))
  }
  const median = times.sort((a, b) => a - b)[Math.floor(repeats / 2)]
  console.log(label.padEnd(35), median.toFixed(2).padStart(10), hash.digest('hex').slice(0, 16))
}

console.log('Main thread                         µs/update   Last result per batch')
// A fresh stereo frame on each read. Sample all columns outside the timer.
const plot = stereoSpectrum(rate, 8192), bins = new Float32Array(512)
const [left, right] = [0, 1].map(ear => Float32Array.from({ length: 8192 },
  (_, i) => inputs[Math.floor(i / frames)][0][ear][i % frames]))
if (!js) {
  plot(left, right, bins)
  await prepareFourier()
}
edits('Stereo spectrum 8192 → 512', 90, i => {
  left[4096] = i * .001
  plot(left, right, bins)
  return bins
})
assert.ok(bins.some(x => x > 0))
const settings = { ...outputEQDefaults }
for (const { id } of bands) {
  for (const prefix of ['audioEq', 'audioEqSide']) {
    settings[prefix + id + 'On'] = 1
    settings[prefix + id + 'Gain'] = 5
  }
}
for (const mode of [0, 2]) {
  settings.audioEqMode = mode
  edits(mode ? 'Left/right plan ×8 per lane' : 'Linked plan ×8', 2000, i => {
    settings.audioEqCGain = 1 + i % 9
    return eqPlan('audio', settings)
  })
}
settings.audioEqCRange = -12
settings.audioEqMode = 0
settings.audioEqCType = filterChoices.findIndex(([name]) => name === 'Bell · 96 dB/oct')
for (const engine of [1, 5]) {
  settings.audioEqEngine = engine
  const plan = eqPlan('audio', settings), band = plan.lanes[0].moving[0]
  edits('96 dB/oct table, engine ' + engine, engine === 1 ? 20 : 3, i => {
    band.hz = 585 + i
    return bandTable(band, plan, rate, -12, 6).rows
  })
}
