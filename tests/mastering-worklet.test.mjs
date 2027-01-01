import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { contents: `
    export { masteringProcessor, masteringSource } from './packages/waterfall-core/src/audio/mastering-worklet'
    export { masterCoefficients } from './packages/waterfall-core/src/audio/mastering'
  `, resolveDir: process.cwd() },
  bundle: true, write: false, format: 'esm', target: 'es2022', minify: true,
})
const { masteringProcessor, masteringSource, masterCoefficients } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

function create(sections, doubled, channels) {
  let Processor
  runInNewContext(masteringSource(), {
    AudioWorkletProcessor: class { port = {} },
    registerProcessor(name, ctor) { assert.equal(name, masteringProcessor); Processor = ctor },
  })
  return new Processor({
    outputChannelCount: doubled ? [channels, channels] : [channels], processorOptions: { sections, doubled },
  })
}

// Independent direct form I at the design rate. No split into phases here.
function reference(input, sections) {
  let signal = input
  for (const [b0, b1, b2, , a1, a2] of sections) {
    const out = new Float64Array(signal.length)
    for (let i = 0; i < signal.length; i++) {
      out[i] = b0 * signal[i] + b1 * (signal[i - 1] ?? 0) + b2 * (signal[i - 2] ?? 0)
        - a1 * (out[i - 1] ?? 0) - a2 * (out[i - 2] ?? 0)
    }
    signal = out
  }
  return signal
}

test('Minified recursive EQ preserves both phases, channel isolation and state across unequal blocks', () => {
  for (const factor of [1, 2]) for (const count of [1, 2, 3, 8]) {
    const sections = Array.from({ length: count }, (_, i) => masterCoefficients(i % 2
      ? { type: 'lowshelf', hz: 590 + i * 50, gain: -8, q: .7 }
      : { type: 'peaking', hz: 1250 + i * 90, gain: 6, q: 3 }, 48000 * factor))
    const node = create(sections, factor === 2, 2)
    const source = Float32Array.from({ length: 512 }, (_, i) => Math.sin(i * .05))
    const expected = reference(Float64Array.from({ length: 512 * factor },
      (_, i) => i % factor === 0 ? source[i / factor] : 0), sections)
    // A partial quantum and the final single frame of a larger callback
    // must be emitted immediately, with no extra rounding at block edges.
    const whole = Array.from({ length: factor }, () => [new Float32Array(source.length)])
    create(sections, factor === 2, 1).process([[source]], whole)
    let offset = 0
    for (const length of [1, 63, 191, 257]) {
      const input = source.subarray(offset, offset + length)
      const output = Array.from({ length: factor }, () => [new Float32Array(length), new Float32Array(length)])
      assert.equal(node.process([[input, new Float32Array(length)]], output), true)
      for (let phase = 0; phase < factor; phase++) {
        const [left, right] = output[phase]
        assert.ok(right.every(sample => sample === 0))
        assert.deepEqual(left, whole[phase][0].subarray(offset, offset + length))
        assert.ok(left.every((value, i) => Math.abs(value - expected[(offset + i) * factor + phase]) < 1e-6))
      }
      offset += length
    }
    node.port.onmessage({ data: 'close' })
    assert.equal(node.process([[]], []), false)
  }
})

test('A short source excites the entire 20 Hz resonance, even after the input disconnects', () => {
  const rate = 48000
  const section = masterCoefficients({ type: 'peaking', hz: 20, gain: 24, q: 20 }, rate)
  const node = create([section], false, 1)
  const impulse = new Float32Array(128)
  impulse.set([1, NaN, Infinity])
  const block = new Float32Array(128)
  let real = 0, imag = 0
  for (let offset = 0; offset < 12 * rate; offset += block.length) {
    block.fill(0)
    assert.ok(node.process(offset === 0 ? [[impulse]] : [[]], [[block]]))
    for (let i = 0; i < block.length; i++) {
      const angle = (offset + i) * 2 * Math.PI * 20 / rate
      real += block[i] * Math.cos(angle)
      imag -= block[i] * Math.sin(angle)
    }
  }
  const db = 20 * Math.log10(Math.hypot(real, imag))
  assert.ok(Math.abs(db - 24) < .005, db)
})

test('one channel can drop out and rejoin without losing its tail or contaminating the other ear', () => {
  // Use the same signal as an uninterrupted control, replacing missing
  // samples with explicit silence. A one-channel block must still advance
  // the other ear's filter history for every high-rate phase.
  for (const doubled of [false, true]) {
    const sections = [
      { type: 'peaking', hz: 83, gain: 18, q: 15 },
      { type: 'highshelf', hz: 13500, gain: -7, q: .7 },
    ].map(s => masterCoefficients(s, doubled ? 96000 : 48000))
    const live = create(sections, doubled, 2)
    const control = create(sections, doubled, 2)
    const render = (processor, input, length) => {
      const output = Array.from({ length: doubled ? 2 : 1 }, () => [new Float32Array(length), new Float32Array(length)])
      assert.equal(processor.process([input], output), true)
      return output
    }
    for (const [block, length] of [128, 64, 256, 128, 192].entries()) {
      const left = Float32Array.from({ length }, (_, i) => .1 * Math.sin(.17 * i))
      const right = new Float32Array(length)
      if (!block || block === 4) right[3] = .4
      const expected = render(control, [left, right], length)
      const actual = render(live, block > 0 && block < 4 ? [left] : [left, right], length)
      assert.deepEqual(actual, expected)
      if (block === 2) assert.ok(actual[0][1].some(v => Math.abs(v) > 1e-5))
    }
  }
})
