import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modules } from './music-dsp.mjs'

const { design, room, fft, studio, barrier, kernel } = await modules({
  studio: '@waterfallsim/studio/scene/studio-insert',
  barrier: '@waterfallsim/sdk/audio/render',
  kernel: '@waterfallsim/sdk/audio/kernel',
  design: '@waterfallsim/studio/scene/mistbank-design',
  room: '@waterfallsim/studio/scene/mistbank-processor',
  fft: '@waterfallsim/sdk/audio/fourier',
})
const fourierModule = await fft.prepareFourier()
const frame = {
  ...design.mistbank.defaults, ...design.mistbankPresets['Copper staircase'],
  cubicRoomModulation: true, audioTempo: 120, audioMistMix: 100, audioMistPre: 0,
}
const kernels = ['mistLate', 'spread']
const failureAt = 2048 + 65

// Count real compiled calls. An accidental switch to the offline reference
// would otherwise null perfectly against itself. Wrap only during construction
// and restore the realm before any other processor can borrow the hooks.
function instrument(rate, target, fault) {
  const { Instance, Memory } = WebAssembly
  const calls = { mistLate: 0, spread: 0 }
  if (fault === 'memory') WebAssembly.Memory = class {
    constructor() { throw new RangeError('memory denied') }
  }
  WebAssembly.Instance = class {
    constructor(module, imports) {
      if (fault === 'link') throw new WebAssembly.LinkError('instance refused')
      const { exports } = new Instance(module, imports)
      this.exports = { ...exports }
      for (const key of kernels) {
        if (target === key && fault === 'missing') {
          delete this.exports[key]
          continue
        }
        const output = new Float64Array(imports.env.memory.buffer, 0, 2)
        this.exports[key] = (...args) => {
          calls[key]++
          if (target !== key || calls[key] !== failureAt) return exports[key](...args)
          // Both ABIs put the f64 stereo return in the first sixteen bytes.
          // Exercise a stale pair, an incomplete write and an invalid result.
          if (fault === 'stale') return
          if (fault === 'partial') {
            output[0] = .25
            throw new WebAssembly.RuntimeError('partial write')
          }
          exports[key](...args)
          if (fault === 'trap') throw new WebAssembly.RuntimeError('after both writes')
          output[1] = Infinity
        }
      }
    }
  }
  try {
    return { unit: room.makeMistbank(rate, { ...frame, fourierModule }), calls }
  } finally {
    WebAssembly.Instance = Instance
    WebAssembly.Memory = Memory
  }
}

function render(unit, time, n, l, r) {
  const left = new Float32Array(n), right = new Float32Array(n)
  unit.process(time, l, r, left, right)
  return { left, right, meter: unit.meter.slice() }
}

test('Music MISTBANK uses both compiled paths on every frame and nulls against the offline room', () => {
  assert.ok(fourierModule instanceof WebAssembly.Module)
  for (const rate of [44100, 48000, 96000, 192000]) {
    const reference = room.makeMistbank(rate, frame)
    const { unit, calls } = instrument(rate)
    const sizes = [128, 1, 127, 257, 511]
    const heard = [false, false]
    let at = 0
    for (let i = 0; i < 192; i++) {
      const n = sizes[i % sizes.length]
      if (i === 32 || i === 80 || i === 112) {
        const edit = { ...frame, audioMistFocus: i === 32 ? 0 : 65, audioMistMatch: i === 80 ? 0 : 100,
          audioMistBuildup: i === 80 ? 700 : 12, audioMistLateSize: i === 32 ? 97 : 24, audioMistLateMotion: 93 }
        reference.update(edit)
        unit.update(edit)
      }
      const l = i < 96 ? Float32Array.from({ length: n }, (_, k) => .27 * Math.sin((at + k) * .09)) : undefined
      const r = i < 96 && i % 3 ? Float32Array.from({ length: n }, (_, k) => .15 * Math.cos((at + k) * .14)) : undefined
      const expected = render(reference, at / rate, n, l, r)
      const actual = render(unit, at / rate, n, l, r)
      assert.deepEqual(actual, expected, 'MISTBANK ' + rate + ' Hz at frame ' + at)
      for (const [side, samples] of [actual.left, actual.right].entries()) {
        assert.ok(samples.every(Number.isFinite))
        if (i >= 96 && samples.some(v => Math.abs(v) > 1e-6)) heard[side] = true
      }
      assert.ok(actual.meter.every(Number.isFinite))
      at += n
    }
    assert.ok(heard.every(Boolean), 'both tails must be audible')
    assert.deepEqual(calls, { mistLate: at, spread: at })
  }
})

test('selecting a compiled MISTBANK rejects a refused instance or either missing export', () => {
  assert.throws(() => instrument(48000, undefined, 'link'), /instance refused/)
  assert.throws(() => instrument(48000, undefined, 'memory'), /memory denied/)
  for (const key of kernels) assert.throws(() => instrument(48000, key, 'missing'), new RegExp(key))
})

test('MISTBANK stops on the exact failed frame even after a partial or complete output write', () => {
  for (const key of kernels) for (const fault of ['partial', 'trap', 'stale', 'invalid']) {
    const { unit, calls } = instrument(48000, key, fault)
    const x = new Float32Array(2048)
    x[0] = .5
    render(unit, 0, x.length, x)
    assert.equal(calls[key], 2048)
    const reason = fault === 'partial' ? /partial write/ : fault === 'trap' ? /after both writes/ : new RegExp(key)
    // Fail halfway through a live block. Neither the rendered prefix nor
    // the host's old contents in the second half should reach the caller.
    const left = new Float32Array(128).fill(.75), right = left.slice()
    const run = () => unit.process(x.length / 48000, undefined, undefined, left, right)
    assert.throws(run, reason, key + ' / ' + fault)
    assert.ok(left.every(v => v === 0) && right.every(v => v === 0))
    assert.equal(calls[key], failureAt)
    const stopped = { ...calls }
    assert.throws(run, reason)
    assert.deepEqual(calls, stopped, 'a damaged room must stay stopped')
  }
})

test('a failed Music room cannot pass dry audio, reopen on automation or complete an export', async t => {
  const old = globalThis.AudioWorkletNode
  const failures = []
  const off = kernel.onAudioKernelFailure(error => failures.push(error.message))
  t.after(() => {
    off()
    if (old) globalThis.AudioWorkletNode = old
    else delete globalThis.AudioWorkletNode
  })
  for (const fault of ['load', 'clone', 'startup', 'live', 'offline']) {
    const signals = []
    let worklet, requests = 0
    const ctx = {
      currentTime: 0, sampleRate: 48000, state: 'running',
      audioWorklet: { async addModule() {
        requests++
        if (fault === 'load') throw Error('denied')
      } },
      createGain() {
        const gain = { value: 1, setValueAtTime(value) { this.value = value } }
        signals.push(gain)
        return { context: ctx, gain, connect: node => node, disconnect() {} }
      },
    }
    if (fault === 'offline') Object.assign(ctx, { state: 'suspended', startRendering() {}, length: 4096 })
    globalThis.AudioWorkletNode = function Worklet(_, id, { processorOptions }) {
      assert.equal(id, 'cascade-mistbank')
      assert.ok(processorOptions.fourierModule instanceof WebAssembly.Module)
      if (fault === 'clone') throw new DOMException('cannot transfer', 'DataCloneError')
      const port = { postMessage() {}, close() {} }
      worklet = { port, connect: node => node, disconnect() {} }
      if (fault !== 'offline') queueMicrotask(() => {
        if (fault === 'startup') worklet.onprocessorerror()
        else port.onmessage({ data: { roomReady: true } })
      })
      return worklet
    }
    const prior = failures.length
    const { unit, update } = studio.studioInsert.MISTBANK('Master', { context: ctx })
    const s = { cubicRoomModulation: true, audioTempo: 120, audioFxMasterMistMix: 100 }
    try {
      update(s, true, 1)
      const [, dry, wet] = signals
      assert.equal(dry.value, 0)
      if (fault === 'live' || fault === 'offline') {
        // Offline startup must return before the constructor can reply.
        await unit.ready
        assert.equal(wet.value, 1)
        worklet.onprocessorerror()
      }
      await assert.rejects(unit.ready, /MISTBANK/)
      update({ ...s, audioFxMasterMistBuildup: 88 }, true, 1)
      await assert.rejects(unit.ready, /MISTBANK/)
      assert.equal(requests, 1)
      assert.equal(dry.value, 0)
      assert.equal(wet.value, 0)
      assert.equal(unit.read().state, 'unavailable')
      assert.ok(failures.slice(prior).some(reason => reason.includes('MISTBANK')))
      if (fault === 'offline') await assert.rejects(barrier.finishAudioRender(ctx), /MISTBANK/)
    } finally { unit.close() }
  }
})
