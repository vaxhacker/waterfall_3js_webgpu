import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const studio = JSON.parse(readFileSync('src/package.json', 'utf8'))
const alias = {
  '@waterfallsim/sdk/audio/kernel': resolve('src/audio/kernel.ts'),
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
  export { musicOutput } from '@waterfallmusic/sdk/output'
  export * from '@waterfallmusic/sdk/four-audio'
  export { createPeakLimiter } from '@waterfallsim/studio/audio/peak-limiter'
`)
const worklet = await bundle("import '@waterfallmusic/sdk/four-worklet'")
const load = new Function('WebAssembly', 'AudioContext', 'AudioWorkletNode', 'document', 'AudioBuffer',
  page + '\nreturn four')
const host = load(WebAssembly)
const compiled = await host.fourPeakModule()
const side = (n = 128) => new Float32Array(n)
const tape = Array.from({ length: 4 }, (_, k) =>
  Float32Array.from({ length: 12000 }, (_, i) => .41 * Math.sin(i * (.37 + .61 * k))))
const settings = { algorithm: 'Adaptive', gainDb: 3, ceilingDb: -1, kneeDb: 1,
  releaseMs: 160, holdMs: 13, factor: 4, bypass: false }

// Fail after the kernel has advanced its private history. Even a retry
// with valid inputs cannot safely resume this instance after a trap.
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

test('Four waits for one shared module and rejects a missing or blocked SIMD compiler', async () => {
  assert.ok(compiled instanceof WebAssembly.Module)
  assert.equal(await host.fourPeakModule(), compiled)
  assert.doesNotMatch(worklet, /AGFzbQEAAAABBQFgAX8AAwIBAAUEAQEBAQcQ/)
  let finish, attempts = 0
  const late = load({ compile() { attempts++; return new Promise(resolve => { finish = resolve }) } })
  const one = late.fourPeakModule(), two = late.fourPeakModule()
  assert.equal(one, two)
  finish(compiled)
  assert.equal(await one, compiled)
  assert.equal(await late.fourPeakModule(), compiled)
  assert.equal(attempts, 1)
  for (const backend of [undefined, { compile: async () => { throw new Error('disabled') } }]) {
    const api = load(backend)
    await assert.rejects(api.fourPeakModule(), /Four SIMD limiter/)
    await assert.rejects(api.renderFour(tape, host.makeBank(true), host.makeConfig(),
      new AbortController().signal, () => {}), /Four SIMD limiter/)
  }
  assert.throws(() => new host.FourEngine(() => {}), /SIMD limiter/)
})

test('Four can explicitly retry a failed compile without replacing a healthy module', async () => {
  let attempts = 0
  const api = load({ compile: async () => {
    if (++attempts === 1) throw Error('temporarily blocked')
    return compiled
  } })
  const failed = api.fourPeakModule()
  await assert.rejects(failed, /compilation failed/)
  assert.equal(api.fourPeakModule(), failed)
  api.resetFourPeakFailure()
  assert.equal(await api.fourPeakModule(), compiled)
  api.resetFourPeakFailure()
  assert.equal(await api.fourPeakModule(), compiled)
  assert.equal(attempts, 2)
})

function opening(mode, backend = WebAssembly) {
  const attempts = [], faults = []
  let node, closed = 0
  class AudioContext extends EventTarget {
    audioWorklet = mode === 'missing' ? undefined : { addModule() {} }
    createGain() { return { gain: {}, connect() {}, disconnect() {} } }
    state = 'suspended'
    async resume() { this.state = 'running' }
    async suspend() { this.state = 'suspended' }
    async close() { this.state = 'closed'; closed++ }
    createScriptProcessor() { assert.fail('Four must never render on the UI thread') }
  }
  class AudioWorkletNode {
    port = { close() {} }
    constructor(_ctx, name, options) {
      assert.equal(name, 'waterfall-four')
      attempts.push(options)
      if (mode === 'clone') throw new DOMException('refused', 'DataCloneError')
      node = this
    }
    connect() {
      if (mode !== 'stalled') queueMicrotask(() => {
        this.port.onmessage({ data: mode === 'abi' ? { failure: 'Bad module' } : 'ready' })
      })
    }
    disconnect() {}
  }
  const api = load(backend, AudioContext, AudioWorkletNode, {
    getElementById: () => mode === 'source' ? null : { textContent: worklet },
  })
  const audio = new api.FourAudio(Object.assign(new EventTarget(), { gain: 1 }))
  return {
    ready: audio.open(() => {}, reason => faults.push(reason)), attempts, faults, audio,
    switchSpeaker: () => api.musicOutput.set({ speaker: { id: 'missing', label: 'Missing' } }),
    get node() { return node }, get closed() { return closed },
  }
}

test('Four does not retry without SIMD, run on the UI thread or ignore startup faults', async () => {
  for (const [mode, reason] of [['missing', /AudioWorklet/], ['source', /AudioWorklet/],
    ['abi', /Bad module/], ['clone', /setup failed/]]) {
    const trial = opening(mode)
    await assert.rejects(trial.ready, reason)
    assert.equal(trial.closed, 1)
    assert.equal(trial.attempts.length, mode === 'missing' || mode === 'source' ? 0 : 1)
    if (trial.attempts.length) assert.ok(trial.attempts[0].processorOptions.peakModule instanceof WebAssembly.Module)
  }
})

test('Four waits for a ready worklet, then closes and reports a runtime fault exactly once', async () => {
  let finish
  const trial = opening('ok', { compile: () => new Promise(resolve => { finish = resolve }) })
  await Promise.resolve()
  assert.equal(trial.attempts.length, 0)
  finish(compiled)
  await trial.ready
  const node = trial.node
  assert.equal(trial.attempts[0].processorOptions.peakModule, compiled)
  node.port.onmessage({ data: { failure: 'SIMD trap' } })
  assert.deepEqual(trial.faults, ['SIMD trap'])
  assert.equal(trial.closed, 1)
  assert.equal(node.onprocessorerror, null)
  assert.equal(node.port.onmessage, null)
})

test('Four stops on a refused strip command without silently opening another processor', async () => {
  const trial = opening('ok')
  await trial.ready
  const stale = trial.node.port.onmessage
  trial.node.port.postMessage = () => { throw new DOMException('refused', 'DataCloneError') }
  trial.audio.send({ strip: { index: 0, settings: host.makeBank(false)[0] } })
  trial.audio.send({ run: true })
  stale({ data: 'ready' })
  assert.equal(trial.closed, 1)
  assert.equal(trial.attempts.length, 1)
  assert.equal(trial.faults.length, 1)
  assert.match(trial.faults[0], /send the tape command.*DataCloneError/)
})

test('Four retires an unavailable speaker during both startup and active playback', async () => {
  for (const mode of ['stalled', 'ok']) {
    const trial = opening(mode, { compile: async () => compiled })
    if (mode === 'ok') await trial.ready
    else await new Promise(resolve => setImmediate(resolve))
    assert.ok(trial.node)
    trial.switchSpeaker()
    if (mode === 'stalled') {
      await assert.rejects(trial.ready, /selected speaker is unavailable/)
      assert.deepEqual(trial.faults, [])
    } else {
      await new Promise(resolve => setImmediate(resolve))
      assert.equal(trial.faults.length, 1)
      assert.match(trial.faults[0], /selected speaker is unavailable/)
    }
    assert.equal(trial.closed, 1)
    assert.equal(trial.node.port.onmessage, null)
    assert.equal(trial.node.onprocessorerror, null)
  }
})

test('Four rejects a stalled worklet before accepting any command', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const trial = opening('stalled', { compile: async () => compiled })
  await new Promise(resolve => setImmediate(resolve))
  assert.ok(trial.node)
  t.mock.timers.tick(30_000)
  await assert.rejects(trial.ready, /timed out/)
  assert.equal(trial.closed, 1)
})

function compare(a, b, cfg, l, r) {
  const run = dsp => {
    const x = side(l.length), y = side(l.length)
    dsp.process(cfg, l, r, x, y)
    return [x, y, dsp.meter]
  }
  assert.deepEqual(run(a), run(b))
}

test('a trap after an impulse ends this detector without replaying or committing either output', () => {
  const { backend, stats } = traced(2)
  const plain = host.createPeakLimiter(48000)
  const fast = load(backend).createPeakLimiter(48000, true, .0015, undefined, compiled)
  const left = side()
  left[126] = left[127] = .96
  compare(plain, fast, settings, left, side())
  const x = side().fill(.5), y = side().fill(-.5)
  for (let q = 1; q < 9; q++)
    assert.throws(() => fast.process(settings, side(), side(), x, y), /SIMD limiter stopped/)
  assert.ok(x.every(v => v === .5) && y.every(v => v === -.5))
  assert.equal(stats.calls, 2)
})

test('Four rejects short writes and invalid linked peaks before committing either ear', () => {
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
    assert.throws(() => fast.process(settings, side(73), right, side(73), side(73)), /incomplete peaks/)
    assert.throws(() => fast.process(settings, side(), side(), side(), side()), /incomplete peaks/)
    assert.equal(stats.calls, 2)
  }
})

test('valid tails and edits keep exact samples and incompatible layouts stop before changing engines', () => {
  for (const mode of ['simd', 'invalid', 'small', 'trap', 'wide', 'studio', 'long', 'mono']) {
    const { backend, stats } = traced(mode === 'trap' ? 42 : Infinity)
    const seconds = mode === 'small' ? .0004 : .0015
    const a = host.createPeakLimiter(48000, true, seconds)
    const make = () => load(backend).createPeakLimiter(48000, true, seconds, undefined, mode === 'invalid' ? {} : compiled)
    if (mode === 'small' || mode === 'invalid') {
      assert.throws(make, mode === 'small' ? /tap filters/ : TypeError)
      continue
    }
    const b = make()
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
      if (change && mode !== 'simd') {
        assert.throws(() => b.process(cfg, left, right, side(n), side(n)), /SIMD limiter/)
        break
      }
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
    unit, messages,
    send(data) { unit.port.onmessage({ data: structuredClone(data) }) },
    tick() {
      assert.equal(unit.process([], [output]), true)
      return [output, messages.splice(0)]
    },
  }
}

test('Four worklet stops both ears on errors, including a fault in either detector', () => {
  const missing = processor(WebAssembly, undefined)
  assert.match(missing.messages[0].failure, /SIMD/)
  assert.equal(missing.unit.process([], [[side(), side()]]), false)
  for (const failAt of [1, 2]) {
    const { backend, stats } = traced(failAt)
    const live = processor(backend, compiled)
    assert.deepEqual(live.messages.splice(0), ['ready'])
    live.send({ data: tape, cfg: host.makeConfig(), bank: host.makeBank(true), run: true })
    const pair = [side().fill(1), side().fill(-1)]
    assert.equal(live.unit.process([], [pair]), false)
    assert.ok(pair.every(row => row.every(x => x === 0)))
    assert.equal(live.unit.process([], [pair]), false)
    assert.equal(stats.calls, failAt)
    assert.equal(live.messages.length, 1)
    assert.match(live.messages[0].failure, /SIMD limiter stopped/)
  }
  const short = processor(WebAssembly, compiled)
  assert.equal(short.unit.process([], [[side(64), side(64)]]), false)
  assert.match(short.messages.at(-1).failure, /128 frames/)
})

test('both Four worklet limiters own fresh histories on each tape', () => {
  const { backend, stats } = traced()
  const a = processor(WebAssembly, compiled)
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
  assert.equal(stats.calls, 2 * 2 * 64)
})

test('Four export uses both detectors and snapshots tape edits before yielding', async () => {
  class AudioBuffer {
    constructor({ length }) { this.channels = [side(length), side(length)] }
    getChannelData(k) { return this.channels[k] }
  }
  const { backend, stats } = traced()
  backend.compile = async () => compiled
  const fast = load(backend, undefined, undefined, undefined, AudioBuffer)
  const reference = load(WebAssembly, undefined, undefined, undefined, AudioBuffer)
  const render = (api, edit = true) => {
    const data = tape.map(x => x.slice(0, 4096))
    const result = api.renderFour(data, host.makeBank(true), host.makeConfig(), new AbortController().signal, () => {})
    if (edit) for (const lane of data) lane.fill(0)
    return result
  }
  const expected = await render(reference, false)
  const actual = await render(fast)
  assert.ok(expected.channels[0].some(x => Math.abs(x) > .001))
  assert.deepEqual(actual.channels, expected.channels)
  assert.equal(stats.memories.size, 2)
  assert.ok(stats.calls > 64)
  const failed = traced(75)
  await assert.rejects(render(load(failed.backend, undefined, undefined, undefined, AudioBuffer)), /SIMD limiter stopped/)
  assert.equal(failed.stats.calls, 75)
})

test('disposing Four cancels a pending handshake without waiting for its deadline', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const trial = opening('stalled', { compile: async () => compiled })
  await new Promise(resolve => setImmediate(resolve))
  assert.ok(trial.node)
  trial.audio.dispose()
  const done = await Promise.race([trial.ready.then(() => true), new Promise(r => setImmediate(() => r(false)))])
  assert.equal(done, true)
  assert.equal(trial.closed, 1)
  assert.deepEqual(trial.faults, [])
})
