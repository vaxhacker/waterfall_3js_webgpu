import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'
import { defaults } from './music-dsp.mjs'

// Compare a cached attack against a fresh instrument. Count real calls to
// the shared FFT so a scalar path cannot pass a cache test.
const manifest = dir => JSON.parse(readFileSync(dir + '/package.json', 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const { outputFiles } = await build({
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
      export { prepareFourier, hostFourier, fourier, workletFourier } from '@waterfallsim/sdk/audio/fourier'
      export { stereoLines, stereoColumns } from '@waterfallsim/sdk/audio/spectrum'
      export { onAudioKernelFailure } from '@waterfallsim/sdk/audio/kernel'
      export * as trail from '@waterfallmusic/sdk/constellation/trailglass'
      export * as stack from '@waterfallmusic/sdk/constellation/stackshack'
    `,
  },
  bundle: true, minify: true, write: false, target: 'es2022', format: 'iife', globalName: 'attacks',
})
const load = new Function('WebAssembly', outputFiles[0].text + '\nreturn attacks')
let calls = 0
const backend = Object.create(WebAssembly)
// Avoid timing the compiler thread while checking attack reuse.
backend.compile = async bytes => new WebAssembly.Module(bytes)
backend.Instance = class {
  constructor(module, imports) {
    const instance = new WebAssembly.Instance(module, imports)
    const { fft } = instance.exports
    this.exports = fft ? { ...instance.exports, fft(...args) { calls++; return fft(...args) } } : instance.exports
  }
}
const fast = load(backend)
const uncached = load(WebAssembly)
await fast.prepareFourier()

test('a denied Fourier compile also blocks synchronous attacks and both meter readers', async () => {
  const denied = Object.create(WebAssembly)
  const fault = new WebAssembly.CompileError('blocked by policy')
  denied.compile = async () => { throw fault }
  const scope = load(denied), reports = []
  scope.onAudioKernelFailure(error => reports.push(error))
  await assert.rejects(scope.prepareFourier(), error => error.cause === fault)
  for (const build of [scope.hostFourier, scope.stereoLines, scope.stereoColumns]) {
    assert.throws(() => build(512), error => error === reports[0])
  }
  assert.equal(reports.length, 1)
})

test('cold attacks and meter frames require the Fourier program from their first sample', async () => {
  const cold = load(backend)
  for (const size of [512, 8192, 16384, 32768]) {
    const before = calls
    const transform = cold.hostFourier(size)
    const x = Float64Array.from({ length: size }, (_, i) => Math.sin(i / 83))
    const y = x.map((_, i) => Math.cos(i / 23))
    const a = x.slice(), b = y.slice()
    cold.fourier(size)(a, b)
    transform(x, y)
    assert.deepEqual(x, a)
    assert.deepEqual(y, b)
    assert.equal(calls, before + 1)
    await cold.prepareFourier()
    assert.equal(cold.hostFourier(size), transform, 'preparation kept the current plan')
    const left = Float32Array.from(a), right = Float32Array.from(b)
    cold.stereoLines(size).read(left, right)
    cold.stereoColumns(size)(left, right, Uint32Array.of(0, size / 2 + 1), new Float32Array(1))
    assert.equal(calls, before + 3, 'both meter readers used Wasm')
  }
})

test('a failed Fourier setup cannot reuse another module or invoke the scalar reference', async () => {
  const select = fast.workletFourier(() => assert.fail('unexpected scalar plan'))
  const module = await fast.prepareFourier()
  const plan = select(module)(512)
  assert.throws(() => select(undefined), /requires a WebAssembly module/)
  const empty = new WebAssembly.Module(Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0))
  assert.throws(() => select(empty)(512), /no fft export/)
  assert.throws(() => select(module)(3), RangeError)
  assert.throws(() => select(module)(65536), RangeError)
  assert.equal(select(module)(512), plan)
  assert.throws(() => plan(new Float64Array(511), new Float64Array(512)), RangeError)
  const blocked = Object.create(WebAssembly)
  blocked.Instance = class {
    constructor() { throw new WebAssembly.LinkError('cannot instantiate Fourier') }
  }
  const scope = load(blocked), reports = []
  scope.onAudioKernelFailure(error => reports.push(error))
  assert.throws(() => scope.hostFourier(512), /cannot instantiate Fourier/)
  assert.throws(() => scope.stereoLines(512), /cannot instantiate Fourier/)
  assert.equal(reports.length, 1)
  assert.match(reports[0].message, /Fourier.*instantiation failed/)
  assert.ok(reports[0].cause instanceof WebAssembly.LinkError)
})

test('clones of the Fourier module share a plan, and only a later clone replaces a trapped one', async () => {
  const module = await fast.prepareFourier()
  const api = Object.create(WebAssembly)
  let made = 0, trap = false
  api.Instance = class {
    constructor(module, imports) {
      const { exports } = new WebAssembly.Instance(module, imports), { fft } = exports
      // Other programs are instantiated while the bundle loads.
      this.exports = exports
      if (!fft) return
      made++
      this.exports = { fft(...args) { if (trap) throw Error('trapped'); fft(...args) } }
    }
  }
  const select = load(api).workletFourier(() => assert.fail('unexpected scalar plan'))
  const run = plan => plan(new Float64Array(512).fill(1), new Float64Array(512))
  const first = structuredClone(module), second = structuredClone(module)
  assert.notEqual(first, second)
  const plan = select(first)(512)
  assert.equal(select(second)(512), plan)
  assert.equal(made, 1, 'one memory for both')
  trap = true
  assert.throws(() => run(plan), /trapped/)
  trap = false
  for (const old of [first, second]) assert.throws(() => run(select(old)(512)), /trapped/)
  const fresh = select(structuredClone(module))(512)
  run(fresh)
  assert.notEqual(fresh, plan)
  assert.equal(made, 2)
})

test('a trapped FFT never commits scratch or retries the failed plan from a meter', () => {
  const trapping = Object.create(WebAssembly)
  const fault = new WebAssembly.RuntimeError('lost Fourier instance')
  let attempts = 0
  trapping.Instance = class {
    constructor(module, imports) {
      const { fft } = new WebAssembly.Instance(module, imports).exports
      this.exports = { fft(...args) { attempts++; fft(...args); throw fault } }
    }
  }
  const scope = load(trapping), reports = []
  scope.onAudioKernelFailure(error => reports.push(error))
  const run = scope.hostFourier(512)
  const x = new Float64Array(512).fill(.5), y = new Float64Array(512).fill(-.25)
  assert.throws(() => run(x, y), error => error === fault)
  assert.ok(x.every(a => a === .5) && y.every(b => b === -.25))
  const z = Float32Array.from(x)
  assert.throws(() => scope.stereoLines(512).read(z, z), error => error === fault)
  assert.throws(() => scope.stereoColumns(512)(z, z, Uint32Array.of(0, 257), new Float32Array(1)),
    error => error === fault)
  assert.equal(attempts, 1)
  assert.equal(reports.length, 1)
  assert.equal(reports[0].cause, fault)
  assert.match(reports[0].message, /Fourier.*transform failed/)
})

// Record the samples and automation at the point Web Audio takes ownership.
function host(create) {
  const curves = []
  const param = () => ({
    value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {},
    setValueCurveAtTime(values, time, duration) { curves.push({ values, time, duration }) },
  })
  let start
  const node = () => ({
    gain: param(), frequency: param(), Q: param(), pan: param(),
    connect: next => next, disconnect() {}, stop() {},
    start(time) { start = { time, channels: this.buffer.channels } },
  })
  const ctx = {
    sampleRate: 48000, currentTime: 0,
    createBuffer(count, length, rate) {
      const channels = Array.from({ length: count }, () => new Float32Array(length))
      return { channels, duration: length / rate, getChannelData: i => channels[i] }
    },
    createBufferSource: node, createWaveShaper: node, createStereoPanner: node,
    createBiquadFilter: node, createGain: node,
  }
  const voice = create(ctx, node())
  return {
    close: () => voice.close(),
    strike(p, time, root, bpm = 120) {
      curves.length = 0
      start = undefined
      ctx.currentTime = time - .005
      voice.update(p, root, bpm)
      const frame = { root, time, step: 0, seconds: 15 / bpm }
      if (voice.noteOn) voice.noteOn(p, 60, 110, frame)
      else voice.trigger(p, frame, 60, 110)
      assert.equal(start?.time, time)
      return { ...start, curves: curves.slice() }
    },
  }
}

function edits(device, patch, root) {
  const live = host(fast[device].device.create)
  let time = 0
  return {
    close: live.close,
    play(edit, needsFFT, hz = root, bpm = 120) {
      Object.assign(patch, edit)
      time++
      const before = calls
      const hit = live.strike(patch, time, hz, bpm)
      assert.equal(calls > before, needsFFT, JSON.stringify(edit))
      const fresh = host(uncached[device].device.create)
      assert.deepEqual(hit, fresh.strike(patch, time, hz, bpm))
      fresh.close()
      return hit
    },
  }
}

test('Trail Glass reuses a scan through filter and pan gestures and retraces edited X positions', () => {
  const { trail } = fast
  const points = [{ x: .03, y: .2 }, { x: .21, y: .7 }, { x: .14, y: .4 }]
  const draw = (x, y) => trail.writeTrail(1, [...points, { x, y }])
  const p = { ...defaults(trail.device), sourceCard: 0, mode1: 1, direction1: 0, duration1: 1, solo: 1 }
  const { play, close } = edits('trail', p, 131)
  const first = play(draw(.25, .4), true)
  assert.ok(first.channels[0].some(x => Math.abs(x) > .001))
  const height = play(draw(.25, .8), false)
  assert.equal(height.channels, first.channels)
  assert.notDeepEqual(height.curves[0].values, first.curves[0].values)
  const pan = play({ axis1: 1 }, false)
  const lower = play(draw(.25, .1), false)
  assert.equal(lower.channels, first.channels)
  assert.notDeepEqual(lower.curves[2].values, pan.curves[2].values)
  const moved = play(draw(.28, .1), true)
  assert.notDeepEqual(moved.channels, first.channels)
  play({ direction1: 1 }, true)
  play({ pitch1: -3 }, true)
  play({ offset1: 15 }, true)
  play({ sourceCard: 1 }, true)
  play({}, true, 147)
  play({}, true, 147, 140)
  const grain = play({ mode1: 0 }, false)
  assert.equal(play(draw(.28, .9), false).channels, grain.channels)
  assert.notEqual(play({ grain1: 120 }, false).channels, grain.channels)
  close()
})

test('Stack Shack refilters each layer from its original pass and leaves earlier hits intact', () => {
  const p = { ...defaults(fast.stack.device), gate: 80, release: 40 }
  for (const i of fast.stack.layers) {
    p['sample' + i] = i
    p['formant' + i] = i % 2 ? -5 : 6
  }
  const { play, close } = edits('stack', p, 110)
  const hit = play({}, true)
  const old = hit.channels.map(channel => channel.slice())
  assert.ok(old.every(channel => channel.some(x => Math.abs(x) > .001)))
  assert.equal(play({}, false).channels, hit.channels)
  const changed = play({ cutoff0: 24, cutoff1: 80, cutoff2: 47, cutoff3: 31 }, false)
  assert.notDeepEqual(changed.channels, old)
  play({ q0: 2.5 }, false)
  play({ filter0: 3 }, false)
  play({ filter0: 1 }, false)
  play({ pan0: -82, left1: 1, balance3: 93 }, false)
  play({ mute1: 1, sample1: 2 }, false)
  play({ mute1: 0 }, true)
  for (const change of [
    { sample0: 4 }, { pitch0: -2 }, { speed0: 85 }, { stretch0: 1 }, { start0: 12 },
    { reverse0: 1 }, { formant0: -7 }, { delay0: 4 }, { gate: 60 }, { release: 52 },
  ]) play(change, true)
  play({}, true, 123)
  play({ formant0: 0 }, false, 123)
  play({ filter0: 2 }, false, 123)
  assert.deepEqual(hit.channels, old)
  close()
})

test('Stack Shack bounds the four retained passes and matches an uncached render at maximum length', () => {
  const { stack } = fast
  const p = { ...defaults(stack.device), gate: 1000, release: 500 }
  const cache = []
  for (const i of stack.layers) {
    p['sample' + i] = i
    p['delay' + i] = 0
  }
  for (const pitch of [0, 1, -2]) {
    p.pitch0 = pitch
    assert.deepEqual(stack.renderStack(p, 110, cache), uncached.stack.renderStack(p))
    assert.equal(cache.length, 4)
    for (const layer of cache) {
      assert.equal(layer.prepared.source.length, 48001)
      assert.notEqual(layer.data.buffer, layer.prepared.source.buffer)
    }
  }
})
