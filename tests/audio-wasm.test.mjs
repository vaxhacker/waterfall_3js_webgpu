import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'

const alias = {}
const studio = JSON.parse(readFileSync('src/package.json', 'utf8'))
for (const [key, file] of Object.entries(studio.exports)) {
  if (typeof file === 'string') alias[studio.name + key.slice(1)] = resolve('src', file)
}
const { outputFiles } = await build({
  alias,
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './src/audio/fourier'
    export * from './src/audio/kernel'
    export { splitRoom } from './src/sim/reverb-tail'
    export { roomSource, roomSlice } from './src/audio/reverb-processor'
    export { spectralSource } from './src/audio/spectral-eq'
    export { stereoSpectrum } from './src/sim/audio-nodes'
    export { stereoLines } from './src/audio/spectrum'
    export { dbPosition } from './src/audio/decibels'
    export { dynamicKernel, dynamicProcessor, dynamicNode, prepareEQ } from './src/audio/dynamic-eq'
    export { eqPlan, outputEQDefaults, filterChoices } from './src/sim/equalizer'
    export { movingPath, readyToMove } from './src/sim/moving-path'
    export { iceSource, icePlan, device } from './examples/mixer/waterfallmusic/constellation/icesieve'
    export { prismSource, device as prism } from './examples/mixer/waterfallmusic/constellation/prismist'
    export { opalSource, device as opal } from './examples/mixer/waterfallmusic/constellation/opalfall'
    export { frostSource, device as frost } from './examples/mixer/waterfallmusic/constellation/frosthold'
    export { fogSource, fogKernel, device as fog } from './examples/mixer/waterfallmusic/constellation/fogparlor'
  ` },
  bundle: true, minify: true, write: false, target: 'es2022', format: 'iife', globalName: 'audio',
})
const load = globals => runInNewContext(outputFiles[0].text + '\naudio', { atob, WebAssembly, ...globals })
const audio = load()
const compiled = await audio.prepareFourier()

test('parallel loads reuse one module and a refused clone keeps the original node options', async () => {
  const attempts = []
  class AudioWorkletNode {
    constructor(_ctx, _name, options) {
      attempts.push(options)
      if (options.processorOptions.fourierModule || options.processorOptions.eqModule) {
        throw new DOMException('Cannot clone module', 'DataCloneError')
      }
    }
  }
  const host = load({ AudioWorkletNode, DOMException })
  const [a, b] = await Promise.all([host.prepareFourier(), host.prepareFourier()])
  assert.ok(a instanceof WebAssembly.Module)
  assert.equal(a, b)
  const options = Object.freeze({ processorOptions: Object.freeze({ slices: 3 }), outputChannelCount: [2] })
  assert.ok(host.fourierNode({}, 'room', options) instanceof AudioWorkletNode)
  assert.equal(attempts.length, 2)
  assert.equal(attempts[0].processorOptions.fourierModule, a)
  assert.equal(attempts[0].processorOptions.slices, 3)
  assert.deepEqual(attempts[1], options)
  const [eq, again] = await Promise.all([host.prepareEQ(), host.prepareEQ()])
  assert.ok(eq instanceof WebAssembly.Module)
  assert.equal(eq, again)
  assert.ok(host.dynamicNode({}, options) instanceof AudioWorkletNode)
  assert.equal(attempts.length, 4)
  assert.equal(attempts[2].processorOptions.eqModule, eq)
  assert.equal(attempts[2].processorOptions.slices, 3)
  assert.equal(attempts[3], options)
})

test('missing Wasm and rejected compilation leave the JavaScript transform available', async () => {
  const refused = Object.create(WebAssembly)
  refused.compile = async () => { throw new WebAssembly.CompileError('disabled') }
  for (const backend of [undefined, refused]) {
    const host = load({ WebAssembly: backend })
    assert.equal(await host.prepareFourier(), undefined)
    assert.equal(await host.prepareEQ(), undefined)
    const run = host.workletFourier(host.fourier)(undefined)(256)
    const real = new Float64Array(256), imag = new Float64Array(256)
    real[0] = 1
    run(real, imag)
    assert.ok(real.every(v => v === 1) && imag.every(v => v === 0))
  }
})

test('one optional compile deadline lets cold attacks proceed and late plans accelerate', async () => {
  const backend = Object.create(WebAssembly)
  let release, timeout, count = 0
  const host = load({ WebAssembly: backend, setTimeout(fn, ms) {
    assert.equal(ms, 50)
    timeout = fn
  } })
  // Tape and Warp start their own compiles during bundle initialization.
  // Stall only the optional transform requested by this test.
  backend.compile = () => {
    count++
    return new Promise(resolve => { release = resolve })
  }
  const first = host.hostFourier(512)
  const a = host.prepareFourier(), b = host.prepareFourier()
  assert.equal(count, 1)
  timeout()
  assert.deepEqual(await Promise.all([a, b]), [undefined, undefined])
  assert.equal(await host.prepareFourier(), undefined)
  assert.equal(host.hostFourier(512), first)
  release(compiled)
  await new Promise(setImmediate)
  assert.equal(await host.prepareFourier(), compiled)
  const next = host.hostFourier(512)
  assert.notEqual(first, next)
  assert.equal(host.hostFourier(512), next)
  const x = Float64Array.from({ length: 512 }, (_, i) => Math.sin(i)), y = x.map(Math.cos)
  const u = x.slice(), v = y.slice()
  first(x, y)
  next(u, v)
  assert.deepEqual(u, x)
  assert.deepEqual(v, y)
  assert.equal(count, 1)
})

test('the accelerated FFT preserves every bit across sizes, repeated calls and inverse swaps', () => {
  const fast = audio.workletFourier(() => () => assert.fail('unexpected JS fallback'))(compiled)
  for (let n = 4; n <= 8192; n *= 2) {
    const reference = audio.fourier(n), transform = fast(n)
    const x = Float64Array.from({ length: n }, (_, i) => Math.sin(i * .087))
    const y = x.map((v, i) => v * .03 + (i % 3) - 1)
    // Exercise each sign in the first butterfly and the four-point exit.
    // Its SIMD subtraction negates the second lane by toggling a sign bit.
    x[0] = -0
    x[n / 2] = 0
    y[0] = y[n / 2] = -0
    const a = x.slice(), b = y.slice()
    reference(x, y)
    transform(a, b)
    assert.deepEqual(a, x)
    assert.deepEqual(b, y)
    reference(y, x)
    transform(b, a)
    assert.deepEqual(a, x)
    assert.deepEqual(b, y)
  }
})

// Exercise the minified source in a separate realm so no imported helpers leak
// into the audio thread. Count calls to the actual exports, including the MAC
// after the room history has wrapped. A silent JS fallback must fail this test.
function processor(source, options, mode) {
  const calls = { fft: 0, mac: 0, advance: 0, instances: 0 }
  const backend = Object.create(WebAssembly)
  if (mode === 'limited') {
    backend.Memory = class extends WebAssembly.Memory {
      constructor(pages) {
        // The 8192-point FFT fits in seven pages. Deny only the room history.
        if (pages.initial > 7) throw new RangeError('out of memory')
        super(pages)
      }
    }
  }
  backend.Instance = class {
    constructor(module, imports) {
      calls.instances++
      if (mode === 'refused') throw new WebAssembly.LinkError('disabled')
      const { exports } = new WebAssembly.Instance(module, imports)
      this.exports = Object.fromEntries(['fft', 'advance', 'mac'].map(key => [key, (...args) => {
        const result = exports[key](...args)
        if (++calls[key] === 3 && mode === 'trap') throw new WebAssembly.RuntimeError(key)
        return result
      }]))
    }
  }
  let Processor
  runInNewContext(source, {
    WebAssembly: backend, sampleRate: 48000, currentTime: 0,
    AudioWorkletProcessor: class { port = { postMessage() {} } },
    registerProcessor(_name, type) { Processor = type },
  })
  const settings = mode === 'js' ? options : { ...options, fourierModule: compiled }
  const create = () => new Processor({ processorOptions: structuredClone(settings) })
  return { node: create(), calls, create }
}

function compare(source, options, frames, changes, close = 'close') {
  const modes = ['js', 'fast', 'refused']
  if (options.slices) modes.push('limited')
  modes.push('trap')
  const players = modes.map(mode => processor(source, options, mode))
  const send = data => {
    for (const { node } of players) node.port.onmessage({ data: structuredClone(data) })
  }
  const heard = [false, false]
  // Long calls cross several product deadlines during staged response copies.
  const lengths = [128, 1, 191, 64, options.slices ? 1477 : 397]
  for (let at = 0, i = 0; at < frames; i++) {
    if (changes.has(i)) send(changes.get(i))
    const length = Math.min(frames - at, lengths[i % lengths.length])
    const input = at > frames * .75 ? [] : [.079, .257].map(step =>
      Float32Array.from({ length }, (_, k) => .3 * Math.sin((at + k) * step)))
    const outputs = players.map(({ node }) => {
      const out = [new Float32Array(length), new Float32Array(length)]
      assert.equal(node.process([input], [out]), true)
      return out
    })
    for (const [c, ear] of outputs[0].entries()) {
      assert.ok(ear.every(Number.isFinite))
      heard[c] ||= ear.some(v => Math.abs(v) > 1e-6)
      for (const other of outputs.slice(1)) assert.deepEqual(other[c], ear, 'channel ' + c + ' at frame ' + at)
    }
    at += length
  }
  assert.ok(heard.every(Boolean))
  assert.equal(players[0].calls.instances, 0)
  assert.ok(players[1].calls.fft > 0)
  assert.ok(players[2].calls.instances > 0)
  if (options.slices) {
    assert.equal(players[3].calls.fft, players[1].calls.fft)
    assert.equal(players[3].calls.mac, 0)
  }
  // Trap after the export changed scratch, room sum or voice phase. A
  // healthy call must never visit the same failed kernel again. Multi-size
  // FFT devices can own several independent plans.
  const failed = players.at(-1).calls
  for (const key of ['mac', 'advance']) {
    if (players[1].calls[key] >= 3) assert.equal(failed[key], 3)
  }
  if (options.slices) assert.equal(failed.fft, 3)
  send(close)
  for (const { node } of players) assert.equal(node.process([[]], [[]]), false)
  return players[1].calls
}

test('the long room head and packed spectra match during preparation and reuse', async () => {
  const createBuffer = (numberOfChannels, length, sampleRate) => {
    const data = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
    return { numberOfChannels, length, sampleRate, getChannelData: i => data[i] }
  }
  const ctx = { createBuffer, audioWorklet: { async addModule() {} } }
  const globals = { origin: 'null', performance, setTimeout }
  const js = load({ ...globals, WebAssembly: undefined }), fast = load(globals)
  const room = createBuffer(2, 28 * audio.roomSlice + 595, 44100)
  for (let ear = 0; ear < 2; ear++) {
    const data = room.getChannelData(ear)
    for (let i = 0; i < data.length; i++) data[i] = Math.cos(i * (.033 + ear)) * Math.exp(-4 * i / data.length)
  }
  const a = await js.splitRoom(ctx, room, true)
  const b = await fast.splitRoom(ctx, room, true)
  assert.equal(b.slices, 27)
  assert.equal(await fast.splitRoom(ctx, room, true), b)
  assert.equal(await fast.splitRoom(ctx, room, true, () => false), undefined)
  for (let i = 0; i < 2; i++) assert.deepEqual(b.head.getChannelData(i), a.head.getChannelData(i))
  assert.deepEqual(new Uint32Array(b.spectra.buffer), new Uint32Array(a.spectra.buffer))
})

test('room worklet uses the FFT and complex products through late loading and silence', () => {
  const width = 4 * (audio.roomSlice + 1), slices = 3
  const spectra = Float32Array.from({ length: slices * width }, (_, i) => Math.cos(i * .73) / 8192)
  const changes = new Map([[15, spectra], [20, spectra.map(v => .25 * v)], [67, spectra.map(v => -.5 * v)]])
  const calls = compare(audio.roomSource(), { slices }, 12 * audio.roomSlice, changes)
  assert.ok(calls.mac > slices)
})

test('two rooms share FFT scratch but never mix their input or response histories', () => {
  const options = { slices: 4 }, source = audio.roomSource()
  const { node, create, calls } = processor(source, options, 'fast')
  const rooms = [node, create()].map((fast, index) => {
    const js = processor(source, options, 'js').node
    const response = Float32Array.from({ length: 16 * (audio.roomSlice + 1) }, (_, i) =>
      Math.sin((index + 1) * i * .3) / 8192)
    for (const room of [fast, js]) room.port.onmessage({ data: response.slice() })
    return { fast, js }
  })
  assert.equal(calls.instances, 3)
  const render = (room, mono) => {
    const ears = [new Float32Array(128), new Float32Array(128)]
    assert.ok(room.process([[mono]], [ears]))
    return ears
  }
  for (let block = 0; block < 320; block++) {
    rooms.forEach(({ fast, js }, i) => {
      const tone = Float32Array.from({ length: 128 }, (_, k) => .2 * Math.cos((block * 128 + k) * (i + 1) * .07))
      assert.deepEqual(render(fast, tone), render(js, tone))
    })
  }
  assert.ok(calls.mac > 0 && calls.fft > 0)
})

test('spectral EQ keeps both ears bit exact as an active band changes', () => {
  const bell = { shape: 'peaking', hz: 600, range: -8, threshold: -55, q: 1, attack: .01, release: .09 }
  compare(audio.spectralSource(), { bands: [bell] }, 16384, new Map([[30, [{ ...bell, range: -16 }]]]))
})

test('EQ columns match grouping separate stereo lines before and after FFT warmup', async () => {
  const rate = 32000
  for (const size of [2048, 8192, 16384]) {
    const plot = audio.stereoSpectrum(rate, size), ref = audio.stereoLines(size)
    const a = Float32Array.from({ length: size }, (_, i) => .2 * Math.cos(i * .17))
    const b = Float32Array.from(a, (v, i) => i % 2 ? -v : .4)
    const quiet = new Float32Array(size)
    for (const [l, r] of [[a, b], [a, b], [b, quiet], [quiet, a], [quiet, quiet]]) {
      for (const width of [512, 63]) {
        const out = new Float32Array(width)
        plot(l, r, out)
        ref.read(l, r)
        const edge = i => Math.max(1, Math.round(size / rate * 20 * 1000 ** (i / width)))
        const expected = Float32Array.from(out, (_, i) => {
          const start = edge(i), end = Math.min(ref.left.length, Math.max(start + 1, edge(i + 1)))
          let high = -Infinity
          for (let k = start; k < end; k++) high = Math.max(high, ref.left[k], ref.right[k])
          return audio.dbPosition(high)
        })
        assert.deepEqual(out, expected)
      }
      await audio.prepareFourier()
    }
  }
})

test('dynamic EQ keeps samples and filter history bit exact through edits and a worklet handoff', async () => {
  const sampleRate = 48000, history = new Map()
  const scalar = load({ WebAssembly: undefined }).dynamicKernel
  let calls = 0, refused = 0, attempts = 0, players
  function worklet(source, block) {
    const backend = Object.create(WebAssembly)
    backend.Instance = class {
      constructor(...args) {
        if (block === true) {
          refused++
          throw new WebAssembly.LinkError('disabled')
        }
        this.exports = { ...new WebAssembly.Instance(...args).exports }
        for (const [key, fn] of Object.entries(this.exports)) {
          if (typeof fn === 'function') this.exports[key] = (...values) => {
            const result = fn(...values)
            if (block === 'trap') {
              // Fail after writing scratch, on a block with filter history.
              if (++attempts === 4) throw new WebAssembly.RuntimeError('interrupted')
            } else calls++
            return result
          }
        }
      }
    }
    let Processor
    runInNewContext(source, {
      WebAssembly: backend, sampleRate, currentTime: 0,
      AudioWorkletProcessor: class { port = { postMessage: value => assert.notEqual(value, 'failed') } },
      registerProcessor(name, type) { assert.equal(name, audio.dynamicProcessor); Processor = type },
    })
    return Processor
  }
  // Use the actual offline worklet source, node options and table updates.
  const context = { sampleRate, audioWorklet: { async addModule(url) {
    const source = decodeURIComponent(url.slice(url.indexOf(',') + 1))
    players = [worklet(source, false), worklet(source, true), worklet(source, 'trap')]
  } } }
  class AudioWorkletNode {
    constructor(_ctx, _name, { processorOptions }) {
      const { setup, id, after } = processorOptions
      this.reference = scalar(sampleRate, structuredClone(setup), history.get(after)?.state())
      history.set(id, this.reference)
      this.nodes = players.map(Player => new Player({ processorOptions: structuredClone(processorOptions) }))
    }
    port = {
      postMessage: data => {
        if (typeof data === 'object') this.reference.update(structuredClone(data))
        for (const node of this.nodes) node.port.onmessage({ data: structuredClone(data) })
      },
      close() {},
    }
    disconnect() {}
  }
  const host = load({ origin: 'null', performance, AudioWorkletNode })
  const input = { context, connect() {}, disconnect() {} }
  const steep = host.filterChoices.findIndex(([name]) => name === 'Bell · 96 dB/oct')
  for (const mode of [0, 1, 2]) {
    const plan = patch => host.eqPlan('audio', {
      ...host.outputEQDefaults, audioEqMode: mode, audioEqEngine: 1,
      audioEqARange: 5, audioEqAThreshold: -36, audioEqAFirm: 1,
      audioEqCHz: 1000, audioEqCGain: 3, audioEqCRange: -12, audioEqCThreshold: -42,
      audioEqSideCHz: 1800, audioEqSideCRange: 6, audioEqSideCThreshold: -30, ...patch,
    })
    const first = plan({})
    await host.readyToMove(context, () => [first])
    const start = host.movingPath(input, first)
    let at = 0
    function play({ output: { nodes, reference } }, length, channels = 2) {
      const signal = [.13, .23].slice(0, channels).map(step =>
        Float32Array.from({ length }, (_, i) => .25 * Math.cos((at + i) * step)))
      const stereo = () => [new Float32Array(length), new Float32Array(length)]
      const expected = stereo()
      reference.process(signal, expected)
      const state = structuredClone(reference.state()), readings = structuredClone(reference.read())
      assert.ok(expected.every(channel => channel.every(Number.isFinite)))
      for (const node of nodes) {
        const out = stereo()
        assert.ok(node.process([signal], [out]))
        assert.deepEqual(out, expected, 'mode ' + mode + ' at frame ' + at)
        assert.deepEqual(structuredClone(node.kernel.state()), state)
        assert.deepEqual(structuredClone(node.kernel.read()), readings)
      }
      at += length
    }
    play(start, 1, 0)
    const before = calls
    play(start, 128)
    assert.ok(calls > before, 'Wasm processed mode ' + mode)
    start.update(plan({ audioEqCRange: -4, audioEqCGain: 1 }))
    play(start, 193, 1)
    start.update(plan({ audioEqCHz: 1010, audioEqScale: 75 }))
    play(start, 67)
    const changed = plan({ audioEqCType: steep, audioEqCRange: 8, audioEqARange: 0 })
    start.update(changed)
    play(start, 397)
    const next = host.movingPath(input, changed, start)
    play(next, 128)
    play(start, 127, 0)
    start.close()
    play(next, 385, 0)
    play(next, 128)
    next.close()
  }
  assert.ok(refused > 0, 'also exercised the blocked Wasm fallback')
  assert.equal(attempts, 4, 'one failure retires the shared instance')
})

test('Ice Sieve keeps both windows bit exact during a size and pitch change', () => {
  const patch = Object.fromEntries(audio.device.dials.map(d => [d.key, d.value]))
  const next = audio.icePlan({ ...patch, size: 4, pitch: 7, shift: 2 })
  compare(audio.iceSource(), audio.icePlan(patch), 20000, new Map([[27, next]]), null)
})

for (const [device, source, settings] of [
  [audio.prism, audio.prismSource, { size: 3 }],
  [audio.frost, audio.frostSource, { empty: 0, decay: 0 }],
  [audio.opal, audio.opalSource, { algorithm: 1, notes: 4 }],
  [audio.fog, audio.fogSource, { sample: 0 }],
]) {
  test(device.title + ' matches the JS worklet through setup, playback and silence', () => {
    const patch = Object.fromEntries(device.dials.map(d => [d.key, d.value]))
    const first = { patch: { ...patch, ...settings }, root: 440, tempo: 120 }
    const changes = new Map([[0, first]])
    if (device === audio.prism) {
      changes.set(38, { ...first, patch: { ...patch, size: 0 } })
      changes.set(76, first)
    }
    const calls = compare(source(), {}, 24576, changes, null)
    if (device === audio.prism) assert.equal(calls.instances, 2)
    if (device === audio.opal) assert.ok(calls.advance > 0)
  })
}

test('Frosthold drains the old stereo window when a frozen band is muted, cleared and reloaded', () => {
  const defaults = Object.fromEntries(audio.frost.dials.map(d => [d.key, d.value]))
  const patch = { ...defaults, auto: 0, order: 0, holes: 0, scatter: 0, blur: 0, decay: 0 }
  const held = Array.from({ length: 8 }, () => new Float32Array(513 * 6))
  // Bin 256 plays exactly one cycle every four samples. The opposite ear
  // has half the amplitude and inverted polarity. Neither phase advances.
  held[0].set([128, 0, -64, 0, 1, 0], 256 * 6)
  held[7].set([32, 0, -16, 0, 1, 0], 256 * 6)
  const { node, calls } = processor(audio.frostSource(), { initial: [{ patch }, { held }] }, 'fast')
  const send = data => node.port.onmessage({ data })
  const hop = 256, frames = 20 * hop
  const actual = [new Float32Array(frames), new Float32Array(frames)]
  const expected = actual.map(ear => ear.slice())
  for (let block = 0; block < 20; block++) {
    if (block === 4) send({ patch: { ...patch, mute: 128 } })
    if (block === 9) send({ patch: { ...patch, slot: 7 } })
    if (block === 11) send({ patch: { ...patch, empty: 1 } })
    if (block === 16) {
      send({ patch })
      send({ held })
    }
    const at = block * hop
    for (const start of [at, at + 128]) {
      assert.ok(node.process([[]], [actual.map(ear => ear.subarray(start, start + 128))]))
    }

    // Independent overlap-add for one cosine and its negative frequency.
    // Each new frame first becomes audible in the following hop.
    const peak = block < 4 || block >= 16 ? 256 : block === 9 || block === 10 ? 64 : 0
    for (let i = 0; i < 1024 && at + hop + i < frames; i += 2) {
      const hann = .5 - .5 * Math.cos(2 * Math.PI * i / 1024)
      const value = (i % 4 ? -peak : peak) * (hann / 1536)
      expected[0][at + hop + i] += value
      expected[1][at + hop + i] -= value / 2
    }
  }
  assert.ok(calls.fft > 0)
  for (const [side, ear] of actual.entries()) {
    for (let i = 0; i < frames; i += 2) {
      assert.equal(ear[i], expected[side][i])
      assert.ok(Math.abs(ear[i + 1]) < 1e-12)
    }
  }
})

test('Frosthold captures the same attack and stereo exposures across split and aligned blocks', () => {
  const defaults = Object.fromEntries(audio.frost.dials.map(d => [d.key, d.value]))
  const patch = { ...defaults, auto: 0, spacing: 6, order: 0, slot: 7, decay: 0 }
  const source = audio.frostSource()
  const render = (mode, cuts, invalid = false) => {
    const { node } = processor(source, { initial: [{ patch }] }, mode)
    const captures = []
    node.port.postMessage = data => captures.push(structuredClone(data))
    const out = [new Float32Array(16384), new Float32Array(16384)]
    for (let at = 0; at < out[0].length; at += 128) {
      // The first hit ends before the steady-state capture. After silence,
      // switch from mono to stereo during the remaining seven exposures.
      let channels = 0
      if (at === 256 || (at >= 2048 && at < 4096)) channels = 1
      if (at >= 4096 && at < 12288) channels = 2
      const input = Array.from({ length: channels }, (_, side) =>
        Float32Array.from({ length: 128 }, (_, i) => .2 * Math.cos((at + i) * (side ? .29 : .07))))
      // A bad sample must be silent in the analysis window, even when
      // aligned input goes directly into the history via a bulk copy.
      if (channels) input[0][15] = invalid ? NaN : 0
      if (channels === 2) input[1][77] = invalid ? Infinity : 0
      let start = 0
      for (const end of cuts) {
        const chunk = input.map(ear => ear.subarray(start, end))
        const ears = out.map(ear => ear.subarray(at + start, at + end))
        assert.ok(node.process([chunk], [ears]))
        start = end
      }
    }
    assert.equal(captures.length, 1)
    const { parts } = captures[0]
    assert.equal(parts.length, 8)
    assert.ok(parts[0].some((value, i) => i % 6 < 4 && Math.abs(value) > .01))
    assert.notDeepEqual(out[0], out[1])
    return { out, parts }
  }
  const expected = render('js', [1, 97, 128])
  assert.deepEqual(render('fast', [128], true), expected)
  assert.deepEqual(render('fast', [1, 97, 128], true), expected)
})

test('Fog Parlor shifts one partial across Nyquist without losing its fading spectrum', () => {
  const patch = Object.fromEntries(audio.fog.dials.map(d => [d.key, d.value]))
  const rate = 48000, hop = 256
  let calls = 0, spectrum
  const engine = audio.fogKernel(rate, () => (re, im) => {
    // Replace only the FFT. Put a unit partial at bin 132 and inspect
    // what the kernel sends back for inversion before the room can mix it.
    const analysis = calls++ % 2 === 0
    if (!analysis) spectrum = [re.slice(), im.slice()]
    re.fill(0)
    im.fill(0)
    // Turn by 90 degrees during the final inaudible frame. Forgetting
    // that phase would spread power into bin 34 when the partial returns.
    if (analysis) {
      if (calls < 5) re[132] = 1
      else im[132] = 1
    }
  })
  let energy = 0, phase = 0
  for (const [shift, stasis] of [[-24, 10], [24, 1000], [24, 50], [-24, 20]]) {
    engine.update({ patch: { ...patch, shift, stasis }, root: 110, tempo: 120 })
    engine.process(new Float32Array(hop), new Float32Array(hop))
    // Two octaves down lands at 33, outside the source envelope, so its
    // gain hits the 0.09 floor. Two up lands above Nyquist and adds no power.
    const blur = -Math.expm1(-1000 * hop / (rate * stasis))
    energy += ((shift < 0 ? .09 : 0) - energy) * blur
    phase = (phase + .25) % 1
    const [re, im] = spectrum
    assert.equal(re[33], Math.sqrt(energy) * Math.cos(2 * Math.PI * phase))
    assert.equal(im[33], -Math.sqrt(energy) * Math.sin(2 * Math.PI * phase))
    assert.equal(re[1024 - 33], re[33])
    assert.equal(im[1024 - 33], -im[33])
    assert.ok(re.every((v, i) => i === 33 || i === 1024 - 33 || (v === 0 && im[i] === 0)))
  }
  assert.equal(calls, 8)
})

test('Fog Parlor matches the fallback through card crossfades, pitch changes and wet tails', () => {
  const defaults = Object.fromEntries(audio.fog.dials.map(d => [d.key, d.value]))
  const makeCard = (length, rate) => ({
    signal: Float32Array.from({ length }, (_, i) => .2 * Math.cos(i * .23)), rate,
  })
  const update = (patch, card) => ({
    patch: { ...defaults, blend: 100, sample: 100, ...patch }, root: 220, tempo: 120, card,
  })
  compare(audio.fogSource(), {}, 20000, new Map([
    [0, update({ shift: 24 }, makeCard(193, 44100))],
    [22, update({ shift: -24, size: 0 }, makeCard(53, 32000))],
    [25, update({ shift: 0, size: 100, sample: 0, color: 2, seed: 123 })],
    [59, update({ space: 0, stasis: 10 }, makeCard(701, 48000))],
    [83, update({ space: 100, shift: 18, dust: 100 })],
  ]), null)
})

test('the first window plays before port delivery, with pending cues applied exactly once', async () => {
  for (const key of ['prism', 'frost', 'opal']) {
    let source, initial
    const posted = []
    const connection = { connect() {}, disconnect() {} }
    class AudioWorkletNode {
      constructor(_ctx, _name, options) {
        initial = structuredClone(options.processorOptions.initial)
        Object.assign(this, connection, {
          port: { postMessage: value => posted.push(value), close() {} },
        })
      }
    }
    const host = load({ origin: 'null', AudioWorkletNode })
    const ctx = {
      sampleRate: 48000, startRendering() {}, createGain: () => connection,
      audioWorklet: { async addModule(url) { source = decodeURIComponent(url.slice(url.indexOf(',') + 1)) } },
    }
    const device = host[key], effect = device.create(ctx, connection)
    const patch = Object.fromEntries(device.dials.map(d => [d.key, d.value]))
    if (key === 'prism') patch.travel = 1
    if (key === 'opal') Object.assign(patch, { algorithm: 1, notes: 4 })
    effect.update(patch, 440, 120)
    effect.pulse(patch, { time: 1, step: 1, seconds: .125 })
    effect.cancelPulses(.5)
    await effect.ready
    assert.equal(posted.length, 0)
    assert.equal(initial.length, 3)
    assert.deepEqual(initial[0].patch, patch)
    assert.equal(initial[1].step, 1)
    assert.equal(initial[2].cancel, .5)

    // Hold back the port on the new processor. Its first output must match
    // one that already received the same commands over the original port.
    const { node, calls } = processor(source, { initial }, 'fast')
    const reference = processor(source, {}, 'js').node
    for (const data of initial) reference.port.onmessage({ data })
    let peak = 0
    for (let i = 0; i < 160; i++) {
      const input = Float32Array.from({ length: 128 }, (_, j) => .25 * Math.sin((i * 128 + j) * .05))
      const render = unit => {
        const out = [new Float32Array(128), new Float32Array(128)]
        assert.ok(unit.process([[input]], [out]))
        return out
      }
      const played = render(node)
      assert.deepEqual(played, render(reference))
      peak = Math.max(peak, ...played[0])
    }
    assert.ok(peak > 1e-6 && calls.fft > 0, device.title)
    effect.cancelPulses(1)
    assert.equal(posted.length, 1)
    assert.equal(posted[0].cancel, 1)
    effect.close()
  }
})

test('Opal keeps scalar phase remainders at both sides of a whole turn, including signed zero', () => {
  const memory = new WebAssembly.Memory({ initial: 1, maximum: 1 })
  const { advance } = new WebAssembly.Instance(compiled, { env: { memory } }).exports
  const tau = 2 * Math.PI
  const length = 512
  // One padding bin at Nyquist leaves this voice deliberately unaligned.
  const frequency = new Float64Array(memory.buffer, 0, length + 1)
  const phase = new Float64Array(memory.buffer, frequency.byteLength, length + 1)
  for (const shift of [-1, -.25, 0, .49, 1, 3]) {
    for (let start = 0; start < 4096; start += length) {
      for (let i = 0; i < length; i++) {
        const k = start + i
        const epsilon = k * Number.EPSILON
        frequency[i] = k + (i % 3 - 1) * epsilon
        phase[i] = i % 4 === 0 ? -0 : (i % 7 - 3) * epsilon
      }
      phase[length] = 37
      const expected = phase.map((value, i) => i === length ? value : (value + frequency[i] * shift * tau / 4) % tau)
      advance(phase.byteOffset, length * 8, shift)
      assert.deepEqual(phase, expected)
    }
  }
})

test('Opal changes voices and pitch while both delay writes cross the end of the wheel', () => {
  const defaults = Object.fromEntries(audio.opal.dials.map(d => [d.key, d.value]))
  const message = patch => ({ patch: { ...defaults, algorithm: 1, notes: 8, ...patch }, tempo: 120, root: 440 })
  const changes = new Map([
    [0, message({ pitch0_1: -24, pitch0_2: 24, division: 0, millis: 1500 })],
    [90, message({ notes: 2, shift: 1, increment: -2 })],
    [151, message({ notes: 4, glide: 205, pitch0_1: -19 })],
    [233, message({ notes: 1, division: 0, millis: 100 })],
    [4040, message({ notes: 4, shift: 2 })],
  ])
  assert.ok(compare(audio.opalSource(), {}, 670000, changes, null).advance > 0)
})

test('Opal preserves its echo and the next attack across silence and a bad input sample', () => {
  const settings = Object.fromEntries(audio.opal.dials.map(d => [d.key, d.value]))
  const patch = { ...settings, algorithm: 1, notes: 8, division: 0, millis: 30, feedback: 23 }
  const run = (mode, badInput) => {
    const { node, calls } = processor(audio.opalSource(), { initial: [{ patch, root: 440, tempo: 120 }] }, mode)
    const frames = 96 * 256
    const output = [new Float32Array(frames), new Float32Array(frames)]
    for (let i = 0; i < 96; i++) {
      const at = i * 256
      const ears = output.map(channel => channel.subarray(at, at + 256))
      const input = []
      if (i === 0 || i === 40) {
        input.push(Float32Array.from({ length: 256 }, (_, k) => .2 * Math.cos(.17 * k)))
        input.push(input[0].slice())
        input[0][7] = badInput ? NaN : 0
        input[1][35] = badInput ? Infinity : 0
      }
      if (i === 24) node.port.onmessage({ data: { patch: { ...patch, pitch0_0: -9 }, root: 440, tempo: 120 } })
      const { fft, advance } = calls
      assert.ok(node.process([input], [ears]))
      if (i === 12 && mode === 'fast') {
        // One analysis, eight phase updates, no inverse transform. The
        // delay line still plays, even though the input window is empty.
        assert.equal(calls.fft - fft, 1)
        assert.equal(calls.advance - advance, 8)
      }
    }
    for (const channel of output) {
      assert.ok(channel.every(Number.isFinite))
      assert.ok(channel.subarray(6 * 256, 40 * 256).some(x => Math.abs(x) > 1e-5))
      assert.ok(channel.subarray(46 * 256).some(x => Math.abs(x) > 1e-5))
    }
    return output
  }
  const clean = run('js', false)
  assert.deepEqual(run('js', true), clean)
  assert.deepEqual(run('fast', true), clean)
})

test('Opal cannot replay a distant echo after Panic or removing and restoring taps', () => {
  const defaults = Object.fromEntries(audio.opal.dials.map(d => [d.key, d.value]))
  const patch = { ...defaults, algorithm: 0, notes: 8, division: 0, millis: 100, feedback: 0, walk: 0, glide: 0 }
  for (let i = 0; i < 8; i++) {
    patch['chance' + i] = i === 7 ? 100 : 0
    patch['pitch0_' + i] = 0
  }
  const settings = change => ({ patch: { ...patch, ...change }, root: 440, tempo: 120 })
  for (const mode of ['js', 'fast']) {
    for (const action of ['none', 'panic', 'remove']) {
      const { node } = processor(audio.opalSource(), { initial: [settings({})] }, mode)
      const out = [new Float32Array(128), new Float32Array(128)]
      const tone = Float32Array.from({ length: 128 }, (_, i) => .25 * Math.cos(i * .03))
      let peak = 0
      for (let q = 0; q < 400; q++) {
        if (q === 24 && action === 'panic') node.port.onmessage({ data: settings({ panic: 1 }) })
        if (q === 24 && action === 'remove') {
          node.port.onmessage({ data: settings({ notes: 1 }) })
          node.port.onmessage({ data: settings({}) })
        }
        assert.ok(node.process([q === 0 ? [tone, tone] : []], [out]))
        for (const ear of out) for (const x of ear) peak = Math.max(peak, Math.abs(x))
      }
      if (action === 'none') assert.ok(peak > .001, 'the last tap had an echo')
      else assert.equal(peak, 0, action)
    }
  }
})

test('a late audio compile never pins playback or swaps an active processor', async () => {
  for (const [prepare, module] of [['prepareFourier', compiled], ['prepareEQ', await audio.prepareEQ()]]) {
    let complete, deadline, count = 0
    const backend = Object.create(WebAssembly)
    const host = load({
      WebAssembly: backend,
      setTimeout(callback, delay) {
        assert.equal(delay, 50)
        deadline = callback
        return 1
      },
      clearTimeout() {},
    })
    // Isolate this program from Tape and Warp startup in the same bundle.
    backend.compile = () => {
      count++
      return new Promise(resolve => { complete = resolve })
    }
    const first = host[prepare](), second = host[prepare]()
    assert.equal(count, 1)
    deadline()
    assert.deepEqual(await Promise.all([first, second]), [undefined, undefined])
    assert.equal(await host[prepare](), undefined)
    complete(module)
    await Promise.resolve()
    assert.equal(await host[prepare](), module)
    assert.equal(count, 1)
  }
})

test('the shared loader keeps the default deadline and exposes a late module to future nodes', async () => {
  const backend = Object.create(WebAssembly)
  const deadlines = []
  const host = load({ WebAssembly: backend, setTimeout(callback, delay) {
    deadlines.push({ callback, delay })
    return deadlines.length
  }, clearTimeout() {} })
  // Bundle startup can prepare unrelated Tape and Warp programs. Start
  // observing after that point and exercise a distinct, empty Wasm module.
  deadlines.length = 0
  const key = 'AGFzbQEAAAA='
  let complete, count = 0
  backend.compile = bytes => {
    count++
    return new Promise(resolve => { complete = () => resolve(new WebAssembly.Module(bytes)) })
  }
  const first = host.prepareAudioKernel(key), second = host.prepareAudioKernel(key)
  assert.equal(count, 1)
  assert.equal(deadlines.length, 1)
  assert.equal(deadlines[0].delay, 250)
  deadlines[0].callback()
  assert.deepEqual(await Promise.all([first, second]), [undefined, undefined])
  assert.equal(await host.prepareAudioKernel(key), undefined)
  assert.equal(host.compiledAudioKernel(key), undefined)
  complete()
  await Promise.resolve()
  const available = host.compiledAudioKernel(key)
  assert.ok(available instanceof WebAssembly.Module)
  assert.equal(await host.prepareAudioKernel(key), available)
  assert.equal(await first, undefined)
  assert.equal(count, 1)
})

test('module retry preserves a real node error and never retries an ordinary node', () => {
  const attempts = []
  class BrokenNode {
    constructor(ctx, name, options) {
      attempts.push(options)
      throw Error(options.processorOptions?.fast ? 'clone' : 'missing processor')
    }
  }
  const host = load({ AudioWorkletNode: BrokenNode })
  const options = Object.freeze({ numberOfInputs: 1 })
  assert.throws(() => host.kernelNode({}, 'broken', options, { fast: compiled }), /missing processor/)
  assert.throws(() => host.kernelNode({}, 'broken', options), /missing processor/)
  assert.equal(attempts.length, 3)
  assert.equal(attempts[0].processorOptions.fast, compiled)
  assert.equal(attempts[1], options)
  assert.equal(attempts[2], options)
})
