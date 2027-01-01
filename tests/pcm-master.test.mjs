import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './packages/waterfall-core/src/audio/pcm-master'
    export { fourier } from '@waterfallsim/sdk/audio/fourier'
  ` },
  bundle: true, write: false, minify: true, platform: 'neutral', target: 'es2022', format: 'esm',
})
const { createPcmMaster, pcmFeedback, pcmCurves, pcmTapName, pcmTapSource, fourier } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const spec = { bits: 16, curve: 'TPDF', depth: 1, autoBlack: false }
const shapes = Object.keys(pcmCurves).filter(s => s.length === 1)
const signal = (n, f) => Float32Array.from({ length: n }, (_, i) => f(i))
function codes(block, bits, side) {
  const data = Buffer.from(block)
  const bytes = Math.ceil(bits / 8)
  return Array.from({ length: data.length / (2 * bytes) }, (_, i) =>
    data.readIntLE((2 * i + side) * bytes, bytes) >> (bytes * 8 - bits))
}

test('PCM WAV lengths, channel order, comparison alignment, overload and invalid-sample handling', () => {
  for (const bits of [12, 16, 20, 24]) {
    const scale = 2 ** (bits - 1), bytes = Math.ceil(bits / 8)
    const stream = createPcmMaster(44100, { ...spec, curve: 'None', bits })
    const block = stream.write(Float32Array.of(-1, .25, 1.1, NaN), Float32Array.of(.5, -.5, -10, Infinity))
    assert.deepEqual(codes(block, bits, 0), [-scale, scale / 4, scale - 1, 0])
    assert.deepEqual(codes(block, bits, 1), [scale / 2, -scale / 2, -scale, 0])
    const h = Buffer.from(stream.finish())
    assert.equal(h.toString('ascii', 0, 4), 'RIFF')
    assert.equal(h.toString('ascii', 8, 16), 'WAVEfmt ')
    assert.equal(h.readUInt32LE(4) + 8, h.length + block.length)
    assert.equal(h.readUInt16LE(22), 2)
    assert.equal(h.readUInt32LE(24), 44100)
    assert.equal(h.readUInt32LE(28), 44100 * 2 * bytes)
    assert.equal(h.readUInt16LE(32), 2 * bytes)
    assert.equal(h.readUInt16LE(34), 8 * bytes)
    assert.equal(h.toString('ascii', h.length - 8, h.length - 4), 'data')
    assert.equal(h.readUInt32LE(h.length - 4), block.length)
    if (bits % 8) {
      assert.equal(h.length, 68)
      assert.equal(h.readUInt16LE(20), 0xfffe)
      assert.equal(h.readUInt16LE(38), bits)
      assert.equal(h.readUInt32LE(40), 3)
      assert.equal(h.toString('hex', 44, 60), '0100000000001000800000aa00389b71')
      for (let i = 0; i < block.length; i += bytes) assert.equal(block[i] & 15, 0)
    } else {
      assert.equal(h.length, 44)
      assert.equal(h.readUInt16LE(20), 1)
    }
    assert.equal(stream.meter.frames, 4)
    assert.equal(stream.meter.peak, 1)
    assert.equal(stream.meter.clipped, 2)
    assert.equal(stream.meter.invalid, 2)
    assert.throws(() => stream.write(new Float32Array(1)), RangeError)
  }
  for (const bad of [{ bits: 8 }, { depth: NaN }, { depth: 1.1 }, { curve: 'other' }])
    assert.throws(() => createPcmMaster(48000, { ...spec, ...bad }), RangeError)
  assert.throws(() => createPcmMaster(0, spec), RangeError)
})

test('TPDF recovers a quarter-step sine with independent, bounded stereo noise', () => {
  const n = 65536
  const tone = signal(n, i => .25 * Math.sin(2 * Math.PI * i * 1361 / n) / 32768)
  const rounded = createPcmMaster(48000, { ...spec, curve: 'None' }).write(tone)
  assert.ok(rounded.every(x => x === 0))
  const block = createPcmMaster(48000, spec).write(tone)
  const l = codes(block, 16, 0), r = codes(block, 16, 1)
  let energy = 0, cross = 0, recovered = 0
  for (let i = 0; i < n; i++) {
    const x = tone[i] * 32768
    const error = l[i] - x
    energy += error * error
    cross += error * (r[i] - x)
    recovered += l[i] * x * 8
  }
  assert.ok(Math.abs(energy / n - .25) < .01)
  assert.ok(Math.abs(cross / n) < .007)
  assert.ok(Math.abs(recovered / n - .25) < .012)
})

test('six distinct rate-dependent transfer functions shape dither and preserve depth-zero parity across blocks', () => {
  assert.equal(shapes.length, 6)
  const silent = new Float32Array(32768)
  const transform = fourier(silent.length)
  const flat = createPcmMaster(48000, spec).write(silent)
  function midEnergy(block) {
    const real = Float64Array.from(codes(block, 16, 0)), imag = new Float64Array(real.length)
    transform(real, imag)
    let sum = 0
    for (let i = 0; i < real.length / 2; i++) {
      const hz = i * 48000 / real.length
      if (hz >= 1500 && hz <= 4500) sum += real[i] ** 2 + imag[i] ** 2
    }
    return sum
  }
  const before = midEnergy(flat)
  for (const rate of [8000, 44100, 48000, 88200, 96000, 176400, 192000]) {
    const designs = new Set()
    for (const curve of shapes) {
      const taps = pcmFeedback(rate, curve, 1)
      assert.ok(taps.every(Number.isFinite))
      assert.notDeepEqual(taps, pcmFeedback(rate + 100, curve, 1))
      assert.deepEqual(taps.map(v => .5 * v), pcmFeedback(rate, curve, .5))
      designs.add(taps.join(','))
    }
    assert.equal(designs.size, 6)
  }
  for (const curve of shapes) {
    const format = { ...spec, curve }
    const whole = createPcmMaster(48000, format)
    const block = whole.write(silent)
    assert.deepEqual(createPcmMaster(48000, { ...format, depth: 0 }).write(silent), flat)
    assert.ok(midEnergy(block) < before, 'mid-band noise ' + curve)
    const split = createPcmMaster(48000, format)
    for (let i = 0; i < silent.length; i += 401) {
      const part = split.write(silent.subarray(i, i + 401))
      assert.deepEqual(part, block.subarray(i * 4, i * 4 + part.length))
    }
    assert.deepEqual(whole.finish(), split.finish())
    assert.deepEqual(whole.meter, split.meter)
    assert.equal(split.meter.clipped, 0)
  }
})

test('auto black waits for sustained exact silence, post-quantization peak includes intersample overs', () => {
  const x = createPcmMaster(48000, { ...spec, autoBlack: true, curve: 'C' })
  assert.ok(x.write(new Float32Array(256)).every(v => v === 0))
  const quiet = new Float32Array(2000).fill(1e-16)
  const block = x.write(quiet, new Float32Array(2000))
  assert.ok(codes(block, 16, 0).slice(-256).some(v => v !== 0))
  assert.ok(codes(block, 16, 1).every(v => v === 0))
  const gap = x.write(new Float32Array(2048))
  assert.ok(gap.subarray(0, 512).some(v => v !== 0))
  assert.ok(gap.subarray(960 * 4).every(v => v === 0))
  const peak = createPcmMaster(48000, { ...spec, curve: 'None' })
  peak.write(signal(1024, i => i % 4 < 2 ? .75 : -.75))
  peak.finish()
  assert.equal(peak.meter.peak, .75)
  assert.ok(peak.meter.truePeak > 1)
  assert.equal(peak.meter.clipped, 0)
})

test('input-only worklet flushes complete and partial chunks once on stop or cap, including mono', () => {
  const messages = []
  let Capture
  const realm = {
    currentFrame: 0,
    registerProcessor(name, ctor) { assert.equal(name, pcmTapName); Capture = ctor },
    AudioWorkletProcessor: class {
      port = { postMessage(data, transfer) { messages.push(structuredClone(data, { transfer })) } }
    },
  }
  runInNewContext(pcmTapSource(), realm)
  const capture = new Capture({ processorOptions: { frames: 4101 } })
  const l = new Float32Array(128).fill(.25), r = l.map(v => -v)
  assert.equal(capture.process([[]]), true)
  for (let i = 0; i < 32; i++) assert.equal(capture.process([[l, r]]), true)
  assert.equal(capture.process([[l]]), false)
  capture.port.onmessage({ data: 'stop' })
  assert.deepEqual(messages.map(m => [m.at, m.done]), [[4096, false], [5, true]])
  assert.equal(messages[0].right[4095], -.25)
  assert.equal(messages[1].right[4], .25)
  const stop = new Capture({ processorOptions: { frames: 8192 } })
  stop.process([[r]])
  realm.currentFrame += 128
  stop.process([[]])
  stop.port.onmessage({ data: 'stop' })
  assert.equal(stop.process([[l]]), false)
  assert.equal(messages.length, 3)
  assert.equal(messages[2].at, 256)
  assert.equal(messages[2].right[127], -.25)
  assert.equal(messages[2].right[128], 0)
  assert.ok(messages[2].done)
})
