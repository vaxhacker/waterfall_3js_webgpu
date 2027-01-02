import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { contents: `
    export * from './src/audio/spectral-eq'
    export { masterCoefficients } from './src/audio/mastering'
    export { fourier, prepareFourier } from './src/audio/fourier'
  `, resolveDir: process.cwd() },
  bundle: true, write: false, format: 'esm', target: 'es2022', minify: true,
})
const {
  fourier, masterCoefficients, prepareFourier, spectralDelay, spectralEQ, spectralMove, spectralProcessor, spectralSource, spectralWeight,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const rate = 48000, delay = spectralDelay(rate)
const bell = { hz: 3000, q: 1, shape: 'peaking', range: -24, threshold: -40, attack: .005, release: .05 }
// Every bin moves far less than float32 can show, which forces both transforms.
const touch = { ...bell, range: -1e-7, threshold: -100 }

const db = ratio => 20 * Math.log10(ratio)
const sine = (length, hz, amplitude, fs = rate) =>
  Float32Array.from({ length }, (_, i) => amplitude * Math.sin(2 * Math.PI * hz * i / fs))
const add = (...parts) => parts[0].map((_, i) => parts.reduce((sum, part) => sum + part[i], 0))
function noise(length, amplitude, seed) {
  let state = seed
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
  return Float32Array.from({ length }, () => amplitude * (random() + random() + random() - 1.5) * 2)
}
function render(dsp, input, block = 128) {
  const output = input.map(channel => new Float32Array(channel.length))
  for (let i = 0; i < input[0].length; i += block)
    dsp.process(input.map(c => c.subarray(i, i + block)), output.map(c => c.subarray(i, i + block)))
  return output
}
// Amplitude of one tone in dB, through a Hann window over [from, to).
function tone(signal, hz, from, to, fs = rate) {
  let real = 0, imag = 0, sum = 0
  for (let i = from; i < to; i++) {
    const w = .5 - .5 * Math.cos(2 * Math.PI * (i - from) / (to - from)), angle = 2 * Math.PI * hz * i / fs
    real += signal[i] * w * Math.cos(angle)
    imag += signal[i] * w * Math.sin(angle)
    sum += w
  }
  return db(2 * Math.hypot(real, imag) / sum)
}
// Power between two frequencies in dB, from many overlapping Hann frames.
const frame = 4096, transform = fourier(frame)
function power(signal, low, high, from, to) {
  const re = new Float64Array(frame), im = new Float64Array(frame)
  let sum = 0
  for (let at = from; at + frame <= to; at += frame / 2) {
    for (let i = 0; i < frame; i++) re[i] = signal[at + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / frame))
    im.fill(0)
    transform(re, im)
    for (let k = Math.ceil(low * frame / rate); k <= high * frame / rate; k++) sum += re[k] ** 2 + im[k] ** 2
  }
  return 10 * Math.log10(sum)
}
// The largest error against the input so many samples ago.
function difference(output, input, late, from = late) {
  let worst = 0
  for (let i = from; i < output.length; i++) worst = Math.max(worst, Math.abs(output[i] - input[i - late]))
  return worst
}

test('a right-channel tail that passed during mono cannot replay when stereo returns', () => {
  for (const fs of [44100, 48000, 96000]) {
    const eq = spectralEQ(fs, [])
    const n = spectralDelay(fs)
    const zero = new Float32Array(n), hit = zero.slice()
    hit[0] = .5
    eq.process([zero, hit], [zero.slice(), zero.slice()])
    eq.process(undefined, [new Float32Array(n - 1)])
    eq.process(undefined, [new Float32Array(1)])
    const right = zero.slice()
    eq.process(undefined, [zero.slice(), right])
    assert.deepEqual(right, zero)
  }
})

test('with nothing to move the output is the input after one constant delay', () => {
  assert.deepEqual([22050, 44100, 48000, 88200, 96000, 192000].map(spectralDelay), [1024, 2048, 2048, 4096, 4096, 8192])
  for (const fs of [44100, 48000, 96000]) for (const block of [1, 77, 128, 1021, 5000]) {
    const input = [noise(20000, .5, 3), noise(20000, .5, 4)]
    for (const bands of [[], [{ ...bell, range: 0 }], [{ ...bell, threshold: 60 }], [touch, { ...touch, shape: 'lowshelf' }]]) {
      const output = render(spectralEQ(fs, bands), input, block)
      for (const [i, channel] of output.entries()) {
        assert.ok(channel.subarray(0, spectralDelay(fs)).every(v => Math.abs(v) < 1e-7))
        assert.ok(db(difference(channel, input[i], spectralDelay(fs))) < -140, `${fs} ${block}`)
      }
    }
  }
})

test('a loud tone falls by the computed move and the bed half an octave away stays', () => {
  const length = 3 * rate, bed = noise(length, .02, 5)
  // Off the transform grid as well as on it.
  for (const hz of [3000, 3011.3]) {
    const input = add(sine(length, hz, .5), bed)
    const [output] = render(spectralEQ(rate, [bell]), [input])
    const change = tone(output, hz, rate, length) - tone(input, hz, rate - delay, length - delay)
    assert.ok(Math.abs(change - spectralMove(db(.5) + 40, -24)) < .1, change)
    for (const near of [3000 / Math.SQRT2, 3000 * Math.SQRT2]) {
      const [low, high] = [near / 1.03, near * 1.03]
      const moved = power(output, low, high, rate, length) - power(input, low, high, rate - delay, length - delay)
      assert.ok(Math.abs(moved) < .1, moved)
    }
    // The part that is taken away sounds like the tone, not like a modulated copy.
    assert.ok(tone(output, hz + rate / 512, rate, length) < -60)
  }
})

test('an automatic threshold finds the same resonance at any level and leaves noise alone', () => {
  const length = 3 * rate, bed = noise(length, .1, 7)
  const auto = { hz: 20, q: .7, shape: 'highshelf', range: -24, threshold: 'auto', attack: .005, release: .1 }
  const [still] = render(spectralEQ(rate, [auto]), [bed])
  for (const hz of [300, 1000, 3000, 10000]) {
    const span = [hz / 1.1, hz * 1.1]
    const moved = power(still, ...span, rate, length) - power(bed, ...span, rate - delay, length - delay)
    assert.ok(Math.abs(moved) < .3, moved)
  }
  const ringing = add(sine(length, 3000, .3), bed)
  const cuts = [1, .1, .01].map(level => {
    const input = ringing.map(v => v * level), [output] = render(spectralEQ(rate, [auto]), [input])
    return tone(output, 3000, rate, length) - tone(input, 3000, rate, length)
  })
  assert.ok(cuts[0] < -6, cuts[0])
  for (const cut of cuts) assert.ok(Math.abs(cut - cuts[0]) < .2, cuts.join(' '))
})

test('an automatic threshold leaves the soft notes of a chord alone', () => {
  // The silence between the notes once counted as their neighbor, so soft ones were cut as far as the loud one.
  const length = 2 * rate, auto = { hz: 20, q: .7, shape: 'highshelf', range: -12, threshold: 'auto', attack: .01, release: .12 }
  const soft = [700, 850, 1150, 1400], input = add(sine(length, 1000, .25), ...soft.map(hz => sine(length, hz, .016)))
  const [output] = render(spectralEQ(rate, [auto]), [input])
  const cut = hz => tone(output, hz, rate, length) - tone(input, hz, rate, length)
  assert.ok(cut(1000) < -5, cut(1000))
  for (const hz of soft) assert.ok(cut(hz) > -2.5, hz + ' ' + cut(hz))
})

test('nothing changes outside the band, and a tone out there does not open it', () => {
  const length = 2 * rate, narrow = { ...bell, q: 4 }
  assert.equal(spectralWeight(narrow, 1000), 0)
  assert.equal(spectralWeight(narrow, 9000), 0)
  const outside = add(sine(length, 1000, .4), sine(length, 9000, .4))
  // The first frames hold the start of the tones, a click that does have energy in the band.
  assert.ok(difference(render(spectralEQ(rate, [narrow]), [outside])[0], outside, delay, rate) < 1e-7)
  const input = add(outside, sine(length, 3000, .15))
  const [output] = render(spectralEQ(rate, [narrow]), [input])
  assert.ok(tone(output, 3000, rate, length) - db(.15) < -10)
  for (const hz of [1000, 9000]) assert.ok(Math.abs(tone(output, hz, rate, length) - db(.4)) < 1e-4)
})

test('weights follow the bells and shelves of the EQ', () => {
  const response = (c, hz) => {
    const [b0, b1, b2, , a1, a2] = c, w = 2 * Math.PI * hz / 1e6
    const size = (x, y, z) => Math.hypot(x + y * Math.cos(w) + z * Math.cos(2 * w), y * Math.sin(w) + z * Math.sin(2 * w))
    return db(size(b0, b1, b2) / size(1, a1, a2))
  }
  for (const [shape, q] of [['peaking', .5], ['peaking', 4], ['lowshelf', Math.SQRT1_2], ['highshelf', Math.SQRT1_2]]) {
    const section = masterCoefficients({ type: shape, hz: 2000, q, gain: .1 }, 1e6)
    for (let hz = 50; hz < 20000; hz *= 1.1) {
      const weight = spectralWeight({ shape, hz: 2000, q }, hz)
      assert.ok(weight >= 0 && weight <= 1)
      assert.ok(Math.abs(weight - response(section, hz) / .1) < .021, `${shape} ${q} ${hz}`)
    }
  }
  assert.equal(spectralWeight(bell, 0), 0)
  assert.equal(spectralWeight({ ...bell, shape: 'lowshelf' }, 0), 1)
  assert.equal(spectralWeight({ ...bell, shape: 'highshelf' }, 0), 0)
})

test('the knee begins 3 dB below the threshold and no level passes the range', () => {
  assert.equal(spectralMove(-3, -24), 0)
  assert.equal(spectralMove(40, 0), 0)
  assert.ok(Math.abs(spectralMove(0, -24) + 24 * (1 - Math.exp(-2 / 3 * .75 / 24))) < 1e-12)
  const length = 1.5 * rate
  for (const range of [-30, -12, -3, 6, 30]) {
    let last = 0
    for (const over of [-6, -1, 0, 3, 10, 25, 38]) {
      const input = sine(length, 3000, 10 ** ((over - 40) / 20))
      const [output] = render(spectralEQ(rate, [{ ...bell, range }]), [input])
      const change = Math.sign(range) * (tone(output, 3000, rate, length) - (over - 40))
      assert.ok(Math.abs(change - Math.abs(spectralMove(over, range))) < .02, `${range} ${over} ${change}`)
      assert.ok(change > last - 1e-3 && change < Math.abs(range))
      last = change
    }
  }
})

test('tilt moves a fixed threshold and width decides how much moves with a tone', () => {
  const length = 1.5 * rate
  const change = (band, hz, level = .1) => tone(render(spectralEQ(rate, [{ ...bell, ...band, hz }]), [sine(length, hz, level)])[0],
    hz, rate, length) - db(level)
  assert.ok(Math.abs(change({ tilt: 3 }, 4000) - spectralMove(26, -24)) < .05)
  assert.ok(Math.abs(change({ tilt: 3 }, 1000) - spectralMove(20, -24)) < .05)
  assert.ok(Math.abs(change({ tilt: 3 }, 500) - spectralMove(17, -24)) < .2)
  // A quiet tone a fifth of an octave above the loud one.
  const near = 3000 * 2 ** .2, input = add(sine(length, 3000, .5), sine(length, near, 1e-3))
  const [narrow, usual, wide] = [1 / 24, 1 / 12, 1 / 2].map(width => {
    const [output] = render(spectralEQ(rate, [{ ...bell, width }]), [input])
    assert.ok(Math.abs(tone(output, 3000, rate, length) - db(.5) - spectralMove(db(.5) + 40, -24)) < .1)
    return tone(output, near, rate, length) - db(1e-3)
  })
  assert.ok(Math.abs(narrow) < .1 && Math.abs(usual) < .1 && wide < -5, [narrow, usual, wide].join(' '))
})

test('attack and release take the time they say, to within half a transform', () => {
  const on = rate / 2, full = spectralMove(db(.5) + 40, -24)
  for (const [attack, release] of [[.05, .1], [.1, .3], [.3, .8]]) {
    const off = on + rate * attack * 8, length = off + rate * release * 4
    const level = i => i >= on && i < off ? .5 : .005
    const input = Float32Array.from({ length }, (_, i) => level(i) * Math.sin(2 * Math.PI * 3000 * i / rate))
    const [output] = render(spectralEQ(rate, [{ ...bell, attack, release }]), [input])
    const gain = i => tone(output, 3000, i + delay - 64, i + delay + 64) - db(level(i))
    let start = on + 64, end = length - delay - 64
    while (gain(start) > full * (1 - Math.exp(-1))) start += 16
    // Look backwards. The last loud frame still covers the first quiet samples.
    while (gain(end) > full * Math.exp(-1)) end -= 16
    assert.ok(Math.abs((start - on) / rate - attack) < delay / 2 / rate, `attack ${attack} took ${(start - on) / rate}`)
    assert.ok(Math.abs((end - off) / rate - release) < delay / 2 / rate, `release ${release} took ${(end - off) / rate}`)
  }
})

test('both ears share one gain, which the louder ear decides', () => {
  const length = 1.5 * rate, loud = sine(length, 3000, .5), quiet = sine(length, 3000, .002)
  const [alone] = render(spectralEQ(rate, [bell]), [loud])
  const [left, right] = render(spectralEQ(rate, [bell]), [quiet, loud])
  assert.ok(difference(right, alone, 0) < 1e-7)
  const full = spectralMove(db(.5) + 40, -24)
  assert.ok(Math.abs(tone(left, 3000, rate, length) - db(.002) - full) < .02)
  // A channel that is not there stays silent. A mono output ignores a second input.
  const dsp = spectralEQ(rate, [bell]), output = [new Float32Array(length), new Float32Array(length)]
  dsp.process([loud], output)
  assert.ok(difference(output[0], alone, 0) < 1e-7)
  assert.ok(output[1].every(v => v === 0))
  const mono = new Float32Array(length)
  spectralEQ(rate, [bell]).process([quiet, loud], [mono])
  assert.ok(difference(mono, quiet, delay) < 1e-7)
})

test('new settings glide while the stream runs on', () => {
  const length = 2 * rate, input = sine(length, 3000, .5), instant = { ...bell, attack: 0, release: 0 }
  const lists = [
    [{ ...instant, range: 0 }], [{ ...instant, range: 30 }], [instant, { ...instant, shape: 'highshelf' }],
    [], [{ ...instant, hz: 500 }], [{ ...instant, threshold: 0 }], [{ ...instant, range: -30, width: 1 }],
  ]
  const dsp = spectralEQ(rate, [instant]), output = new Float32Array(length)
  for (let i = 0; i < length; i += 100) {
    if (i % 9600 === 0) dsp.update(lists[i / 9600 % lists.length])
    dsp.process([input.subarray(i, i + 100)], [output.subarray(i, i + 100)])
  }
  // The tone times its slowest and fastest gain obeys y[n+1] + y[n-1] = 2 cos(w) y[n].
  // A click breaks that. An abrupt step between these gains would leave up to 3.
  const turn = 2 * Math.cos(2 * Math.PI * 3000 / rate)
  let worst = 0
  for (let i = delay + 1; i < length - 1; i++)
    worst = Math.max(worst, Math.abs(output[i + 1] + output[i - 1] - turn * output[i]))
  assert.ok(worst < .02, worst)
  // Sending the same settings again changes nothing at all.
  const signal = add(input, noise(length, .1, 9)), again = spectralEQ(rate, [bell])
  const steady = render(spectralEQ(rate, [bell]), [signal])[0], repeated = new Float32Array(length)
  for (let i = 0; i < length; i += 100) {
    again.update([{ ...bell }])
    again.process([signal.subarray(i, i + 100)], [repeated.subarray(i, i + 100)])
  }
  assert.equal(difference(repeated, steady, 0), 0)
})

test('silence, DC, full scale and broken samples leave no trace', () => {
  const bands = [bell, { ...bell, shape: 'lowshelf', hz: 200, range: 30, threshold: 'auto' }]
  const dsp = spectralEQ(rate, bands), fresh = spectralEQ(rate, bands)
  // Whole hops keep the frames of both processors in step.
  const length = 9216, bad = noise(length, 1, 11)
  bad.set([NaN, Infinity, -Infinity, 3e38, 1e-42], 500)
  const flat = new Float32Array(length).fill(1)
  for (const signal of [bad, flat, flat.map((_, i) => i & 1 ? 1 : -1), flat.map(() => 1e-42)]) {
    const [left, right] = render(dsp, [signal, signal])
    for (const channel of [left, right]) assert.ok(channel.every(v => Number.isFinite(v) && Math.abs(v) < 40))
  }
  const quiet = new Float32Array(2 * rate)
  render(dsp, [quiet, quiet])
  assert.ok(render(dsp, [quiet, quiet])[0].every(v => v === 0))
  // The delay line is empty and every bin has let go. Input may also be missing altogether.
  dsp.process(undefined, [new Float32Array(delay)])
  dsp.process([], [new Float32Array(delay)])
  const signal = add(sine(20480, 3000, .5), noise(20480, .1, 12))
  assert.equal(difference(render(dsp, [signal])[0], render(fresh, [signal])[0], 0), 0)
  // One bad setting turns off its band and spares the rest.
  const [output] = render(spectralEQ(rate, [{ ...bell, hz: NaN }, { ...bell, attack: Infinity }]), [signal])
  assert.ok(difference(output, signal, delay) < 1e-7)
})

test('the minified worklet matches the processor, takes new bands and closes', async () => {
  let Processor
  runInNewContext(spectralSource(), {
    AudioWorkletProcessor: class { port = {} }, sampleRate: rate,
    registerProcessor(name, ctor) { assert.equal(name, spectralProcessor); Processor = ctor },
  })
  const fourierModule = await prepareFourier()
  const node = new Processor({ processorOptions: { bands: [bell], fourierModule } }), dsp = spectralEQ(rate, [bell])
  const input = [add(sine(16384, 3000, .5), noise(16384, .1, 1)), noise(16384, .1, 2)]
  for (let i = 0; i < 16384; i += 128) {
    if (i === 8192) {
      node.port.onmessage({ data: [{ ...bell, range: 12, threshold: 'auto' }] })
      dsp.update([{ ...bell, range: 12, threshold: 'auto' }])
    }
    const block = input.map(c => c.subarray(i, i + 128))
    const [actual, expected] = [0, 1].map(() => [new Float32Array(128), new Float32Array(128)])
    assert.equal(node.process([block], [actual]), true)
    dsp.process(block, expected)
    assert.deepEqual(actual, expected)
  }
  node.port.onmessage({ data: 'close' })
  node.port.onmessage({ data: [bell] })
  assert.equal(node.process([[]], [[new Float32Array(128)]]), false)
})

test('a steeper band has the weights of its own slope', () => {
  // Half a bell's gain sits at the same two places for every slope. Outside them a steeper one falls faster.
  for (const shape of ['peaking', 'lowshelf', 'highshelf']) {
    const at = (pairs, hz) => spectralWeight({ shape, hz: 1000, q: shape === 'peaking' ? 1 : Math.SQRT1_2, pairs }, hz)
    const corner = shape === 'peaking' ? 1000 * (.5 + Math.sqrt(1.25)) : 1000
    for (const pairs of [1, 2, 4, 8]) assert.ok(Math.abs(at(pairs, corner) - .48 / .98) < .01, `${shape} ${pairs} ${at(pairs, corner)}`)
    const outside = shape === 'highshelf' ? 500 : shape === 'lowshelf' ? 2000 : 2500
    assert.ok(at(2, outside) < at(1, outside) / 2 && at(8, outside) === 0, shape)
  }
})

test('a bell narrower than the transform still moves at its center', () => {
  // 35 Hz at Q 20 is 1.8 Hz wide. One bin is 11.7 Hz, or 23.4 Hz at the doubled size.
  for (const hz of [35, 41, 47, 180]) {
    const x = sine(rate * 2, hz, .25), dsp = spectralEQ(rate, [{ ...bell, hz, q: 20, range: -12, threshold: -60 }])
    const [y] = render(dsp, [x, x]), moved = tone(y, hz, rate, 2 * rate - delay) - tone(x, hz, rate, 2 * rate - delay)
    assert.ok(moved < -5 && moved > -12.2, `${hz} Hz moved ${moved.toFixed(2)} dB`)
  }
})

test('a narrow bell in the bass moves its own note and leaves the octave above', () => {
  // The bins are 23 Hz apart. Some of these sit on a bin, some between two.
  const length = 2 * rate
  for (const hz of [35, 47, 58, 70.3, 100, 117.2]) {
    const cut = f => {
      const x = sine(length, f, .3), narrow = { hz, q: 20, shape: 'peaking', range: -24, threshold: -80, attack: .001, release: .05 }
      return tone(render(spectralEQ(rate, [narrow]), [x])[0], f, rate, length) - tone(x, f, rate, length)
    }
    assert.ok(cut(hz) < -16, hz + ' Hz ' + cut(hz))
    assert.ok(cut(2 * hz) > -2, 2 * hz + ' Hz ' + cut(2 * hz))
  }
})

test('a turned dial moves a narrow bell in the bass without a jump', () => {
  const length = 2 * rate, x = sine(length, 48, .3)
  const cut = hz => tone(render(spectralEQ(rate, [{ hz, q: 20, pairs: 8, shape: 'peaking', range: -30, threshold: -60, attack: .001, release: .05 }]), [x])[0], 48, rate, length)
  let last = cut(20)
  for (let hz = 21; hz <= 70; hz++) {
    const next = cut(hz)
    assert.ok(Math.abs(next - last) < 1.5, hz + ' Hz steps by ' + (next - last))
    last = next
  }
})

test('a reading is the move that is played, and a band without bins reads silence', () => {
  const narrow = { hz: 3000, q: 8, shape: 'peaking', range: -24, threshold: -40, attack: .001, release: .05 }
  const dsp = spectralEQ(rate, [narrow]), x = sine(rate, 3000, .5), [y] = render(dsp, [x])
  const played = tone(y, 3000, rate / 2, rate) - tone(x, 3000, rate / 2, rate)
  assert.ok(Math.abs(dsp.read()[0][0] - played) < 1.5, dsp.read()[0][0] + ' against ' + played)
  // 20 kHz is past the end at a rate of 32 kHz.
  const past = spectralEQ(32000, [{ ...narrow, hz: 20000, q: 20 }])
  render(past, [x])
  assert.deepEqual(past.read(), [[0, -300, -300]])
  // New settings bring the band back into range. It is read before the next frame.
  past.update([narrow])
  assert.ok(past.read()[0].every(Number.isFinite))
})

test('readings give the largest move of every band', () => {
  const x = sine(rate, 3000, .25), dsp = spectralEQ(rate, [bell, { ...bell, hz: 200 }])
  render(dsp, [x, x])
  const [loud, still] = dsp.read()
  assert.ok(loud[0] < -10 && loud[0] >= -24 && Math.abs(loud[1] - db(.25)) < 3 && loud[2] === -40, String(loud))
  assert.equal(Math.abs(still[0]), 0)
})

test('a bass band matches full-spectrum detection through retunes between hops', () => {
  const low = { ...bell, hz: 240, q: 4, threshold: 'auto' }
  // Force the reference detector through Nyquist. Its second band has zero
  // attack coefficient, so it never contributes any gain.
  const witness = { ...low, shape: 'highshelf', hz: 15000, attack: Number.MAX_VALUE }
  const high = { ...low, hz: 15000, q: 12 }
  const input = [add(sine(delay * 4, 240, .3), noise(delay * 4, .2, 16)), noise(delay * 4, .05, 17)]
  for (const manual of [false, true]) {
    const narrow = spectralEQ(rate, [low]), full = spectralEQ(rate, [low, witness])
    assert.deepEqual(render(narrow, input), render(full, input))
    assert.deepEqual(narrow.read()[0], full.read()[0])
    assert.deepEqual(narrow.state()[0], full.state()[0])
    if (manual) {
      const fixed = { ...low, threshold: -30 }
      for (const eq of [narrow, full]) eq.update([fixed])
      assert.deepEqual(render(narrow, [input[1]]), render(full, [input[1]]))
    }
    for (const eq of [narrow, full]) eq.update([high])
    // The new high band should already have the previous frame's level
    // and the most recent automatic threshold, before processing more input.
    assert.deepEqual(narrow.read()[0], full.read()[0])
    assert.deepEqual(render(narrow, input), render(full, input))
  }
})

test('a sparse resonance uses the full averaging width at both ends of its movement', () => {
  const band = { ...bell, shape: 'lowshelf', hz: 20000, width: .5, threshold: -20, attack: 0, release: 0 }
  const eq = spectralEQ(rate, [band])
  render(eq, [sine(delay * 3, 3000, .5)])
  const { share } = eq.state()[0], half = share.length - 1
  const ratio = 2 ** (band.width / 2)
  const near = k => Math.max(0, Math.min(k - 2, Math.round(k / ratio)))
  const far = k => Math.min(half, Math.max(k + 2, Math.round(k * ratio)))
  const sums = new Float64Array(half + 2)
  for (let k = 0; k <= half; k++) sums[k + 1] = sums[k] + Math.max(...share.subarray(near(k), far(k) + 1))
  let largest = 0
  for (let k = 0; k <= half; k++) {
    const from = near(k), to = far(k) + 1
    const moved = band.range * spectralWeight(band, k * rate / delay) * (sums[to] - sums[from]) / (to - from)
    if (Math.abs(moved) > Math.abs(largest)) largest = moved
  }
  assert.ok(largest < -1)
  assert.equal(eq.read()[0][0], largest)
})

test('a cut that becomes a boost does not play its movement as a boost', () => {
  // The threshold rises above the tone, so the boost has nothing to do. It once
  // began with all the movement of the cut: 11.6 dB up for 138 ms.
  const x = sine(rate, 1000, .1), still = tone(x, 1000, rate / 2, rate)
  const cut = { hz: 1000, q: .7, shape: 'peaking', range: -18, threshold: -60, attack: .001, release: .3 }
  const boost = { ...cut, range: 18, threshold: -5 }
  const loudest = y => db(Math.max(...y.slice(rate / 100).map(Math.abs)) / .1)
  for (const handed of [false, true]) {
    const old = spectralEQ(rate, [cut]), [before] = render(old, [x])
    assert.ok(tone(before, 1000, rate / 2, rate) - still < -10)
    if (!handed) old.update([boost])
    const next = handed ? spectralEQ(rate, [boost], old.state()) : old
    // Both carry on in the same tone. A new kernel fills its delay first.
    const [y] = render(next, [x])
    assert.ok(loudest(y) < .5, handed + ' ' + loudest(y))
  }
  // The same direction is still taken over.
  const old = spectralEQ(rate, [cut])
  render(old, [x])
  assert.ok(Math.max(...spectralEQ(rate, [{ ...cut, range: -12 }], old.state()).state()[0].share) > .3)
  assert.equal(Math.max(...spectralEQ(rate, [boost], old.state()).state()[0].share), 0)
})

test('a wider range leaves each frequency as far out as it was', () => {
  // The kernel kept shares of the range. Half a decibel became thirty at once,
  // and a tone at -20 dB came out at +7.
  const x = sine(rate, 1000, .1), small = { hz: 1000, q: 1, shape: 'peaking', range: .5, threshold: -26, attack: .05, release: .1 }
  const settled = tone(render(spectralEQ(rate, [{ ...small, range: 30 }]), [x])[0], 1000, rate / 2, rate) - db(.1)
  for (const handed of [false, true]) {
    const old = spectralEQ(rate, [small]), wide = { ...small, range: 30 }
    render(old, [x])
    if (!handed) old.update([wide])
    const [y] = render(handed ? spectralEQ(rate, [wide], old.state()) : old, [x])
    const loudest = db(Math.max(...y.slice(rate / 100).map(Math.abs)) / .1)
    assert.ok(loudest < settled + .3, [handed, loudest, settled].join(' '))
  }
})
