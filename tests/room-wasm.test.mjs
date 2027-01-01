import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { prepareFourier } from './src/audio/fourier'
    export { mistbank, mistbankPresets, mistbankTimes } from './src/sim/mistbank-design'
    export { mistbankSource } from './src/sim/mistbank-processor'
    export { spaceDefaults, spacePresets } from './src/sim/space-design'
    export { dubSource } from './src/sim/space-insert'
  ` },
  bundle: true, minify: true, write: false, target: 'es2022', format: 'iife', globalName: 'audio',
})
const audio = runInNewContext(`${outputFiles[0].text}\naudio`, { atob, WebAssembly })
const fourierModule = await audio.prepareFourier()
const room = {
  name: 'MISTBANK', source: audio.mistbankSource('room', true),
  reference: audio.mistbankSource('room'), kernels: ['mistLate', 'spread'],
  frame: { ...audio.mistbank.defaults, ...audio.mistbankPresets['Piano alcove'],
    audioTempo: 120, audioMistMix: 100, cubicRoomModulation: true },
}
const dub = {
  name: 'SPACEDUB', source: audio.dubSource(true), reference: audio.dubSource(), kernels: ['six'],
  frame: { ...audio.spaceDefaults, ...audio.spacePresets.SPACEDUB['Phaser · Low tide'],
    audioTempo: 120, audioDubMix: 100 },
}

// Inject faults after the first 16 blocks, halfway through the next one.
// The entire affected block must be discarded, including already-written audio.
const faultAt = 16 * 128 + 65

// Scalar comparisons use their own source and never receive a module.
// Every other run loads the production strip, even the missing-module test.
function worklet(effect, sampleRate, mode = 'fast') {
  const calls = { mistLate: 0, spread: 0, six: 0 }
  const backend = Object.create(WebAssembly)
  backend.Instance = class {
    constructor(module, imports) {
      if (mode === 'refused') throw new WebAssembly.LinkError('instance denied')
      const { exports } = new WebAssembly.Instance(module, imports)
      this.exports = { ...exports }
      for (const key of effect.kernels) {
        if (mode === `missing-${key}`) {
          delete this.exports[key]
          continue
        }
        this.exports[key] = (...args) => {
          const inject = ++calls[key] === faultAt
          if (inject && mode === `partial-${key}`) {
            // A stale right value must not look like a second fresh output.
            new Float64Array(imports.env.memory.buffer, 0, 2)[0] = .125
            return
          }
          const result = exports[key](...args)
          if (inject && mode === `trap-${key}`) throw new WebAssembly.RuntimeError(key)
          return result
        }
      }
    }
  }
  if (mode === 'limited') backend.Memory = class {
    constructor() { throw new RangeError('memory denied') }
  }
  let Processor
  runInNewContext(mode === 'js' ? effect.reference : effect.source, {
    WebAssembly: backend, sampleRate, currentTime: 0,
    AudioWorkletProcessor: class {
      port = {
        failures: [],
        postMessage(data) {
          if (typeof data?.kernelFailure === 'string') this.failures.push(data.kernelFailure)
          else this.reading = structuredClone(data)
        },
      }
    },
    registerProcessor(_name, ctor) { Processor = ctor },
  })
  function create(frame = effect.frame) {
    const options = mode === 'js' || mode === 'missing' ? frame : { ...frame, fourierModule }
    const node = new Processor({ processorOptions: structuredClone(options) })
    const send = data => node.port.onmessage?.({ data })
    return {
      edit(patch) { send({ ...frame, ...patch }) },
      close() {
        send('close')
        assert.equal(node.process([], []), false)
        const ear = new Float32Array(128).fill(1)
        assert.equal(node.process([], [[ear]]), false)
        assert.deepEqual(ear, new Float32Array(128))
        assert.deepEqual(node.port.failures, [])
      },
      stopped(input) {
        const out = [new Float32Array(128), new Float32Array(128)]
        assert.equal(node.process([input], [out]), false, mode)
        for (const ear of out) assert.deepEqual(ear, new Float32Array(128), mode)
        assert.equal(node.port.failures.length, 1, mode)
        assert.match(node.port.failures[0], /\S/, mode)
      },
      render(input, n) {
        const out = [new Float32Array(n), new Float32Array(n)]
        assert.equal(node.process([input], [out]), true)
        assert.deepEqual(node.port.failures, [])
        send('read')
        const reading = node.port.reading
        const meter = ArrayBuffer.isView(reading) ? reading : reading.values
        assert.ok(out.every(channel => channel.every(Number.isFinite)) && meter.every(Number.isFinite))
        return { out, reading }
      },
    }
  }
  return { create, calls }
}

function compare(effect, rate, edits) {
  const js = worklet(effect, rate, 'js'), fast = worklet(effect, rate)
  const nodes = [js.create(), fast.create()]
  const heard = [false, false]
  const sizes = [128, 1, 127, 129, 257, 511]
  for (let i = 0, at = 0; i < 96; i++) {
    if (edits[i]) for (const node of nodes) node.edit(edits[i])
    const n = sizes[i % sizes.length]
    // Alternate mono and stereo, then drain both wet paths with no input.
    const input = i >= 72 ? [] : [.09, .17].slice(0, i % 3 ? 2 : 1).map(step =>
      Float32Array.from({ length: n }, (_, j) => .4 * Math.sin((at + j) * step)))
    if (i === 4) input[0][10] = NaN
    const reference = nodes[0].render(input, n)
    for (const [c, channel] of reference.out.entries()) heard[c] ||= channel.some(x => Math.abs(x) > 1e-6)
    assert.deepEqual(nodes[1].render(input, n), reference, `${effect.name} ${rate} at frame ${at}`)
    at += n
  }
  assert.ok(heard.every(Boolean))
  for (const key of effect.kernels) {
    assert.ok(fast.calls[key] > faultAt, key)
    assert.equal(js.calls[key], 0, key)
  }
}

test('every MISTBANK program keeps its wet impulse and meter response', () => {
  const rate = 32000
  const js = worklet(room, rate, 'js'), fast = worklet(room, rate)
  const presets = Object.entries(audio.mistbankPresets)
  assert.ok(presets.length >= 15)
  for (const [name, patch] of presets) {
    const frame = { ...room.frame, ...patch, audioMistMix: 100 }
    const n = Math.ceil((audio.mistbankTimes(frame).pre + .2) * rate)
    const input = [new Float32Array(n), new Float32Array(n)]
    input[0][0] = .6
    input[1][71] = -.3
    const before = { ...fast.calls }
    const expected = js.create(frame).render(input, n)
    assert.deepEqual(fast.create(frame).render(input, n), expected, name)
    assert.ok(expected.out.every(ear => ear.some(x => Math.abs(x) > 1e-7)), name)
    assert.ok(fast.calls.mistLate > before.mistLate, name)
    assert.equal(fast.calls.spread > before.spread, frame.audioMistBuildup > 0, name)
  }
})

test('MISTBANK matches JS through retiming, clearing Buildup and re-enabling it during a tail', () => {
  const edits = {
    4: { audioMistBuildup: 700, audioMistLateSize: 98, audioMistLateMotion: 100 },
    6: { audioMistBuildup: 699, audioMistLateSize: 33, audioMistLateCut: 0 },
    9: { audioMistBuildup: 1, audioMistLateDiffusion: 100, loudness: .37 },
    28: { audioMistBuildup: 0 },
    48: { ...audio.mistbankPresets['Snare gallery'], audioMistMix: 100 },
    69: { audioMistBuildup: 0 },
    84: { audioMistBuildup: 156 },
  }
  for (const rate of [44100, 96000]) compare(room, rate, edits)
})

test('SPACEDUB matches JS through circuit changes, phaser resets and stereo feedback', () => {
  const edits = {
    3: audio.spacePresets.SPACEDUB['Phaser · Lockstep'],
    8: { audioEchoMachine: 0 },
    24: audio.spacePresets.SPACEDUB['Phaser · Slow crossing'],
    37: { audioEchoCross: 100, audioEchoFeedback: 108, audioDubCenter: 9600 },
    56: { audioEchoMachine: 5 },
    61: { audioEchoMachine: 7 },
  }
  for (const rate of [44100, 96000]) compare(dub, rate, edits)
})

test('every SPACEDUB phaser preserves both impulse channels and the meter', () => {
  const rate = 48000, n = 4096
  const js = worklet(dub, rate, 'js'), fast = worklet(dub, rate)
  const presets = Object.entries(audio.spacePresets.SPACEDUB).filter(([, patch]) => patch.audioEchoMachine === 7)
  assert.ok(presets.length >= 3)
  for (const [name, patch] of presets) {
    const frame = { ...dub.frame, ...patch, audioDubMix: 100 }
    const input = [new Float32Array(n), new Float32Array(n)]
    input[0][0] = .6
    input[1][71] = -.3
    const before = fast.calls.six
    const expected = js.create(frame).render(input, n)
    assert.deepEqual(fast.create(frame).render(input, n), expected, name)
    assert.ok(expected.out.every(ear => ear.some(x => Math.abs(x) > 1e-7)), name)
    assert.equal(fast.calls.six - before, n, name)
  }
})

for (const effect of [room, dub]) {
  const input = [Float32Array.from({ length: 128 }, (_, i) => .2 * Math.cos(i))]
  test(`${effect.name} can close after its outputs disconnect`, () => {
    worklet(effect, 48000).create().close()
  })

  test(`${effect.name} rejects a missing module, missing exports, refused instance or denied memory`, () => {
    for (const mode of ['missing', 'limited', 'refused', ...effect.kernels.map(key => `missing-${key}`)]) {
      const { create, calls } = worklet(effect, 48000, mode)
      const failed = create()
      failed.stopped(input)
      failed.edit({ audioTempo: 135 })
      failed.stopped(input)
      assert.equal(Math.max(...Object.values(calls)), 0, mode)
    }
  })

  test(`${effect.name} stops on traps or incomplete writes without silencing its sibling`, () => {
    for (const key of effect.kernels) for (const mode of [`trap-${key}`, `partial-${key}`]) {
      const { create, calls } = worklet(effect, 48000, mode)
      const first = create(), sibling = create(), reference = worklet(effect, 48000, 'js').create()
      for (let i = 0; i < 16; i++) {
        assert.deepEqual(first.render(input, 128), reference.render(input, 128), mode)
      }
      const audible = reference.render(input, 128)
      assert.ok(audible.out.some(ear => ear.subarray(0, 64).some(x => Math.abs(x) > 1e-7)), mode)
      first.stopped(input)
      assert.equal(calls[key], faultAt, mode)
      const stopped = { ...calls }
      first.edit({ audioTempo: 90 })
      first.stopped(input)
      assert.deepEqual(calls, stopped, mode)

      // The other processor was already built from the same immutable module.
      // Its own state must still be pristine and its compiled exports active.
      const clean = worklet(effect, 48000, 'js').create()
      for (let i = 0; i < 20; i++) {
        assert.deepEqual(sibling.render(input, 128), clean.render(input, 128), mode)
      }
      assert.equal(calls[key], faultAt + 20 * 128, mode)
    }
  })
}
