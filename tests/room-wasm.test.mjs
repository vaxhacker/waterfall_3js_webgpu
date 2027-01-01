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
  name: 'MISTBANK', source: audio.mistbankSource('room'), kernels: ['mistLate', 'spread'],
  frame: { ...audio.mistbank.defaults, ...audio.mistbankPresets['Piano alcove'],
    audioTempo: 120, audioMistMix: 100, cubicRoomModulation: true },
}
const dub = {
  name: 'SPACEDUB', source: audio.dubSource(), kernels: ['six'],
  frame: { ...audio.spaceDefaults, ...audio.spacePresets.SPACEDUB['Phaser · Low tide'],
    audioTempo: 120, audioDubMix: 100 },
}

// Evaluate the actual minified worklet in its own realm. Count calls through
// the real compiled exports so two copies silently using JS cannot pass.
function worklet(effect, sampleRate, mode = 'fast') {
  const calls = { mistLate: 0, spread: 0, six: 0 }
  const backend = Object.create(WebAssembly)
  backend.Instance = class {
    constructor(module, imports) {
      const { exports } = new WebAssembly.Instance(module, imports)
      this.exports = mode === 'older' ? {} : { ...exports }
      if (mode === 'older') return
      for (const key of effect.kernels) {
        this.exports[key] = (...args) => {
          const result = exports[key](...args)
          // Simulate a late trap after the kernel already wrote its history.
          if (++calls[key] === 2049) {
            if (mode === key) throw new WebAssembly.RuntimeError(key)
            if (mode === `partial-${key}`) {
              // Interrupt after all history writes but before the second
              // output. Replaying this sample must not advance the tail twice.
              new Float64Array(imports.env.memory.buffer, 0, 2)[1] = NaN
              throw new WebAssembly.RuntimeError(key)
            }
          }
          return result
        }
      }
    }
  }
  if (mode === 'limited') backend.Memory = class {
    constructor() { throw new RangeError('memory denied') }
  }
  let Processor
  runInNewContext(effect.source, {
    WebAssembly: backend, sampleRate, currentTime: 0,
    AudioWorkletProcessor: class { port = { postMessage(data) { this.reading = structuredClone(data) } } },
    registerProcessor(_name, ctor) { Processor = ctor },
  })
  function create(frame = effect.frame) {
    const options = mode === 'js' ? frame : { ...frame, fourierModule }
    const node = new Processor({ processorOptions: structuredClone(options) })
    const send = data => node.port.onmessage({ data })
    return {
      edit(patch) { send({ ...frame, ...patch }) },
      render(input, n) {
        const out = [new Float32Array(n), new Float32Array(n)]
        assert.equal(node.process([input], [out]), true)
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

function compare(effect, rate, edits, modes) {
  const engines = modes.map(mode => worklet(effect, rate, mode))
  const nodes = engines.map(engine => engine.create())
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
    for (let k = 1; k < nodes.length; k++) {
      assert.deepEqual(nodes[k].render(input, n), reference, `${effect.name} ${rate} ${modes[k]} at frame ${at}`)
    }
    at += n
  }
  assert.ok(heard.every(Boolean))
  for (const [i, engine] of engines.entries()) for (const key of effect.kernels) {
    if (modes[i] === 'fast') assert.ok(engine.calls[key] > 2049, key)
    else assert.equal(engine.calls[key], 0, modes[i])
  }
}

test('every MISTBANK program keeps its wet impulse and meter response', () => {
  const rate = 32000
  const js = worklet(room, rate, 'js'), fast = worklet(room, rate)
  for (const [name, patch] of Object.entries(audio.mistbankPresets)) {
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
  for (const rate of [44100, 96000]) compare(room, rate, edits, ['js', 'fast'])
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
  for (const rate of [44100, 96000]) compare(dub, rate, edits, ['js', 'fast'])
})

for (const effect of [room, dub]) {
  test(`${effect.name} preserves wet audio and readings with missing exports or denied memory`, () => {
    compare(effect, 48000, {}, ['js', 'fast', 'older', 'limited'])
  })

  test(`${effect.name} retires a trapped export without disabling a second insert`, () => {
    for (const key of effect.kernels) for (const mode of [key, `partial-${key}`]) {
      const { create, calls } = worklet(effect, 48000, mode)
      const first = create(), reference = worklet(effect, 48000, 'js').create()
      const input = [Float32Array.from({ length: 128 }, (_, i) => .2 * Math.cos(i))]
      let heard = false
      for (let i = 0; i < 48; i++) {
        const actual = first.render(input, 128)
        assert.deepEqual(actual, reference.render(input, 128), `${mode} trap at block ${i}`)
        if (i > 32) heard ||= actual.out[0].some(x => Math.abs(x) > 1e-6)
      }
      assert.ok(heard, key)
      assert.equal(calls[key], 2049)
      const second = create()
      for (let i = 0; i < 32; i++) {
        const { out } = second.render([], 128)
        assert.ok(out.every(channel => channel.every(x => x === 0)), key)
      }
      assert.ok(calls[key] > 2049, key)
    }
  })
}
