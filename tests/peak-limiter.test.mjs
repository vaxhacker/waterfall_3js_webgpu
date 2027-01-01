import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { reference } from './limiter-reference.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './packages/waterfall-core/src/audio/peak-limiter'
    export * from './packages/waterfall-core/src/audio/true-peak'
    export * from './packages/waterfall-core/src/sim/limiter-design'
    export * from './packages/waterfall-core/src/sim/limiter-processor'
  ` },
  bundle: true, write: false, minify: true, platform: 'neutral', target: 'es2022', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const base = { ...m.limiter.defaults, audioLimiterGain: 0, audioLimiterCeiling: -6, audioLimiterBypass: 0 }
const limit = 10 ** (-6 / 20)
const rates = [8000, 32000, 44100, 48000, 96000, 192000]
const mono = (length, sample) => Float32Array.from({ length }, (_, i) => sample(i))
const max = x => x.reduce((v, y) => Math.max(v, Math.abs(y)), 0)
function render(rate, s, l, r = l, size = l.length) {
  const dsp = m.limiterKernel(rate)
  const a = new Float32Array(l.length), b = new Float32Array(l.length)
  for (let i = 0; i < l.length; i += size) {
    const part = x => x.subarray(i, i + size)
    dsp.process(s, part(l), part(r), part(a), part(b))
  }
  return { a, b, meter: dsp.meter }
}

test('changing phase count preserves each channel history across short, odd and long filters', () => {
  for (const taps of [2, 17, 24, 31, 48, 64]) {
    const bank = m.peakInterpolator(taps)
    assert.equal(bank.taps, taps)
    const switched = bank.channel(), silent = bank.channel()
    const factors = [1, 2, 4, 8]
    const fixed = factors.map(() => bank.channel())
    for (let i = 0; i < 256; i++) {
      const x = Math.sin(i * 1.57 + .25) + (i === 127 ? 2 : 0)
      const index = Math.floor(i / 13) % factors.length
      const expected = fixed.map((read, j) => read(x, factors[j]))
      assert.ok(expected.every(Number.isFinite))
      assert.equal(expected[0], Math.abs(x))
      assert.equal(switched(x, factors[index]), expected[index])
      assert.equal(silent(0, 8), 0)
    }
  }
  // A two-up, two-down wave peaks halfway between samples, even at odd widths.
  for (const taps of [17, 24, 31, 64]) {
    const half = m.peakInterpolator(taps).channel()
    const peaks = mono(128, i => half(i % 4 < 2 ? 1 : -1, 2))
    assert.ok(max(peaks.subarray(64)) > 1.4, String(taps))
  }
  for (const taps of [0, -1, 24.5, NaN]) assert.throws(() => m.peakInterpolator(taps), RangeError)
})

test('interpolation detects a hidden peak and limits stereo together, even across quantum boundaries', () => {
  const measure = reference(48)
  const l = mono(1536, i => i >= 127 && i < 1100 ? (i % 4 < 2 ? .46 : -.46) : 0)
  const r = l.map(x => -.25 * x)
  for (const rate of rates) {
    const classic = render(rate, base, l, r)
    assert.ok(max(classic.a) < limit && measure(classic.a) > 1.25 * limit)
    for (const [code, factor] of m.limiterFactors.entries()) {
      if (factor === 1) continue
      const s = { ...base, audioLimiterOversample: code }
      const split = render(rate, s, l, r, 127)
      const { a, b, meter } = split
      assert.deepEqual(split, render(rate, s, l, r))
      assert.equal(a.findIndex(Boolean), 127 + Math.round(rate * m.limiterAhead))
      assert.ok(a.every((x, i) => b[i] === -.25 * x))
      const peak = measure(a)
      assert.ok(peak <= limit && peak > .66 * limit, rate + ' / ' + factor + '× ' + peak)
      assert.ok(meter.input > .62 * Math.exp(-450 / (.28 * rate)) && meter.left > .3 && meter.left <= limit, JSON.stringify({ rate, meter }))
      assert.equal(meter.factor, factor)
    }
  }
})

test('a soft knee meets both tangents and starts below the ceiling', () => {
  const curve = m.peakCurve()
  curve.configure(6, 1)
  const level = db => 10 ** (db / 20)
  assert.equal(curve.gain(level(-3), 1), 1)
  assert.ok(Math.abs(curve.gain(1, 1) - level(-.75)) < 1e-12)
  assert.ok(Math.abs(curve.gain(level(3), 1) - level(-3)) < 1e-12)
  for (const x of [-3, 3]) assert.ok(Math.abs(curve.gain(level(x - 1e-6), 1) - curve.gain(level(x + 1e-6), 1)) < 1e-6)
})

test('Backbeat lift holds the stereo sample ceiling and releases gradually between hits', () => {
  const { patch } = m.limiterPresets.find(p => p.name === 'Backbeat lift')
  const amplitude = db => 10 ** (db / 20)
  for (const rate of [32000, 44100, 48000, 96000]) {
    const end = rate / 5, quiet = amplitude(-30)
    // A −12 dBFS input sits at the knee. A +2 dBFS input requires a
    // 14 dB cut after drive. Measure recovery in dB after that cut.
    const x = new Float32Array(rate / 2).fill(quiet)
    x.fill(amplitude(-12), rate / 20, rate / 10)
    x.fill(amplitude(2), rate / 10, end)
    const { a, b, meter } = render(rate, patch, x, x.map(v => -v), 128)
    assert.equal(meter.factor, 1)
    assert.ok(a.every((v, i) => b[i] === -v))
    assert.ok(Math.abs(max(a) - limit) < 1e-6)
    assert.ok(Math.abs(a[Math.round(rate * .025)] - amplitude(-24)) < 1e-6)
    assert.ok(Math.abs(a[Math.round(rate * .075)] - amplitude(-6.5)) < 1e-6)
    const tail = a.subarray(end + Math.round(rate * m.limiterAhead))
    const restored = fraction => 1000 * tail.findIndex(v => v >= amplitude(-24 - 14 * (1 - fraction))) / rate
    assert.ok(Math.abs(restored(.5) - 70) < 1)
    assert.ok(Math.abs(restored(.9) - 234) < 1)
  }
})

test('Adaptive responds to sustained overload, Punch recovers deep cuts quickly and Hold delays recovery', () => {
  function after(algorithm, loud, hold = 5) {
    const l = mono(12000, i => i < 9600 && i >= 9600 - loud ? 2 : .05)
    return render(48000, { ...base, audioLimiterAlgorithm: algorithm, audioLimiterHold: hold }, l).a.at(-1)
  }
  const classic = after(0, 1)
  assert.equal(after(0, 9600), classic)
  assert.ok(after(1, 1) > classic && after(1, 9600) < classic)
  assert.ok(after(2, 1) > classic && after(2, 1) < after(1, 1))
  assert.ok(after(0, 1, 50) < classic * .6)
})

test('live detector and algorithm changes never move a quiet sample or regenerate a tail', () => {
  for (const rate of rates) {
    const dsp = m.limiterKernel(rate)
    const l = mono(4096, i => i < 3500 ? .02 * Math.sin(.12 * i) : 0)
    const out = new Float32Array(l.length)
    for (let i = 0; i < 32; i++) {
      const part = x => x.subarray(i * 128, (i + 1) * 128)
      dsp.process({ ...base, audioLimiterOversample: i % 4, audioLimiterAlgorithm: i % 3 },
        part(l), part(l), part(out), new Float32Array(128))
    }
    const d = Math.round(rate * m.limiterAhead)
    assert.ok(out.every((x, i) => x === (l[i - d] ?? 0)))
  }
})

test('the minified worklet contains its DSP, exposes every dial and flushes a final peak on silent blocks', () => {
  let Processor
  const rate = 48000
  runInNewContext(m.limiterSource(), {
    sampleRate: rate,
    AudioWorkletProcessor: class { port = { postMessage() {} } },
    registerProcessor(name, ctor) { assert.equal(name, m.limiterName); Processor = ctor },
  })
  assert.deepEqual(Array.from(Processor.parameterDescriptors, p => p.name), m.limiterKeys)
  const worklet = new Processor({ processorOptions: { immediate: true } })
  const s = { ...base, audioLimiterOversample: 3, audioLimiterAlgorithm: 2, audioLimiterHold: 8, audioLimiterKnee: 2 }
  const params = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Float32Array.of(v)]))
  const l = mono(256, i => i === 127 ? 1e30 : 0)
  const { a } = render(rate, s, l)
  assert.ok(max(a) > .45 && max(a) < limit)
  const output = new Float32Array(256)
  for (const i of [0, 128]) {
    const pair = [output.subarray(i, i + 128), new Float32Array(128)]
    assert.ok(worklet.process(i ? [] : [[l.subarray(0, 128)]], [pair], params))
  }
  assert.deepEqual(output, a)
  worklet.port.onmessage()
  assert.equal(worklet.process([], [], params), false)
})

test('two reconstruction widths catch short paired hits, bright sweeps and dense noise with zero Hold', () => {
  let seed = 1
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 31 - 1
  }
  const signals = [
    i => i === 128 || i === 129 ? 1 : 0,
    i => i % 109 < 23 ? Math.sin(i * 2.64 + .2) : 0,
    i => .85 * Math.cos(i * 1.22 + .014 * i * i),
    noise,
  ].map(wave => mono(1536, i => i < 80 || i > 1100 ? 0 : wave(i)))
  const short = reference(24), long = reference(64)
  for (const rate of [8000, 16000, 32000, 44100, 48000, 192000]) {
    for (const factor of [1, 2, 3]) {
      for (const [i, signal] of signals.entries()) {
        const s = { ...base, audioLimiterAlgorithm: 1, audioLimiterOversample: factor,
          audioLimiterHold: 0, audioLimiterRelease: 10 }
        const { a } = render(rate, s, signal)
        const peak = Math.max(short(a), long(a))
        assert.ok(peak > .6 * limit && peak <= limit, JSON.stringify({ rate, factor, i, peak }))
      }
    }
  }
})

test('maximum drive, extreme EQ and a bad sample do not silence the good channel or poison the next cue', () => {
  for (const rate of rates) {
    const n = Math.round(.45 * rate), d = Math.round(rate * m.limiterAhead)
    const s = { ...base, audioLimiterGain: 18, audioLimiterCeiling: -36, audioLimiterRelease: 10,
      audioLimiterHold: 50, audioLimiterOversample: 3, audioLimiterAlgorithm: 1 }
    const bad = mono(n, i => i === 127 ? Infinity : i === 260 ? NaN : 0)
    const good = mono(n, i => i === 127 ? 3e38 : i === n - d - 12 ? .001 : 0)
    const { a, b, meter } = render(rate, s, bad, good, 128)
    assert.equal(max(a), 0)
    assert.ok(b[127 + d] > .01 && max(b) <= 10 ** (-36 / 20))
    assert.ok(Math.abs(b[n - 12] - .001 * 10 ** (18 / 20)) < 1e-6)
    assert.ok(Object.values(meter).every(Number.isFinite))
  }
})

const studio = {
  ...base, audioLimiterAlgorithm: 3, audioLimiterOversample: 3, audioLimiterRelease: 160,
  audioLimiterHold: 1, audioLimiterLink: 100,
}

test('a one-sided impulse leaves the opposite bed alone in Studio even at full main link', () => {
  for (const rate of rates) {
    const delay = Math.round(rate * m.limiterAhead)
    const n = delay + Math.floor(.04 * rate) + 512
    const l = mono(n, i => i === 255 ? 1 : 0)
    const r = mono(n, i => .1 * Math.sin(2 * Math.PI * i * 997 / rate))
    for (const mode of [0, 1, 2]) {
      const s = { ...studio, audioLimiterTransient: mode }
      const split = render(rate, s, l, r, 127)
      assert.deepEqual(split, render(rate, s, l, r))
      const { a, b, meter } = split
      assert.equal(a.findIndex(Boolean), 255 + delay)
      assert.ok(max(a) <= limit + 1e-7 && max(a) > limit * .65)
      assert.ok(meter.catchLDb > 3 && meter.catchRDb === 0)
      const dry = r.subarray(0, n - delay)
      const error = max(dry.map((x, i) => x - b[i + delay]))
      assert.ok(error < .0004, JSON.stringify({ rate, mode, error, meter }))
    }
  }
})

test('studio clip, quick and smooth prediction have distinct shoulders at one latency', () => {
  const x = mono(800, i => i === 270 ? 1 : .1)
  const pass = (mode, recovery = 3) => render(48000, {
    ...studio, audioLimiterTransient: mode, audioLimiterRecovery: recovery, audioLimiterHold: 0, audioLimiterOversample: 0,
  }, x).a
  const [clip, quick, smooth] = [0,1,2].map(v => pass(v))
  for (const a of [clip, quick, smooth]) {
    assert.equal(a.findIndex(Boolean), 72)
    assert.ok(Math.abs(a[342] - limit) < 1e-6)
  }
  assert.ok(clip[333] > smooth[333] && smooth[333] > quick[333])
  assert.ok(pass(1, .05)[442] > pass(1, 20)[442] * 1.5)
})

test('Studio correction follows enhancement, catches overs between samples and only changes the affected side', () => {
  const r = mono(2600, i => (i % 4 < 2 ? .46 : -.46))
  const l = r.map(x => x * .25)
  const measure = reference(64)
  const a = render(48000, { ...studio, audioLimiterOversample: 0 }, l, r)
  const b = render(48000, studio, l, r)
  assert.deepEqual(a.a, b.a)
  assert.ok(a.meter.correctionDb < .01 && b.meter.correctionDb > 1)
  assert.ok(measure(a.b) > limit && measure(b.b) < limit)
  const f = render(48000, { ...studio, audioLimiterEnhance: 125, audioLimiterSafe: 0 }, l, r)
  assert.ok(f.meter.enhancementDb > 0 && measure(f.b) <= limit)
})

test('measurements, input tap, drive compensation and guard mirror stay separate from protection', () => {
  const x = mono(3200, () => .05)
  for (const algorithm of [0, 3]) {
    const s = { ...studio, audioLimiterAlgorithm: algorithm, audioLimiterGain: 6 }
    const a = render(48000, s, x)
    const b = render(48000, { ...s, audioLimiterInput: 1, audioLimiterRecon: 1 }, x)
    assert.deepEqual(a.a, b.a)
    assert.ok(a.meter.input > .095 && Math.abs(b.meter.input - .05) < 1e-6)
    assert.equal(b.meter.meterFactor, 1)
    assert.equal(b.meter.factor, 8)
    const c = render(48000, { ...s, audioLimiterAuto: 1 }, x)
    assert.equal(c.a[800], x[800])
    const d = render(48000, { ...s, audioLimiterAuto: 1, audioLimiterTrim: -6 }, x)
    assert.ok(Math.abs(d.a[800] - .05 * limit) < 1e-6)
    const loud = mono(x.length, () => 3)
    const e = render(48000, { ...s, audioLimiterGain: -12, audioLimiterAuto: 1 }, loud)
    assert.ok(max(e.a) <= limit + 1e-6)
    const hot = render(48000, { ...s, audioLimiterOversample: 0, audioLimiterCeiling: -3.5 }, loud)
    assert.ok(hot.meter.left > .63)
    assert.ok(Math.abs(hot.meter.guardLeft - 38 / 64) < 1e-5)
    assert.ok(hot.meter.rmsL > 0 && hot.meter.rmsL < hot.meter.guardLeft)
  }
})

function countedLimiter(count) {
  function interpolate(taps) {
    const bank = m.peakInterpolator(taps)
    return {
      taps: bank.taps,
      channel() {
        const read = bank.channel()
        return (x, factor) => {
          count(factor)
          return read(x, factor)
        }
      },
    }
  }
  return m.createPeakLimiter(48000, true, m.limiterAhead, { ...m.limiterParts, interpolate })
}

test('a 1× block writes only the needed meter history and can switch quality on its next frame', () => {
  let writes = 0
  const block = countedLimiter(() => { writes++ })
  const single = m.createPeakLimiter(48000)
  const controls = { gainDb: 6, ceilingDb: -6, kneeDb: 0, releaseMs: 120, holdMs: 13, algorithm: 'Classic' }
  for (const [length, factor, meterFactor, pre] of [
    [128, 1, 1, true], [9, 8, 8, false], [37, 8, 1, false], [64, 1, 4, true], [128, 4, 4, false],
  ]) {
    const s = { ...controls, factor, meterFactor, pre, bypass: pre }
    const left = mono(length, i => .7 * Math.sin(i * 1.45)), right = left.map(x => -.4 * x)
    const run = (dsp, size) => {
      const a = new Float32Array(length), b = new Float32Array(length)
      for (let i = 0; i < length; i += size) {
        const part = x => x.subarray(i, i + size)
        dsp.process(s, part(left), part(right), part(a), part(b))
      }
      return [a, b, dsp.meter]
    }
    writes = 0
    assert.deepEqual(run(block, length), run(single, 1))
    // Two stereo detectors keep 64 samples each. Three stereo meters keep 24.
    if (factor === 1 && meterFactor === 1) assert.equal(writes, 4 * 64 + 6 * 24)
  }
})

test('matching meter taps share phase calculations and keep their own histories through a change', () => {
  let phases = 0
  const dsp = countedLimiter(factor => { if (factor > 1) phases++ })
  const s = { gainDb: 6, ceilingDb: -6, kneeDb: 0, releaseMs: 120, holdMs: 13, algorithm: 'Classic',
    factor: 8, meterFactor: 8, bypass: true, pre: false }
  const bank = m.peakInterpolator(), input = bank.channel(), post = bank.channel()
  const gain = Math.exp(s.gainDb * (Math.LN10 / 20))
  const fall = Math.exp(-1 / (.28 * 48000))
  let measured = 0, guarded = 0
  for (let i = 0; i < 100; i++) {
    const x = Math.fround(i === 34 ? 1 : .25 * Math.sin(i * 1.53))
    const pre = i >= 28 && i < 36
    if (pre !== s.pre) measured = 0
    s.pre = pre
    if (i === 35 || i === 39) {
      s.meterFactor = i === 35 ? 2 : 8
      measured = guarded = 0
    }
    measured = Math.max(input(pre ? x : gain * x, s.meterFactor), measured * fall)
    guarded = Math.max(post(i === 34 ? 38 / 64 : x, s.meterFactor), guarded * fall)
    phases = 0
    dsp.process(s, Float32Array.of(x), Float32Array.of(0), new Float32Array(1), new Float32Array(1))
    assert.equal(dsp.meter.input, measured)
    assert.equal(dsp.meter.guardLeft, guarded)
    // Two stereo detectors (short and long) and one stereo output meter.
    if (i < 28 || i >= 60) assert.equal(phases, 6)
  }
})

test('mode switching keeps one time base on quiet input and avoids stale delayed audio', () => {
  const n = 6144
  for (const rate of rates) {
    const dsp = m.limiterKernel(rate), delay = Math.round(rate * m.limiterAhead)
    const x = mono(n, i => .01 * Math.sin(i * .72)), a = new Float32Array(n), b = new Float32Array(n)
    for (let i = 0; i < n; i += 37) {
      const j = i / 37, part = x => x.subarray(i, i + 37)
      dsp.process({ ...studio, audioLimiterAlgorithm: j % 2 ? 3 : j % 3, audioLimiterOversample: j % 4,
        audioLimiterTransient: j % 3 }, part(x), part(x), part(a), part(b))
    }
    assert.deepEqual(a, b)
    assert.deepEqual(a, mono(n, i => x[i - delay] ?? 0))
  }
})

test('studio masks span block boundaries, extreme inputs, silence recovery and 16× independent reconstruction', () => {
  const measure = reference(64)
  for (const rate of [8000, 16000, 32000, 44100, 48000, 96000, 192000]) {
    // Sweep across successive worklet boundaries, including two hits
    // separated by one sample. The right channel alternates polarity.
    const signal = mono(2304, i => {
      if (i < 64 || i > 1850) return 0
      const phase = i % 129
      return phase < 2 ? 1 : phase < 18 ? .9 * Math.sin(i * 2.64) : .18 * Math.sin(.141 * i)
    })
    const other = signal.map((x, i) => (i % 2 ? -1 : 1) * x * .8)
    for (const mode of [0, 1, 2]) {
      const s = { ...studio, audioLimiterTransient: mode, audioLimiterHold: 0,
        audioLimiterEnhance: 125, audioLimiterSafe: 0, audioLimiterRecovery: .05 }
      const { a, b, meter } = render(rate, s, signal, other, 128)
      const p = Math.max(measure(a), measure(b))
      assert.ok(p <= limit + 1e-6, JSON.stringify({ rate, mode, p, meter }))
      assert.ok(Object.values(meter).every(Number.isFinite))
    }
    const huge = mono(3000, i => i === 127 ? 3e38 : i === 129 ? NaN : 0)
    const { a, b, meter } = render(rate, { ...studio, audioLimiterGain: 18 }, huge, huge.map(() => 0), 128)
    assert.ok(max(a) > .1 && max(a) <= limit && max(b) === 0)
    assert.equal(max(a.subarray(128 + Math.round(rate * m.limiterAhead))), 0)
    assert.ok(Object.values(meter).every(Number.isFinite))
  }
})

test('a clipped near-Nyquist burst at 8 and 16 kHz reserves room for both short filters and sparse phases', () => {
  const measure = reference(64)
  for (const rate of [8000, 16000]) {
    const x = mono(1536, i => i < 80 || i > 1300 ? 0 : Math.sin(i * 2.93))
    const other = mono(x.length, i => i % 93 < 6 ? Math.sin(i * 1.21) : 0)
    for (const factor of [1, 2, 3]) {
      const { a, b } = render(rate, { ...studio, audioLimiterOversample: factor, audioLimiterTransient: 0,
        audioLimiterEnhance: 125, audioLimiterSafe: 0, audioLimiterHold: 0, audioLimiterRelease: 10,
        audioLimiterRecovery: .05 }, x, other, 128)
      assert.ok(measure(a) <= limit && measure(b) <= limit, rate + ' ' + factor)
    }
  }
})

test('unplugging a limiter advances the delayed tail by exactly one output block', () => {
  for (const [rate, width] of [[48000, 64], [48000, 128], [192000, 256]]) {
    let Processor
    runInNewContext(m.limiterSource(), {
      sampleRate: rate, AudioWorkletProcessor: class { port = { postMessage() {} } },
      registerProcessor(_, ctor) { Processor = ctor },
    })
    const music = { limiterCountsMainCut: true, limiterRecoversInGaps: true }
    const settings = { ...base, audioLimiterAlgorithm: 3 }
    const params = Object.fromEntries(m.limiterKeys.map(k => [k, Float32Array.of(settings[k])]))
    const worklet = new Processor({ processorOptions: { immediate: true, ...music } })
    const signal = mono(3 * width, i => i === width - 1 ? .25 : 0)
    const output = new Float32Array(signal.length).fill(1), right = output.slice()
    for (let i = 0; i < signal.length; i += width) {
      const part = x => x.subarray(i, i + width)
      const input = i === width ? [] : [[part(signal)]]
      assert.ok(worklet.process(input, [[part(output), part(right)]], params))
    }
    const { a, b } = render(rate, { ...settings, ...music }, signal, signal, width)
    assert.equal(a.findIndex(Boolean), width - 1 + Math.round(rate * m.limiterAhead))
    assert.deepEqual(output, a)
    assert.deepEqual(right, b)
  }
})
