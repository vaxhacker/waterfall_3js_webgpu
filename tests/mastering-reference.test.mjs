import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { masterDelay, masterKernel } from './packages/waterfall-core/src/audio/mastering'
      export { masteringLane } from './packages/waterfall-core/src/sim/mastering-path'
    `,
  },
  bundle: true, write: false, format: 'esm', target: 'es2022', minify: true,
})
const { masterDelay, masterKernel, masteringLane } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

// Run the production fallback's actual connections and coefficients in a
// small mono graph. Each edge carries Float32 audio, with double precision
// history inside the recursive nodes. Browser scheduling and tail retirement
// are separate concerns covered by the offline Web Audio renders.
function fallback(input, rate, sections) {
  function node(render) {
    const sources = []
    let cache
    return {
      sources,
      connect(target, output = 0) {
        assert.equal(output, 0)
        target.sources.push(this)
        return target
      },
      read() {
        // An output can feed both phases of the next section. Evaluate
        // each node once, after its gain and all its inputs have been set.
        cache ??= render.call(this, sources.map(source => source.read()))
        return cache
      },
    }
  }
  const context = {
    sampleRate: rate,
    createGain() {
      const gain = node(function (sources) {
        const out = new Float32Array(input.length)
        for (const source of sources)
          for (let i = 0; i < out.length; i++) out[i] += this.gain.value * source[i]
        return out
      })
      gain.gain = { value: 1 }
      return gain
    },
    createIIRFilter(b, a) {
      assert.equal(a[0], 1)
      assert.ok(b.some(v => v !== 0))
      return node(([signal]) => {
        const out = new Float64Array(signal.length)
        for (let i = 0; i < out.length; i++) {
          for (let j = 0; j < b.length && j <= i; j++) out[i] += b[j] * signal[i - j]
          for (let j = 1; j < a.length && j <= i; j++) out[i] -= a[j] * out[i - j]
        }
        return Float32Array.from(out)
      })
    },
    createBuffer(channels, length, sampleRate) {
      assert.equal(channels, 1)
      assert.equal(sampleRate, rate)
      const samples = new Float32Array(length)
      return { getChannelData: () => samples }
    },
    createConvolver() {
      return node(function ([signal]) {
        assert.equal(this.normalize, false)
        const taps = this.buffer.getChannelData(0)
        const out = new Float64Array(signal.length)
        for (let j = 0; j < taps.length; j++) {
          if (!taps[j]) continue
          for (let i = j; i < out.length; i++) out[i] += taps[j] * signal[i - j]
        }
        return Float32Array.from(out)
      })
    },
  }
  const source = { ...node(() => input), context }
  return masteringLane(source, sections, 1, true, 1, []).end.read()
}

// Independent sample-by-sample reference. Insert a zero after every sample,
// then run traditional biquads at the high rate. These sine/cosine equations
// avoid both the production coefficient generator and the two-phase split.
function direct(input, rate, sections, delay) {
  let signal = new Float64Array(2 * input.length)
  for (let i = 0; i < input.length; i++) signal[2 * i] = input[i]
  for (const { type, hz, gain, q } of sections) {
    const angle = Math.PI * Math.min(hz, .49 * rate) / rate
    const c = Math.cos(angle), alpha = Math.sin(angle) / (2 * q)
    const a = 10 ** (gain / 40)
    const damping = type === 'peaking' ? alpha / a : alpha
    let denominator = [1 + damping, -2 * c, 1 - damping]
    let b
    if (type === 'highpass') b = [(1 + c) / 2, -1 - c, (1 + c) / 2]
    else if (type === 'peaking') b = [1 + alpha * a, -2 * c, 1 - alpha * a]
    else if (type === 'notch') b = [1, -2 * c, 1]
    else if (type === 'lowpass') b = [(1 - c) / 2, 1 - c, (1 - c) / 2]
    else if (type === 'bandpass') b = [alpha, 0, -alpha]
    else if (type === 'lowshelf' || type === 'highshelf') {
      // Reflect the low shelf about half the design Nyquist frequency
      // to get its high counterpart. Negate the odd powers of z⁻¹.
      const sign = type === 'lowshelf' ? 1 : -1
      const cos = sign * c
      const w = Math.sqrt(a) * Math.sin(angle) / Math.max(.35, Math.min(1.41, q))
      const u = a + 1, v = a - 1
      b = [a * (u - v * cos + w), sign * 2 * a * (v - u * cos), a * (u - v * cos - w)]
      denominator = [u + v * cos + w, -sign * 2 * (v + u * cos), u + v * cos - w]
    } else assert.fail('No reference for ' + type)
    const [a0, a1, a2] = denominator
    const out = new Float64Array(signal.length)
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0
    for (let i = 0; i < signal.length; i++) {
      const x = signal[i]
      const y = (b[0] * x + b[1] * x1 + b[2] * x2 - a1 * y1 - a2 * y2) / a0
      out[i] = y
      x2 = x1
      x1 = x
      y2 = y1
      y1 = y
    }
    signal = out
  }

  // The reference window uses the angular integral for I₀, independent
  // of the power series in the shipping code. The constant factor cancels
  // when normalized at the centre. Only keep even output samples.
  function window(x) {
    let sum = 0
    for (let k = 0; k < 64; k++) sum += Math.exp(14 * Math.sqrt(1 - x * x) * Math.cos(2 * Math.PI * k / 64))
    return sum
  }
  const centre = 2 * delay, norm = window(0)
  const result = new Float64Array(input.length)
  for (let j = 0; j <= 2 * centre; j++) {
    const x = j - centre
    const phase = Math.PI * x / 2
    const tap = x ? Math.sin(phase) / phase * window(x / centre) / norm : 1
    for (let i = Math.ceil(j / 2); i < result.length; i++) result[i] += tap * signal[2 * i - j]
  }
  return result
}

const period = 4096
const bins = [43, 301, 1823]
function project(signal, bin) {
  // Analyse an integer number of cycles after one period of settling.
  // Leave the conversion delay in both phases so any shift is visible.
  let real = 0, imag = 0
  for (let i = 0; i < period; i++) {
    const phase = 2 * Math.PI * bin * i / period
    const sample = signal[signal.length - period + i]
    real += sample * Math.cos(phase)
    imag -= sample * Math.sin(phase)
  }
  return { magnitude: Math.hypot(real, imag), phase: Math.atan2(imag, real) }
}

test('Native 2× lanes match direct high-rate samples, gain and phase on both converter lengths', () => {
  const banks = [[
    { type: 'highpass', hz: 450, gain: 0, q: Math.SQRT1_2 },
    { type: 'peaking', hz: 2700, gain: 9, q: 2.25 },
    { type: 'notch', hz: 5800, gain: 0, q: 3 },
    { type: 'peaking', hz: 20000, gain: -5, q: 1.2 },
  ], [
    { type: 'lowshelf', hz: 350, gain: 8, q: 1.7 },
    { type: 'highshelf', hz: 6700, gain: -4, q: .25 },
    { type: 'lowpass', hz: 18000, gain: 0, q: .85 },
    { type: 'bandpass', hz: 3500, gain: 0, q: .7 },
  ]]
  const impulse = new Float32Array(1024)
  impulse[37] = .5
  const tones = new Float32Array(2 * period)
  for (const bin of bins)
    for (let i = 0; i < tones.length; i++) tones[i] += .125 * Math.sin(2 * Math.PI * bin * i / period)

  for (const [rate, delay] of [[16000, 256], [32000, 256], [44100, 64], [48000, 64], [96000, 64]]) {
    // A flat lane must land precisely on the same sample as the dry tap.
    // Comparing only the magnitudes would miss an off-by-one error here.
    assert.equal(masterDelay(rate, 1, true), delay)
    const flat = fallback(impulse, rate, [])
    assert.ok(flat.every((sample, i) => sample === (i === 37 + delay ? .5 : 0)))

    for (const sections of banks) for (const input of [impulse, tones]) {
      const expected = direct(input, rate, sections, delay)
      const actual = fallback(input, rate, sections)
      let error = 0
      for (let i = 0; i < input.length; i++) error = Math.max(error, Math.abs(actual[i] - expected[i]))
      assert.ok(error < 2e-6, `${rate} Hz peak sample error ${error}`)
      if (input !== tones) continue
      for (const bin of bins) {
        const a = project(actual, bin), b = project(expected, bin)
        const db = 20 * Math.log10(a.magnitude / b.magnitude)
        const delta = a.phase - b.phase
        const radians = Math.atan2(Math.sin(delta), Math.cos(delta))
        const label = `${rate} Hz at ${rate * bin / period} Hz`
        assert.ok(Math.abs(db) < .0001, `${label} gain error ${db} dB`)
        assert.ok(Math.abs(radians) < .00001, `${label} phase error ${radians} rad`)
      }
    }
  }
})

test('Linear-phase low cut and high cut place ringing around the declared dry tap', () => {
  // An impulse reveals how much energy can arrive before a sharp attack.
  // Use a smooth 1.5 kHz cut so most of the ringing fits within 1 ms.
  for (const type of ['highpass', 'lowpass']) {
    const sections = [{ type, hz: 1500, q: Math.SQRT1_2, gain: 0 }]
    for (const engine of [2, 3, 4]) {
      const h = masterKernel(sections, 48000, engine, true)
      const delay = masterDelay(48000, engine, true)
      let early = 0, late = 0, distant = 0
      for (let i = 0; i < h.length; i++) {
        const energy = h[i] ** 2
        if (i < delay) early += energy
        if (i > delay) late += energy
        if (i < delay - 48) distant += energy
      }
      assert.ok(early > .001 && Math.abs(early - late) < 1e-12)
      assert.ok(distant < early * .01, `${type} mode ${engine} has excess pre-ringing`)
    }
  }
})
