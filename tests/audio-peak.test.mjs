import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const studio = JSON.parse(readFileSync('src/package.json', 'utf8'))
const alias = {
  '@waterfallsim/sdk/audio/module': resolve('src/sim/audio-module.ts'),
  '@waterfallsim/sdk/parameters/dials': resolve('src/sim/dials.ts'),
}
for (const [id, file] of Object.entries(studio.exports))
  if (typeof file === 'string') alias[studio.name + id.slice(1)] = resolve('src', file)
async function bundle(contents) {
  const { outputFiles } = await build({
    stdin: { resolveDir: resolve('examples/mixer'), contents }, alias, target: 'es2022',
    format: 'iife', globalName: 'four', bundle: true, minify: true, write: false,
  })
  return outputFiles[0].text
}
const page = await bundle(`
  export * from '@waterfallmusic/sdk/four-model'
  export * from '@waterfallmusic/sdk/four-engine'
  export * from '@waterfallmusic/sdk/four-audio'
  export { createPeakLimiter } from '@waterfallsim/studio/audio/peak-limiter'
`)
const worklet = await bundle("import '@waterfallmusic/sdk/four-worklet'")
const load = new Function('WebAssembly', 'AudioContext', 'AudioWorkletNode', 'document', 'AudioBuffer',
  page + '\nreturn four')
let compiling
const host = load({ compile(bytes) { compiling = WebAssembly.compile(bytes); return compiling } })
host.fourPeakModule()
const compiled = await compiling
const side = (n = 128) => new Float32Array(n)
const tape = Array.from({ length: 4 }, (_, k) =>
  Float32Array.from({ length: 12000 }, (_, i) => .41 * Math.sin(i * (.37 + .61 * k))))
const settings = { algorithm: 'Adaptive', gainDb: 3, ceilingDb: -1, kneeDb: 1,
  releaseMs: 160, holdMs: 13, factor: 4, bypass: false }

// Throw *after* writing the real kernel's history. A cold JS fallback loses
// the intersample peaks crossing this seam, even though all input looks safe.
function traced(failAt = Infinity, fault) {
  const stats = { calls: 0, memories: new Set() }
  const backend = Object.create(WebAssembly)
  backend.Instance = class {
    constructor(module) {
      const { memory, run } = new WebAssembly.Instance(module).exports
      stats.memories.add(memory)
      this.exports = { memory, run(n) {
        if (++stats.calls === failAt) {
          if (fault) return fault(run, memory, n)
          run(n)
          throw new WebAssembly.RuntimeError('lost after processing')
        }
        run(n)
      } }
    }
  }
  return { stats, backend }
}

test('Four compiles once on the page without delaying playback or requiring SIMD', async () => {
  assert.ok(compiled instanceof WebAssembly.Module)
  assert.equal(host.fourPeakModule(), compiled)
  assert.doesNotMatch(worklet, /AGFzbQEAAAABBQFgAX8AAwIBAAUEAQEBAQcQ/)
  let finish, attempts = 0
  const late = load({ compile() { attempts++; return new Promise(resolve => { finish = resolve }) } })
  assert.equal(late.fourPeakModule(), undefined)
  assert.equal(late.fourPeakModule(), undefined)
  finish(compiled)
  await Promise.resolve()
  assert.equal(late.fourPeakModule(), compiled)
  assert.equal(attempts, 1)
  for (const backend of [undefined, { compile: async () => { throw new Error('disabled') } }]) {
    const api = load(backend)
    assert.equal(api.fourPeakModule(), undefined)
    await Promise.resolve()
    assert.equal(api.fourPeakModule(), undefined)
  }
})

test('a refused module clone retries the stereo node with the original options', async () => {
  const attempts = []
  class AudioContext {
    audioWorklet = { addModule() {} }
    createGain() { return { gain: {}, connect() {}, disconnect() {} } }
    async resume() {}
    async close() {}
  }
  class AudioWorkletNode {
    port = { close() {} }
    constructor(_ctx, name, options) {
      assert.equal(name, 'waterfall-four')
      attempts.push(options)
      if (options.processorOptions) throw new DOMException('refused', 'DataCloneError')
    }
    connect() {}
    disconnect() {}
  }
  const api = load({ compile: async () => compiled }, AudioContext, AudioWorkletNode,
    { getElementById: () => ({ textContent: worklet }) })
  const audio = new api.FourAudio(Object.assign(new EventTarget(), { gain: 1 }))
  await audio.open(() => {}, () => {})
  audio.dispose()
  assert.equal(attempts.length, 2)
  assert.equal(attempts[0].processorOptions.peakModule, compiled)
  assert.deepEqual(attempts[1], { numberOfInputs: 0, outputChannelCount: [2] })
})

function compare(a, b, cfg, l, r) {
  const run = dsp => {
    const x = side(l.length), y = side(l.length)
    dsp.process(cfg, l, r, x, y)
    return [x, y, dsp.meter]
  }
  assert.deepEqual(run(a), run(b))
}

test('an impulse ending just before a trap retains the pending peak and gain reduction', () => {
  const { backend, stats } = traced(2)
  const plain = host.createPeakLimiter(48000)
  const fast = load(backend).createPeakLimiter(48000, true, .0015, undefined, compiled)
  const left = side()
  left[126] = left[127] = .96
  compare(plain, fast, settings, left, side())
  for (let q = 1; q < 9; q++) compare(plain, fast, settings, side(), side())
  assert.equal(stats.calls, 2)
})

test('Four replays short writes and invalid linked peaks before committing either ear', () => {
  for (const offset of [8192, 9216]) for (const value of [NaN, Infinity, 0, 'short']) {
    const { backend, stats } = traced(2, (run, memory, n) => {
      if (value === 'short') return run(n - 1)
      run(n)
      new Float64Array(memory.buffer, offset, n)[n - 1] = value
    })
    const plain = host.createPeakLimiter(48000)
    const fast = load(backend).createPeakLimiter(48000, true, .0015, undefined, compiled)
    const left = side(), right = side(73)
    left[126] = left[127] = .96
    // A silent tail tests stale output independently of the raw-sample floor.
    if (value !== 'short') right[72] = -1.6
    compare(plain, fast, settings, left, side())
    compare(plain, fast, settings, side(73), right)
    for (let q = 0; q < 6; q++) compare(plain, fast, settings, side(), side())
    assert.equal(stats.calls, 2)
  }
})

test('short tails, linked gain edits, silent blocks and each exit keep exact samples and meters', () => {
  for (const mode of ['simd', 'invalid', 'small', 'trap', 'wide', 'studio', 'long', 'mono']) {
    const { backend, stats } = traced(mode === 'trap' ? 42 : Infinity)
    const seconds = mode === 'small' ? .0004 : .0015
    const a = host.createPeakLimiter(48000, true, seconds)
    const b = load(backend).createPeakLimiter(48000, true, seconds, undefined, mode === 'invalid' ? {} : compiled)
    for (let q = 0; q < 65; q++) {
      const change = q === 41
      const cfg = { ...settings, gainDb: q * 7 % 37 - 11, bypass: q % 11 === 0, pre: q % 13 === 0 }
      if (change && mode === 'wide') cfg.factor = 8
      if (change && mode === 'studio') cfg.algorithm = 'Studio'
      const n = change && mode === 'long' ? 2048 : [1, 31, 95, 128, 63, 100, 96, 112][q % 8]
      const left = side(n).map((_, i) => 1.28 * Math.sin(i + q))
      const right = change && mode === 'mono' ? side(0) : left.map((_, i) => .8 * Math.cos(i - q))
      if (q % 7 === 0) left[0] = NaN
      if (q % 13 === 0) right[n - 1] = Infinity
      if (q > 46) { left.fill(0); right.fill(0) }
      compare(a, b, cfg, left, right)
    }
    assert.equal(stats.calls, { simd: 65, invalid: 0, small: 0, trap: 42 }[mode] ?? 41, mode)
  }
})

function processor(backend, module) {
  let Tape
  const messages = []
  const install = new Function('WebAssembly', 'AudioWorkletProcessor', 'registerProcessor', worklet)
  install(backend, class { port = { postMessage(m) { messages.push(m) } } }, (name, cls) => {
    assert.equal(name, 'waterfall-four')
    Tape = cls
  })
  const unit = new Tape({ processorOptions: { peakModule: structuredClone(module) } })
  const output = [side(), side()]
  return {
    send(data) { unit.port.onmessage({ data: structuredClone(data) }) },
    tick() {
      assert.equal(unit.process([], [output]), true)
      return [output, messages.splice(0)]
    },
  }
}

test('both Four worklet limiters own fresh histories on each tape, including after a trap', () => {
  const { backend, stats } = traced(41)
  const a = processor(undefined, undefined)
  const b = processor(backend, compiled)
  const send = data => { a.send(data); b.send(data) }
  for (const vintage of [false, true]) {
    const bank = host.makeBank(vintage)
    send({ data: tape, cfg: host.makeConfig(), bank, run: true, seek: 0 })
    let heard = false, reports = 0
    for (let q = 0; q < 64; q++) {
      if (q === 18) {
        bank[5].push = 21
        bank[5].algo = 'Classic'
        send({ bank, turn: 1 })
      }
      if (q === 42) send({ run: false, seek: 0, turn: 2 })
      if (q === 50) send({ run: true, turn: 3 })
      const ref = a.tick()
      assert.deepEqual(b.tick(), ref)
      if (ref[0][0].some(x => Math.abs(x) > .001)) heard = true
      reports += ref[1].length
    }
    assert.ok(heard && reports > 0)
  }
  assert.equal(stats.memories.size, 4)
  assert.equal(stats.calls, 21 + 64 + 2 * 64)
})

test('Four export uses both detectors and snapshots tape edits before yielding', async () => {
  class AudioBuffer {
    constructor({ length }) { this.channels = [side(length), side(length)] }
    getChannelData(k) { return this.channels[k] }
  }
  const { backend, stats } = traced()
  backend.compile = async () => compiled
  const fast = load(backend, undefined, undefined, undefined, AudioBuffer)
  const slow = load(undefined, undefined, undefined, undefined, AudioBuffer)
  fast.fourPeakModule()
  await Promise.resolve()
  const render = api => {
    const data = tape.map(x => x.slice(0, 4096))
    const result = api.renderFour(data, host.makeBank(true), host.makeConfig(), new AbortController().signal, () => {})
    for (const lane of data) lane.fill(0)
    return result
  }
  const expected = await render(slow)
  const actual = await render(fast)
  assert.ok(expected.channels[0].some(x => Math.abs(x) > .001))
  assert.deepEqual(actual.channels, expected.channels)
  assert.equal(stats.memories.size, 2)
  assert.ok(stats.calls > 64)
})
