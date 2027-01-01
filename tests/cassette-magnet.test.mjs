import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { audioStimuli } from './audio-stimuli.mjs'
import { flat, m } from './tape-bench.mjs'

const { outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/src/audio/cassette-block.ts'], bundle: true, minify: true,
  write: false, format: 'iife', globalName: 'cassette', target: 'es2022',
})
// Keep this DSP comparison independent of the host's live activation deadline.
const host = runInNewContext(outputFiles[0].text + '\ncassette', { WebAssembly, atob })
const modules = await host.prepareCassette()
assert.ok(modules?.packet4 instanceof WebAssembly.Module && modules.packet8 instanceof WebAssembly.Module)
const { cassetteKernel, cassetteModel } = m.tapeParts

// Interrupt two stock changes and let the third finish mid-packet. Include
// a change of encoder and channel mode and a longer-than-quantum offline call.
function render(kernel, rate, mastering, programs) {
  const [l, r] = audioStimuli(rate, 8192)
  l[806] = NaN
  r[1048] = Infinity
  const x = new Float32Array(l.length), y = new Float32Array(l.length)
  const trace = new Float32Array(l.length * 2), flux = new Float32Array(trace.length)
  const deck = kernel(rate, cassetteModel(), false, 2843, mastering, trace, programs)
  const settings = { ...flat, Machine: 8, ShellStock: 3, ShellRate: +mastering,
    ShellEncode: 1, ShellMemory: 45, ShellBed: 2, ShellDrop: 90, Bias: -22 }
  let start = 0
  for (const [end, patch] of [
    [257, {}],
    [601, { ShellStock: 1, Record: 7, Bias: 13, ShellHx: 90 }],
    [825, { ShellStock: 5, ShellEncode: 2, Bias: -37 }],
    [995, { Record: 9 }],
    [4400, { Machine: 12, ShellStock: 4, ShellEncode: 3, ShellMemory: 75 }],
    [4401, { Machine: 9, ShellStock: 0 }],
    [l.length, { ShellStock: 6, ShellMemory: 2, Bias: -2 }],
  ]) {
    Object.assign(settings, patch)
    deck.process(settings, l.subarray(start, end), r.subarray(start, end),
      x.subarray(start, end), y.subarray(start, end))
    flux.set(trace.subarray(0, (end - start) * 2), start * 2)
    start = end
  }
  assert.ok(x.some(v => Math.abs(v) > .001) && x.every(Number.isFinite) && y.every(Number.isFinite))
  return { samples: [x, y, flux], accelerated: deck.accelerated }
}

for (const mastering of [false, true]) {
  const factor = mastering ? 8 : 4
  test('cassette ' + factor + 'x packet matches reference through edits and stops on traps or invalid output', () => {
    const rate = mastering ? 96000 : 44100
    const expected = render(cassetteKernel, rate, mastering)
    assert.equal(expected.accelerated, false)
    for (const fault of ['none', 'trap', 'nonfinite', 'short']) {
      const calls = []
      const backend = Object.create(WebAssembly)
      // Exercise the shipped binary including its checkpoint and trap after
      // it updates both channels. No test hook is needed in the worklet.
      backend.Instance = class {
        constructor(module) {
          const { run, memory } = new WebAssembly.Instance(module).exports
          this.exports = { memory, run(n, m, u, b, trap) {
            calls.push([module, n, b])
            const fail = calls.length === 13
            // A short run still takes a real checkpoint, but leaves the last
            // pair of slots untouched. Prior results must never reach the head.
            run(fail && fault === 'short' ? n - 1 : n, m, u, b, fail && fault === 'trap' ? 1 : trap)
            if (fail && fault === 'nonfinite') new Float64Array(memory.buffer, 50176)[2 * n - 1] = NaN
          } }
        }
      }
      const kernel = runInNewContext('(' + cassetteKernel.toString() + ')', { WebAssembly: backend })
      if (fault !== 'none') {
        assert.throws(() => render(kernel, rate, mastering, modules), /unreachable|Incomplete cassette packet/)
        assert.equal(calls.length, 13)
        continue
      }
      const result = render(kernel, rate, mastering, modules)
      assert.equal(result.accelerated, fault === 'none')
      assert.equal(calls[0][0], mastering ? modules.packet8 : modules.packet4)
      assert.deepEqual(calls.slice(0, 4).map(([, n, b]) => [n, b]), [[128, -1], [128, -1], [1, -1], [128, -2]])
      assert.deepEqual(result.samples, expected.samples, fault)
    }
  })
}

test('incompatible cassette modules fail before recording', () => {
  const empty = new WebAssembly.Module(Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0))
  assert.throws(() => render(cassetteKernel, 48000, false, { packet4: empty, packet8: empty }), /Invalid cassette/)
})

test('two strips can share a module while recording different stock and levels', () => {
  const rate = 48000
  const [l, r] = audioStimuli(rate, 2048)
  const strips = [0, 4].map(stock => {
    const create = programs => cassetteKernel(rate, cassetteModel(), true, 189 + stock, false, undefined, programs)
    return {
      settings: { ...flat, Machine: 7, ShellStock: stock, Record: 2 * stock, ShellMemory: 78 },
      actual: create(modules), reference: create(),
    }
  })
  for (let i = 0; i < l.length; i += 128) {
    for (const { settings, actual, reference } of strips) {
      const process = deck => {
        const x = new Float32Array(128), y = new Float32Array(128)
        deck.process(settings, l.subarray(i, i + 128), r.subarray(i, i + 128), x, y)
        return [x, y]
      }
      assert.deepEqual(process(actual), process(reference))
      assert.equal(actual.accelerated, true)
    }
  }
})

test('borrowed print-through rings stay silent until their own first turn', () => {
  const rate = 48000, n = 36864
  const settings = { ...flat, Machine: 7, ShellSpeed: 2, ShellPack: 0 }
  const input = new Float32Array(n)
  input[0] = 1
  const rings = [1, -1].map(v => new Float32Array(Math.ceil(rate * 6.61) + 2).fill(v))
  function record(wraps, print) {
    const deck = cassetteKernel(rate, cassetteModel(), false, 83, false, undefined, modules, wraps)
    const x = new Float32Array(n), y = new Float32Array(n)
    deck.process({ ...settings, ShellPrint: print }, input, input, x, y)
    return [x, y]
  }
  const fresh = record(undefined, -18)
  assert.deepEqual(record(rings, -18), fresh)
  assert.notDeepEqual(record(undefined, -80), fresh)
  assert.equal(rings[0].at(-1), 1)
  assert.notEqual(rings[0][0], 1)
})

test('serialized Tape switches programs at the AudioParam frame and keeps the meter port alive', () => {
  const calls = [], reports = []
  const wasm = Object.create(WebAssembly)
  wasm.Instance = class {
    constructor(module) {
      const { memory, run } = new WebAssembly.Instance(module).exports
      this.exports = { memory, run(n, m, u, b, trap) {
        calls.push(module)
        run(n, m, u, b, trap)
      } }
    }
  }
  let Processor
  const scope = {
    sampleRate: 48000, currentFrame: 0, WebAssembly: wasm,
    AudioWorkletProcessor: class { port = { postMessage: message => reports.push(message) } },
    registerProcessor(name, ctor) { Processor = ctor },
  }
  runInNewContext(m.tapeSource(), scope)
  const options = { insert: true, seed: 10493, stripSeed: 21, live: true, cassetteQuality: 4 }
  const live = new Processor({ processorOptions: { ...options, ...modules } })
  const plain = new Processor({ processorOptions: options })
  const [l, r] = audioStimuli(48000, 2048).map(side => side.subarray(0, 128))
  const process = (worker, params) => {
    const out = [new Float32Array(128), new Float32Array(128)]
    assert.ok(worker.process([[l, r]], [out], params))
    return out
  }
  live.port.onmessage({ data: 'watch' })
  for (const [Machine, ShellRate] of [[8, 0], [8, 0], [8, 1], [1, 0], [10, 0]]) {
    const settings = { ...flat, Mix: 100, Machine, ShellRate }
    const params = Object.fromEntries(Processor.parameterDescriptors.map(({ name }) => [name, Float32Array.of(settings[name])]))
    // Request preparation before the automated rate actually changes.
    if (Machine === 10) live.port.onmessage({ data: 'prime4' })
    for (let i = 0; i < 8; i++) {
      assert.deepEqual(process(live, params), process(plain, params))
      if (!calls.length) assert.fail('Expected Wasm in the first cassette block')
      if (calls.length === 1) live.port.onmessage({ data: 'prime8' })
    }
  }
  assert.equal(calls.length, 32)
  for (const [i, module] of calls.entries()) assert.equal(module, i >= 16 && i < 24 ? modules.packet8 : modules.packet4)
  assert.ok(reports.some(entry => entry.inputL > 0))
  live.port.onmessage({ data: 'close' })
  assert.equal(live.process([], [], {}), false)
})
