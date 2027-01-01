import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: "export * from './packages/waterfall-core/src/audio/mastering.ts'; export { eqPlan, filterChoices, outputEQDefaults } from './packages/waterfall-core/src/sim/equalizer.ts'" },
  bundle: true, minify: true, format: 'esm', target: 'es2022', write: false,
})
const {
  doubleRateImpulse, isLinearPhase, masterCoefficients, masterCurve, masterDelay, masterKernel, masterResponse,
  masterCorrection, matchedCoefficients, sectionCoefficients, eqPlan, filterChoices, outputEQDefaults,
} =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const bell = { type: 'peaking', hz: 1173, gain: 12, q: 2 }
const rate = 48000
const db = x => 20 * Math.log10(x)
function close(actual, expected, tolerance = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should be within ${tolerance} of ${expected}`)
}

// Slow direct summation, independent of the plotting transform. Subtract the
// dry delay in the angle before adding back any unprocessed signal.
function measure(h, cycles, delay, wet = 1, dry = 0) {
  let x = dry, y = 0
  for (let i = 0; i < h.length; i++) {
    const w = 2 * Math.PI * cycles * (i - delay)
    x += wet * h[i] * Math.cos(w)
    y -= wet * h[i] * Math.sin(w)
  }
  return Math.hypot(x, y)
}

test('TIDEGLASS places corners and reciprocal shelves at the prewarped frequency', () => {
  for (const hz of [20, 1173, 19000]) {
    for (const type of ['lowshelf', 'highshelf', 'peaking', 'lowpass', 'highpass']) {
      const point = { ...bell, type, hz, q: Math.SQRT1_2 }
      const curve = masterCurve([point], rate, 1, false, [hz], 1, 0)
      close(curve[0], type.endsWith('pass') ? db(Math.SQRT1_2) : type === 'peaking' ? 12 : 6)
      if (type.endsWith('pass')) continue
      const pair = [point, { ...point, gain: -12 }]
      for (const v of masterCurve(pair, rate, 1, false, [0, hz, 2411, 22000], 1, 0)) close(v, 0)
    }
  }
  const low = { ...bell, type: 'lowshelf', q: 0.35 }
  assert.notDeepEqual(masterCoefficients(low, rate), masterCoefficients({ ...low, q: 1.41 }, rate))
  assert.equal(masterDelay(rate, 1, false), 0)
})

test('flat kernels null at an integer dry tap with delay scaled by rate and resolution', () => {
  for (const [hz, scale] of [[44100, 1], [48000, 1], [96000, 2], [192000, 4]]) {
    for (const engine of [2, 3, 4]) {
      const h = masterKernel([], hz, engine, false)
      assert.equal(h.length, scale * (4096 << (engine - 2)))
      const delay = masterDelay(hz, engine, true)
      assert.equal(delay, h.length / 2)
      assert.equal(h[delay], 1)
      assert.ok(h.every((v, i) => i === delay || !v))
    }
  }
})

test('linear kernels retain a centered symmetric impulse and increasingly resolve a narrow bass boost', () => {
  let previous = -Infinity
  for (const engine of [2, 3, 4]) {
    const h = masterKernel([{ ...bell, hz: 65, q: 12 }], rate, engine, false)
    const d = masterDelay(rate, engine, false)
    assert.equal(h[0], 0)
    assert.ok(h.every((v, i) => !i || v === h[2 * d - i]))
    const gain = db(measure(h, 65 / rate, d))
    assert.ok(gain > previous && gain <= 12.01, `${gain} follows ${previous}`)
    previous = gain
  }
})

test('the 2× halfband rejects images by over 120 dB and leaves the passband flat', () => {
  const h = doubleRateImpulse()
  // Frequencies in cycles per doubled-rate sample. At 44.1 kHz the test
  // passband extends to 20.286 kHz and the stopband starts at 23.814 kHz.
  for (let i = 0; i <= 460; i++) {
    const f = i / 2000
    close(measure(h, f, 128, 0.5), 1, 1e-6)
    close(measure(h, 0.5 - f, 128, 0.5), 0, 1e-6)
  }
})

test('2× processing follows the high-rate response without changing the host clock', () => {
  const points = [{ ...bell, hz: 18000, q: 1 }]
  const frequencies = [9500, 16000, 18000, 20000]
  const expected = masterCurve(points, 2 * rate, 1, false, frequencies, 1, 0)
  const live = masterCurve(points, rate, 1, true, frequencies, 1, 0)
  for (const [i, value] of live.entries()) close(value, expected[i], .002)
  const base = masterCurve(points, rate, 1, false, frequencies, 1, 0)
  assert.ok(Math.abs(expected[0] - base[0]) > 1)
  const h = masterKernel(points, rate, 2, true)
  const d = masterDelay(rate, 2, true)
  for (const [i, hz] of frequencies.entries()) close(db(measure(h, hz / rate, d)), expected[i], 0.002)
})

test('the preview measures the actual mixed kernel, with and without phase cancellation', () => {
  const sections = [bell, { ...bell, type: 'highpass', hz: 75 }, { ...bell, type: 'highshelf', hz: 9200, gain: -8 }]
  const frequencies = [0, .1, 31.4, 67.3, 82, 103.7, 709, 1173, 3021, 7643, 19749, rate / 2 - .1, rate / 2]
  for (const [engine, oversample] of [[2, false], [3, true], [4, false]]) {
    const d = masterDelay(rate, engine, oversample)
    const h = masterKernel(sections, rate, engine, oversample)
    const curve = masterCurve(sections, rate, engine, oversample, frequencies, 0.62, 0.38)
    const probe = masterResponse(sections, rate, engine, oversample, 0.62, 0.38)
    for (const [i, hz] of frequencies.entries()) close(curve[i], db(measure(h, hz / rate, d, 0.62, 0.38)), 0.005)
    // The moving cursor also lands between the plotted samples.
    for (const hz of [997, 1172, 1174, 17931]) close(probe(hz), db(measure(h, hz / rate, d, 0.62, 0.38)), 0.005)
    h.fill(0)
    assert.ok(masterKernel(sections, rate, engine, oversample).some(Boolean))
  }
})

test('the longest kernel remains stable at 192 kHz across the 16-bit FFT index boundary', () => {
  const h = masterKernel([bell], 192000, 4, false)
  assert.equal(h.length, 65536)
  close(db(measure(h, bell.hz / 192000, h.length / 2)), bell.gain, 0.01)
})

test('oversampled corners respect the original Nyquist limit on low-rate devices', () => {
  const saved = { ...bell, hz: 20000 }
  const limited = { ...bell, hz: 16000 * 0.49 }
  assert.deepEqual(masterKernel([saved], 16000, 2, true), masterKernel([limited], 16000, 2, true))
  for (const hz of [16000, 32000]) {
    const corner = .49 * hz
    const point = { ...saved, type: 'highpass', q: Math.SQRT1_2 }
    const [value] = masterCurve([point], hz, 1, true, [corner], 1, 0)
    close(value, db(Math.SQRT1_2), .001)
    close(db(measure(masterKernel([point], hz, 4, true), .49, 8192)), db(Math.SQRT1_2), .01)
  }
  assert.equal(saved.hz, 20000)
})

test('minimum phase resolves slow poles even with the 2× converter active', () => {
  for (const hz of [20, 60, 240]) {
    const peak = { ...bell, q: 20, hz, gain: 24 }
    const notch = { ...peak, type: 'notch' }
    close(masterCurve([peak], rate, 1, true, [hz], 1, 0)[0], 24, .001)
    assert.ok(masterCurve([notch], rate, 1, true, [hz], 1, 0)[0] < -100)
    const low = { ...peak, gain: -24 }
    close(masterCurve([low, low], rate, 1, true, [hz], 1, 0)[0], -48, .001)
  }
})

test('mutable automation frames cannot poison cached kernels or their signed previews', () => {
  // Alternate more designs than the cache holds, using the same objects.
  // Compare the mixed response directly with the actual tap sum so a
  // stale spectrum cannot pass just because the new kernel is correct.
  const bank = [{ type: 'highpass', q: .7, gain: 0, hz: 800 }]
  const original = masterKernel(bank, rate, 2, true)
  const probes = [0, .1, 17.9, 125, 799.8, 4001, 19400, rate / 2]
  for (let i = 0; i < 10; i++) {
    bank[0].hz = 800 + 17 * i
    const engine = 2 + i % 3
    const doubled = i % 2 === 0
    const taps = masterKernel(bank, rate, engine, doubled)
    const curve = masterCurve(bank, rate, engine, doubled, probes, .75, .25)
    for (const [j, frequency] of probes.entries()) {
      const expected = db(measure(taps, frequency / rate, taps.length / 2, .75, .25))
      close(curve[j], expected, .0001)
    }
    taps.fill(NaN)
    assert.deepEqual(masterCurve(bank, rate, engine, doubled, probes, .75, .25), curve)
  }
  bank[0].hz = 800
  assert.deepEqual(masterKernel(bank, rate, 2, true), original)
})

test('every supported shape stays stable at the rate, Q and gain extremes', () => {
  // For normalized z² + a1 z + a2, these strict inequalities put
  // both poles inside the unit circle without a root finder.
  for (const type of ['peaking', 'lowshelf', 'highshelf', 'notch', 'bandpass', 'highpass', 'lowpass']) {
    for (const host of [16000, 44100, 48000, 96000, 192000]) {
      for (const hz of [20, 20000]) for (const q of [.05, 20]) for (const gain of [-24, 24]) {
        const terms = masterCoefficients({ type, hz, gain, q }, host)
        const [, , , a0, a1, a2] = terms
        const label = [type, host, hz, q, gain].join('/')
        assert.ok(terms.every(Number.isFinite), label)
        assert.equal(a0, 1, label)
        assert.ok(Math.abs(a2) < 1 && 1 + a1 + a2 > 0 && 1 - a1 + a2 > 0, label)
      }
    }
  }
})

// Power of the analog prototype, written out from its transfer function.
function analogDb({ type, hz, q, gain }, f) {
  const a = 10 ** (gain / 40), r = Math.sqrt(a), x = f / hz, w = x / (type.endsWith('shelf') ? Math.min(1.41, Math.max(.35, q)) : q)
  const [n, m, d, e] = {
    peaking: [1 - x * x, w * a, 1 - x * x, w / a],
    lowshelf: [a * (a - x * x), a * r * w, 1 - a * x * x, r * w],
    highshelf: [a * (1 - a * x * x), a * r * w, a - x * x, r * w],
    lowpass: [1, 0, 1 - x * x, w], highpass: [x * x, 0, 1 - x * x, w],
    notch: [1 - x * x, 0, 1 - x * x, w], bandpass: [0, w, 1 - x * x, w],
  }[type]
  return db(Math.hypot(n, m) / Math.hypot(d, e))
}
const matchedCases = (corners, widths) => ['peaking', 'lowshelf', 'highshelf', 'lowpass', 'highpass', 'notch', 'bandpass']
  .flatMap(type => corners.flatMap(hz => widths.flatMap(q =>
    (type === 'peaking' || type.endsWith('shelf') ? [-24, -6, 6, 24] : [0]).map(gain => ({ type, hz, q, gain })))))

test('matched filters follow the analog curve where warped ones close up near the top', () => {
  const frequencies = Array.from({ length: 120 }, (_, i) => 20 * 1000 ** (i / 119))
  function worst(host, engine) {
    const result = {}
    for (const point of matchedCases([40, 1000, 5000, 10000, 16000], [.5, Math.SQRT1_2, 1, 1.4])) {
      const curve = masterCurve([point], host, engine, false, frequencies, 1, 0)
      const error = Math.max(...curve.map((v, i) => {
        const target = analogDb(point, frequencies[i])
        return target < -50 ? 0 : Math.abs(v - target)
      }))
      result[point.type] = Math.max(result[point.type] ?? 0, error)
    }
    return result
  }
  for (const [host, limit] of [[44100, 1.6], [48000, .9], [96000, .15]]) {
    const matched = worst(host, 5), warped = worst(host, 1)
    for (const [type, error] of Object.entries(matched)) {
      assert.ok(error < limit, [type, host, error].join(' '))
      assert.ok(error < warped[type] / 4, [type, host, error, warped[type]].join(' '))
    }
  }
  const presence = { type: 'peaking', hz: 15000, q: Math.SQRT1_2, gain: 24 }
  close(masterCurve([presence], 44100, 5, false, [15000], 1, 0)[0], 24, .001)
})

test('matched filters stay stable at every rate and dial limit, and flat settings pass through', () => {
  for (const host of [16000, 32000, 44100, 48000, 96000, 192000]) {
    for (const point of matchedCases([20, 137, 5000, 7999, 15680, 17413, 19657, 20000], [.05, .18, .7, 1.5, 6.7, 20, 72])) {
      const terms = matchedCoefficients(point, host), [, , , a0, a1, a2] = terms
      const label = JSON.stringify([host, point])
      assert.ok(terms.every(Number.isFinite), label)
      assert.equal(a0, 1, label)
      assert.ok(Math.abs(a2) < 1 && 1 + a1 + a2 > 0 && 1 - a1 + a2 > 0, label)
    }
    for (const hz of [20, 1000, 20000]) {
      for (const v of masterCurve([{ type: 'peaking', hz, q: 1, gain: 0 }], host, 5, false, [20, 900, 7000], 1, 0)) close(v, 0, 1e-6)
    }
  }
})

test('turning a matched dial moves the curve without a jump', () => {
  const frequencies = [500, 2000, 6000, 10000, 14000, 18000]
  const sweep = (type, change, steps) => {
    let previous, most = 0
    for (let i = 0; i <= steps; i++) {
      const point = { type, hz: 9000, q: .9, gain: 9, ...change(i / steps) }
      const now = masterCurve([point], 48000, 5, false, frequencies, 1, 0).map((v, k) => v - analogDb(point, frequencies[k]))
      if (previous) most = Math.max(most, ...now.map((v, k) => Math.abs(v - previous[k])))
      previous = now
    }
    return most
  }
  for (const type of ['peaking', 'lowshelf', 'highshelf']) {
    assert.ok(sweep(type, x => ({ hz: 20 * 1000 ** x }), 1200) < .2, type + ' Hz')
    assert.ok(sweep(type, x => ({ gain: 48 * x - 24 }), 1200) < .1, type + ' gain')
  }
})

// The sections of a 96 dB cut or bell, as the scene builds them from its dials.
const steep = (type, hz, gain = 0, q = 1) => eqPlan('audio', { ...outputEQDefaults, audioEqEngine: 5,
  audioEqCType: filterChoices.findIndex(([label]) => label === type + ' · 96 dB/oct'),
  audioEqCHz: hz, audioEqCGain: gain, audioEqCQ: q }).lanes[0].filters

test('a steep high cut near the top of the band never boosts what it passes', () => {
  for (const [host, hz] of [[32000, 15680], [44100, 20000], [48000, 20000]]) {
    const heard = Array.from({ length: 90 }, (_, i) => 20 * (.9 * Math.min(hz, host / 2) / 20) ** (i / 89))
    for (const v of masterCurve(steep('High cut', hz), host, 5, false, heard, 1, 0)) assert.ok(v < .5, [host, hz, v].join(' '))
  }
})

test('a hertz on a sharp dial never flips the curve to another fit', () => {
  const probes = [500, 6000, 9450, 14400]
  for (const [host, from, build] of [
    [32000, 17470, hz => [{ type: 'peaking', hz, q: 20, gain: 24 }]],
    [48000, 4870, hz => steep('Bell', hz, 24, .3)],
    [48000, 11000, hz => steep('Bell', hz, -24, 3)],
    [44100, 15670, hz => steep('High cut', hz)],
  ]) {
    let before
    for (let i = 0; i <= 24; i++) {
      const now = masterCurve(build(from + i), host, 5, false, probes, 1, 0)
      if (before) now.forEach((v, k) => {
        if (v > -40) assert.ok(Math.abs(v - before[k]) < .15, [host, from + i, probes[k], v, before[k]].join(' '))
      })
      before = now
    }
  }
})

test('a warped steep bell bends as one curve and keeps its full gain near the top', () => {
  for (const engine of [1, 2]) for (const gain of [24, -24]) {
    const [level] = masterCurve(steep('Bell', 20000, gain, 10), 44100, engine, false, [20000], 1, 0)
    close(level, gain, .02)
  }
})

test('linear phase hears a sharp bass bell between two points of its grid', () => {
  // At 22 Hz a 96 dB bell with a Q of 20 is about 1 Hz wide. The grid is 2.9 Hz.
  const levels = [22, 22.25, 22.5, 22.75, 23].map(hz => masterCurve(steep('Bell', hz, 24, 20), 48000, 6, false, [22], 1, 0)[0])
  for (const [i, v] of levels.entries()) if (i) assert.ok(Math.abs(v - levels[i - 1]) < .5, levels.join(' '))
})

test('natural phase keeps the level under a stack of steep cuts', () => {
  // Six cuts delay the pulse far past 32 frames. Its tail grows to hold it.
  for (const hz of [60, 1000, 9000]) {
    const stack = Array.from({ length: 6 }, () => steep('High cut', hz)).flat()
    for (const v of masterCurve(stack, 48000, 9, false, [hz * .1, hz * .5], 1, 0)) close(v, 0, .15)
  }
  const [first] = masterCorrection(steep('High cut', 1000), rate), whole = masterCorrection(steep('Bell', 1000, 12), rate)
  assert.ok(Math.abs(first) < 1e-3)
  assert.equal(whole.length, 65)
})

test('the matched engine adds no delay of its own and leaves the other engines alone', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(isLinearPhase),
    [false, false, true, true, true, false, true, true, true, false])
  assert.equal(masterDelay(48000, 5, false), 0)
  assert.equal(masterDelay(48000, 5, true), masterDelay(48000, 1, true))
  assert.throws(() => masterKernel([bell], rate, 5, false), RangeError)
  for (const point of matchedCases([60, 9000], [.7])) for (const doubled of [false, true])
    for (const engine of [1, 2, 3, 4])
      assert.deepEqual(sectionCoefficients(point, rate, engine, doubled), masterCoefficients(point, doubled ? 2 * rate : rate))
})

test('linear phase can follow the analog curve with the same lengths', () => {
  const frequencies = Array.from({ length: 60 }, (_, i) => 200 * 100 ** (i / 59))
  for (const [engine, older] of [[6, 2], [7, 3], [8, 4]]) for (const oversample of [false, true]) {
    assert.equal(masterDelay(48000, engine, oversample), masterDelay(48000, older, false))
    const h = masterKernel([bell], rate, engine, oversample), center = masterDelay(rate, engine, oversample)
    for (const i of [1, 40, 900]) close(h[center - i], h[center + i], 1e-7)
  }
  for (const point of [{ type: 'peaking', hz: 15000, q: Math.SQRT1_2, gain: 24 }, { type: 'highshelf', hz: 9000, q: .7, gain: -12 }]) {
    const curve = masterCurve([point], 44100, 7, false, frequencies, 1, 0), warped = masterCurve([point], 44100, 3, false, frequencies, 1, 0)
    const worst = list => Math.max(...list.map((v, i) => Math.abs(v - analogDb(point, frequencies[i]))))
    assert.ok(worst(curve) < .05, point.type + ' ' + worst(curve))
    assert.ok(worst(warped) > 1, point.type + ' ' + worst(warped))
  }
})

test('natural phase restores the analog level and phase with 32 frames of delay', () => {
  const bands = [[60, 1, 12], [250, 2, -9], [900, .7, 6], [2500, 4, -12], [6000, 1, 9], [11000, 3, -18], [15000, Math.SQRT1_2, 15], [18500, 2, -12]]
    .map(([hz, q, gain]) => ({ type: 'peaking', hz, q, gain }))
  assert.equal(masterDelay(48000, 9, false), 32)
  assert.equal(masterDelay(48000, 9, true), 32)
  assert.throws(() => masterKernel([bell], rate, 9, false), RangeError)
  assert.deepEqual([...masterCorrection([], rate)].filter(Boolean), [1])
  const taps = masterCorrection(bands, rate)
  assert.equal(taps.length, 65)
  let level = 0, turn = 0
  for (let f = 20; f < 20000; f *= 1.02) {
    const w = 2 * Math.PI * f / rate
    let x = 0, y = 0
    taps.forEach((v, i) => { x += v * Math.cos(w * (i - 32)); y -= v * Math.sin(w * (i - 32)) })
    const times = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
    const over = (a, b) => { const p = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / p, (a[1] * b[0] - a[0] * b[1]) / p] }
    let error = [x, y]
    for (const point of bands) {
      const [b0, b1, b2, , a1, a2] = matchedCoefficients(point, rate)
      const at = (p, q, r) => [p + q * Math.cos(w) + r * Math.cos(2 * w), -q * Math.sin(w) - r * Math.sin(2 * w)]
      const a = 10 ** (point.gain / 40), u = f / point.hz
      error = times(error, over(at(b0, b1, b2), at(1, a1, a2)))
      error = over(error, over([1 - u * u, u * a / point.q], [1 - u * u, u / a / point.q]))
    }
    level = Math.max(level, Math.abs(db(Math.hypot(...error))))
    turn = Math.max(turn, Math.abs(Math.atan2(error[1], error[0])) * 180 / Math.PI)
  }
  assert.ok(level < .1, level + ' dB')
  assert.ok(turn < .6, turn + ' degrees')
})

test('turning Frequency near the top of a steep bell never jumps', () => {
  // The fits that place the dip used to vanish above the last corner: 2 dB from one step of the dial.
  const response = (terms, hz, host) => {
    const s = Math.sin(Math.PI * hz / host) ** 2
    const power = (x, y, z) => (x + y + z) ** 2 - 4 * s * (x * y + 4 * x * z + y * z) + 16 * s * s * x * z
    return 10 * Math.log10(power(terms[0], terms[1], terms[2]) / power(1, terms[4], terms[5]))
  }
  const shape = filterChoices.findIndex(([name]) => name === 'Bell · 96 dB/oct')
  for (const [q, gain, from] of [[3, 24, 19100], [1, 9, 13980]]) {
    let last
    for (let hz = from; hz < from + 130; hz++) {
      const plan = eqPlan('audio', { ...outputEQDefaults, audioEqEngine: 5, audioEqCType: shape, audioEqCHz: hz, audioEqCQ: q, audioEqCGain: gain })
      const now = [12000, 18664, 19300, 19845].map(at =>
        plan.lanes[0].filters.reduce((sum, point) => sum + response(matchedCoefficients(point, 44100), at, 44100), 0))
      for (const [i, level] of now.entries()) if (last)
        assert.ok(Math.abs(level - last[i]) < .8, `${hz} Hz, Q ${q}: ${last[i].toFixed(2)} to ${level.toFixed(2)} dB`)
      last = now
    }
  }
})
