import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['color-catalog', 'color-kernel', 'drive-processor', 'half-band', 'rotor-kernel', 'wavefolder', 'insert-design', 'rack-edit', 'effect-chains',
      'settings', 'config', 'audio-timing', 'converter-kernel', 'camera', 'dynamics', 'share', 'strip-worklet']
      .map(name => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n'),
  },
  loader: { '.bin': 'binary' }, bundle: true, minify: true, platform: 'node', format: 'esm', write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const effects = ['Converter', ...m.colorNames]
test('added strip devices have separate keys, save correctly and preserve controls on removal', async () => {
  const s = { ...m.preset(0), effectChains: {} }
  const seen = new Set()
  for (const id of [...m.channelIds, 'Master']) {
    const k = m.deviceKeys(id)
    for (const effect of effects) {
      const key = effect === 'Converter' ? k.audioConverterBypass : k[m.colorPower[effect]]
      assert.ok(!seen.has(key), key)
      seen.add(key)
      const patch = m.editRack(s, id, { add: effect })
      assert.ok(patch, id + effect)
      Object.assign(s, patch)
      assert.equal(s[key], 0)
      assert.equal(m.effectOrder(s, id).at(-1), effect)
      assert.equal(m.editRack(s, id, { add: effect }), undefined)
    }
    s[k.audioConverterBits] = id === 'Master' ? 14 : 6
    Object.assign(s, m.editRack(s, id, { remove: 'Converter' }))
    assert.ok(!m.rackOrder(s, id).includes('Converter'))
    Object.assign(s, m.editRack(s, id, { add: 'Converter' }))
    assert.equal(s[k.audioConverterBits], id === 'Master' ? 14 : 6)
  }
  const cam = new m.CameraRig(), sim = new m.Simulation()
  const copy = m.restoreScene(m.sceneJSON(s, cam, sim, 0), cam, sim).settings
  assert.deepEqual(copy.effectChains, s.effectChains)
  assert.equal(copy.audioFxTapeAConverterBits, 6)
  assert.equal(copy.audioConverterBits, 14)
})
test('sampler delay is paid by each parallel stage only once', () => {
  for (const rate of [44100, 48000, 96000]) {
    const s = { ...m.defaults, effectChains: { Falls: ['Converter'], TapeA: ['Converter'] },
      audioFxFallsConverterBypass: 0, audioFxTapeAConverterBypass: 0 }
    const wait = m.converterDelay(rate) / rate
    assert.deepEqual(m.mixTiming(s, undefined, rate), { sources: wait, returns: wait })
    s.audioFxFallsConverterClock = 1
    s.audioFxTapeAConverterMix = 0
    assert.deepEqual(m.mixTiming(s, undefined, rate), { sources: 0, returns: 0 })
  }
})
function render(effect, patch, signal, rate = 48000) {
  const keys = m.colorFields[effect]
  const s = { ...Object.fromEntries(keys.map(k => [k, m.color.defaults[k]])), audioTempo: 120, ...patch }
  const source = effect === 'ROT0R' ? m.rotorFactory()
    : effect === 'Wavefolder' ? m.wavefolderSource() : m.colorKernel.toString()
  const factory = Function('return (' + source + ')')()
  const kernel = factory(rate, s, effect)
  const l = new Float32Array(signal.length), r = new Float32Array(signal.length)
  kernel.process(0, signal, signal, l, r)
  return [l,r]
}
test('every new kernel runs from its minified worklet source and produces finite stereo output', () => {
  const input = Float32Array.from({length: 48000}, (_, i) => .65*Math.sin(i*.18))
  for (const name of m.colorNames) for (const output of render(name, {}, input)) {
    assert.ok(output.every(Number.isFinite), name)
    assert.ok(output.some((v,i) => Math.abs(v - input[i]) > 1e-4), name)
  }
})
test('Trails reads the first fractional repeat across the buffer boundary without poisoning feedback', () => {
  for (const rate of [32000, 48000, 96000]) {
    // At 48 kHz the longer tap is 24660.000000000004 samples.
    const time = 375
    const x = new Float32Array(rate * 3)
    x[0] = .5
    const [l, r] = render('Trails', { audioTrailMix: 100, audioTrailTime: time,
      audioTrailWidth: 100, audioTrailFeedback: 65 }, x, rate)
    assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite))
    const left = rate * time / 1000
    const right = Math.round(left * 1.37)
    assert.equal(l.findIndex(v => Math.abs(v) > 1e-5), left)
    assert.equal(r.findIndex(v => Math.abs(v) > 1e-5), right)
    assert.ok(r[right] > .08 && l[left + right] > .01)
  }
})

test('Spectrum keeps the last band finite after gliding down to a short delay', () => {
  const frame = { audioTempo: 120, audioPrismMix: 100, audioPrismFeedback: 85,
    audioPrismSpread: 55, audioPrismBand8: 952 }
  const kernel = m.colorKernel(48000, frame, 'Spectrum')
  kernel.update({ ...frame, audioPrismBand8: 8 })
  // After one ring, the smoothed delay is still just above 384 samples.
  const x = new Float32Array(97000)
  x[96001] = .5
  const l = new Float32Array(x.length), r = new Float32Array(x.length)
  kernel.process(0, x, x, l, r)
  assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite))
  assert.ok(Math.abs(r[96001 + 384]) > .05)
})

test('complementary delay bands reconstruct exactly and dotted repeats land at 375 ms', () => {
  const impulse = new Float32Array(48000)
  impulse[0] = .7
  const patch = { audioPrismSpread: 0, audioPrismMix: 100, audioPrismFeedback: 0 }
  for (let n=1; n<=8; n++) patch['audioPrismBand'+n] = 30
  const [echo] = render('Spectrum', patch, impulse)
  assert.ok(Math.abs(echo[1440] - .7) < 1e-6)
  assert.ok(echo.every((x,i) => i===1440 || Math.abs(x)<1e-6))
  const [dotted] = render('Dotted', { audioDottedMix:100 }, impulse)
  assert.equal(dotted.findIndex(x=>Math.abs(x)>1e-6),18000)
})
// The text that goes to the audio thread, for the plain Drive, the one at a
// higher rate and the old TURBULENCE.
const moves = [['Drive', false], ['Drive', true], ['TURBULENCE', false]]
const colorFactory = name => Function('return (' + (name === 'Drive' ? m.driveSource() : m.colorKernel.toString()) + ')')()
test('Drive gain moves smoothly on a held signal and lands on the saved sound', () => {
  for (const rate of [32000, 44100, 48000, 96000, 192000]) for (const [name, extraOversampling] of moves) {
    const factory = colorFactory(name)
    const max = name === 'Drive' ? 30 : 24
    const frame = db => name === 'Drive'
      ? { extraOversampling, audioTempo: 120, audioBurnMix: 100, audioBurnCutoff: 8200, audioBurnDrive: db }
      : { audioTempo: 120, audioFlightMix: 100, audioFlightCutoff: 4600, audioFlightDrive: db, audioFlightDepth: 0 }
    const moving = factory(rate, frame(0), name), saved = factory(rate, frame(max), name)
    const x = new Float32Array(128).fill(.4), y = new Float32Array(128).fill(-.23)
    const l = new Float32Array(128), r = new Float32Array(128)
    const a = new Float32Array(128), b = new Float32Array(128)
    let previous = 0, jump = 0, initialLevel = 0
    for (let block = 0; block < 84; block++) {
      if (block === 20 || block === 23) moving.update(frame(max))
      if (block === 21) moving.update(frame(0))
      if (block > 23) moving.update(frame(max))
      moving.process(block * 128 / rate, x, y, l, r)
      saved.process(block * 128 / rate, x, y, a, b)
      if (block === 19) {
        initialLevel = l[127]
        assert.ok(initialLevel - a[127] > .1)
      }
      if (block >= 20) assert.ok(Math.max(...l) <= initialLevel + 1e-4, 'gain change swelled above both endpoints')
      for (const v of l) {
        if (block >= 20) jump = Math.max(jump, Math.abs(v - previous))
        previous = v
      }
    }
    assert.ok(jump < .006 * 48000 / rate, name + ' at ' + rate + ' Hz jumped ' + jump)
    assert.deepEqual(l, a)
    assert.deepEqual(r, b)
  }
})

test('gate steps mute and reopen the signal, and peak limit stays linked', () => {
  const x = new Float32Array(24000).fill(.7)
  const [y] = render('TURBULENCE',{audioFlightMix:100,audioFlightEcho:0,audioFlightDepth:100,audioFlightPattern:5},x)
  assert.ok(y[5000]>.1 && y[11000]<.001 && y[16500]>.1)
  const [offset] = render('TURBULENCE',{audioFlightMix:100,audioFlightEcho:0,audioFlightDepth:100,audioFlightPattern:5,phase:1},x)
  assert.ok(offset[5000]<.001 && offset[11000]>.1)
  const [peaks] = render('Peak',{audioPeakCeiling:-12},x)
  assert.ok(peaks.every(v=>Math.abs(v)<.2512))
})

test('TURBULENCE starts on the actual step and smooths the next edge across render blocks', () => {
  for (const rate of [32000, 44100, 48000, 96000]) {
    const s = { ...m.color.defaults, audioTempo: 120, audioFlightDepth: 100,
      audioFlightPattern: 1, audioFlightEcho: 0, audioFlightMix: 100 }
    const dsp = m.colorKernel(rate, s, 'TURBULENCE')
    const input = new Float32Array(128).fill(.7)
    const l = new Float32Array(128), r = new Float32Array(128)
    // Step 16 is off, step 1 is on. Open on a block boundary after a loop.
    dsp.process(2 - 128 / rate, input, input, l, r)
    assert.ok(l.every(v => v === 0) && r.every(v => v === 0), String(rate))
    dsp.process(2, input, input, l, r)
    assert.ok(l[0] > 0 && l[0] < .01 && l[127] > .05)
    assert.deepEqual(r, l)
    dsp.process(2 + 128 / rate, input, input, l, r)
    assert.ok(l[0] > .05)
  }
})

test('a peak in one ear attenuates both channels by the same amount', () => {
  const s = { audioTempo: 120, audioPeakCeiling: -6, audioPeakRelease: 110 }
  const dsp = m.colorKernel(48000, s, 'Peak')
  const input = Float32Array.of(1, .8, .3, -.1), other = Float32Array.of(-.25, -.2, -.075, .025)
  const l = new Float32Array(4), r = new Float32Array(4)
  dsp.process(0, input, other, l, r)
  assert.ok(Math.abs(l[0] - 10 ** (-6 / 20)) < 1e-6)
  for (let i = 0; i < 4; i++) assert.equal(l[i], -4 * r[i])
})

test('a live low pass sweep keeps a held tone continuous across worklet blocks', () => {
  for (const rate of [32000, 44100, 48000, 96000]) for (const [name, extraOversampling] of moves) {
    const factory = colorFactory(name)
    const frame = hz => name === 'TURBULENCE'
      ? { audioTempo: 120, audioFlightCutoff: hz, audioFlightResonance: 24, audioFlightDepth: 0, audioFlightMix: 100 }
      : { extraOversampling, audioTempo: 120, audioBurnCutoff: hz, audioBurnMix: 100 }
    const low = name === 'TURBULENCE' ? 100 : 150
    const dsp = factory(rate, frame(low), name)
    const high = factory(rate, frame(9600), name)
    const left = new Float32Array(128), right = new Float32Array(128)
    const a = new Float32Array(128), b = new Float32Array(128)
    let previous = 0, jump = 0
    for (let block = 0; block < 100; block++) {
      if (block === 31 || block === 60) dsp.update(frame(9600))
      if (block === 33) dsp.update(frame(low))
      const at = block * 128
      const x = Float32Array.from(left, (_, i) => .21 * Math.sin(2 * Math.PI * 113 * (at + i) / rate))
      dsp.process(at / rate, x, x, left, right)
      high.process(at / rate, x, x, a, b)
      for (const v of left) {
        if (block >= 31) jump = Math.max(jump, Math.abs(v - previous))
        previous = v
      }
    }
    assert.ok(jump < .025 * 48000 / rate, name + ' at ' + rate + ' Hz jumped ' + jump)
    assert.deepEqual(left, right)
    assert.deepEqual(left, a)
  }
})

test('Drive at a higher rate folds no false tones and keeps the sound of the plain one', () => {
  const n = 9600, dials = { audioTempo: 120, audioBurnMix: 100, audioBurnCutoff: 18000 }
  const play = (rate, s, hz, amp) => {
    const x = Float32Array.from({ length: n * 2 }, (_, i) => amp * Math.sin(2 * Math.PI * hz * i / rate))
    const l = new Float32Array(n * 2), r = l.slice()
    m.makeDrive(rate, { ...dials, ...s }).process(0, x, x, l, r)
    assert.deepEqual(l, r)
    return l.subarray(n)
  }
  const line = (y, rate, hz) => {
    let re = 0, im = 0
    for (let i = 0; i < n; i++) {
      re += y[i] * Math.cos(2 * Math.PI * hz * i / rate)
      im += y[i] * Math.sin(2 * Math.PI * hz * i / rate)
    }
    return 2 * Math.hypot(re, im) / n
  }
  for (const rate of [48000, 96000]) {
    // Odd harmonics of 5015 Hz above half the rate come back between the wanted
    // tones. Each of these places is one that a harmonic up to the 99th folds to.
    const false_ = (y, hz) => {
      let most = 0
      for (let k = 3; k < 100; k += 2) {
        const turned = k * hz % rate, at = Math.min(turned, rate - turned)
        if (k * hz > rate / 2 && at < 16000 && at % hz) most = Math.max(most, line(y, rate, at))
      }
      return 20 * Math.log10(most / line(y, rate, hz))
    }
    const plain = false_(play(rate, { audioBurnDrive: 30 }, 5015, .5), 5015)
    const clean = false_(play(rate, { audioBurnDrive: 30, extraOversampling: true }, 5015, .5), 5015)
    assert.ok(plain > -30 && clean < -68, `${rate} Hz: ${clean} dB, plain ${plain} dB`)
    // Below the folding both have the same tone and the same third harmonic.
    for (const audioBurnDrive of [0, 12, 30]) for (const audioBurnMix of [40, 100]) {
      const s = { audioBurnDrive, audioBurnMix, audioBurnCutoff: 4000 }
      const was = play(rate, s, 200, .3), now = play(rate, { ...s, extraOversampling: true }, 200, .3)
      for (const hz of [200, 600]) {
        const off = 20 * Math.log10(line(now, rate, hz) / line(was, rate, hz))
        assert.ok(Math.abs(off) < .1, `${hz} Hz at ${audioBurnDrive} dB, Mix ${audioBurnMix}: ${off} dB`)
      }
    }
  }
  // Halfway on Mix, a quiet tone is the mean of itself and of itself through the
  // low pass of the circuit, 1 / (1 - w² + 1.42 jw), so both sides are in step. The
  // curve takes the mean of two samples at 192 kHz, which turns the tone by half a
  // sample and lowers it by the cosine of that angle.
  for (const hz of [1000, 5000, 9000, 14000]) {
    const w = hz / 18000, size = Math.hypot(1 - w * w, 1.42 * w)
    const half = Math.PI * hz / 192000, bent = Math.cos(half) / size, late = half + Math.atan2(1.42 * w, 1 - w * w)
    const want = Math.hypot(1 + bent * Math.cos(late), bent * Math.sin(late)) / 2
    const heard = line(play(48000, { audioBurnDrive: 0, audioBurnMix: 50, extraOversampling: true }, hz, .01), 48000, hz) / .01
    const off = 20 * Math.log10(heard / want)
    assert.ok(Math.abs(off) < .1, `${hz} Hz halfway: ${off} dB`)
  }
})

test('Drive at a higher rate bends each ear by the mean of the curve, also while a fade turns back', () => {
  // The same path written out plainly: every area worked out from its own sample.
  const rate = 48000, over = 4, n = 64 * 60
  const dials = db => ({ extraOversampling: true, audioTempo: 120, audioBurnDrive: db, audioBurnCutoff: 9000, audioBurnMix: 70 })
  const wave = [101, 173].map(hz => Float32Array.from({ length: n }, (_, i) =>
    .6 * Math.sin(2 * Math.PI * hz * i / rate) + .3 * Math.sin(2 * Math.PI * hz * 31.7 * i / rate)))
  // From 0 to 24 dB, and back to 0 before that fade of 8 ms is over.
  const edits = new Map([[640, 24], [896, 0]]), gains = [1, 10 ** (24 / 20)], fade = .008 * rate * over
  const dsp = m.makeDrive(rate, dials(0)), out = wave.map(() => new Float32Array(n))
  for (let at = 0; at < n; at += 64) {
    if (edits.has(at)) dsp.update(dials(edits.get(at)))
    dsp.process(0, ...wave.map(x => x.subarray(at, at + 64)), ...out.map(y => y.subarray(at, at + 64)))
  }
  const logCosh = u => Math.log(Math.cosh(u))
  for (const [ear, x] of wave.entries()) {
    const outer = m.halfBand(m.baseHalfBand), inner = m.halfBand(m.upperHalfBand)
    const twice = new Float64Array(2 * n), fast = new Float64Array(over * n)
    outer.up(x, 0, n, twice)
    inner.up(twice, 0, 2 * n, fast)
    const g = Math.tan(Math.PI * 9000 / (rate * over))
    let last = 0, band = 0, low = 0
    for (let i = 0; i < fast.length; i++) {
      // How much of the 24 dB curve is heard: up from sample 640, back from 896 on.
      const up = Math.max(0, (i - 640 * over) / fade), turn = 256 * over / fade
      const share = i < 896 * over ? up : Math.max(0, turn - (i - 896 * over) / fade)
      const bent = gains.map(by => {
        const a = last * by, b = fast[i] * by
        return (Math.abs(b - a) < 1e-4 ? Math.tanh((a + b) / 2) : (logCosh(b) - logCosh(a)) / (b - a)) / Math.sqrt(by)
      })
      const y = bent[0] + (bent[1] - bent[0]) * share
      const v = (band + g * (y - low)) / (1 + g * (g + 1.42)), pass = low + g * v
      band = 2 * v - band
      low = 2 * pass - low
      last = fast[i]
      fast[i] += .7 * (pass - fast[i])
    }
    const want = new Float64Array(n)
    inner.down(fast, 2 * n, twice, 0)
    outer.down(twice, n, want, 0)
    let most = 0
    for (let i = 0; i < n; i++) most = Math.max(most, Math.abs(out[ear][i] - want[i]))
    assert.ok(most < 2e-3, `ear ${ear} is off by ${most}`)
  }
})

test('Drive at a higher rate forgets a broken sample and is silent after the sound', () => {
  const dsp = m.makeDrive(48000, { extraOversampling: true, audioTempo: 120, audioBurnDrive: 30, audioBurnCutoff: 8200, audioBurnMix: 60 })
  const x = new Float32Array(128).fill(.3), quiet = new Float32Array(128), l = quiet.slice(), r = quiet.slice()
  x[5] = NaN
  x[9] = Infinity
  dsp.process(0, x, undefined, l, r)
  assert.ok(l.every(Number.isFinite))
  assert.deepEqual(l, r)
  for (let block = 0; block < 400; block++) dsp.process(0, block < 200 ? quiet : undefined, undefined, l, r)
  assert.ok(l.every(v => Math.abs(v) < 1e-12))
})

test('Wavefolder folds back, balances odd and even harmonics and leaves a silent ear silent', () => {
  const n = 8192
  const tone = Float32Array.from({ length: n }, (_, i) => .36 * Math.sin(2 * Math.PI * i / 64))
  const zero = new Float32Array(n)
  const patch = { audioFoldOvertone: 0, audioFoldContour: 0, audioFoldMultiply: 42, audioFoldTrim: -6, audioFoldMix: 100 }
  const folded = render('Wavefolder', patch, tone)[0]
  assert.ok(folded[16] < folded[8], 'a peak turns back instead of clipping')
  function harmonic(x, k) {
    let real = 0, imag = 0
    for (let i = n / 2; i < n; i++) {
      real += x[i] * Math.cos(2 * Math.PI * k * i / 64)
      imag += x[i] * Math.sin(2 * Math.PI * k * i / 64)
    }
    return 4 * Math.hypot(real, imag) / n
  }
  assert.ok(harmonic(folded, 3) > .02 && harmonic(folded, 2) < .0001)
  assert.ok(harmonic(render('Wavefolder', { ...patch, audioFoldOvertone: 65 }, tone)[0], 2) > .02)
  assert.deepEqual(render('Wavefolder', { ...patch, audioFoldMix: 0 }, tone)[0], tone)
  const factory = Function('return (' + m.wavefolderSource() + ')')()
  for (const rate of [32000, 44100, 48000, 96000]) {
    const dsp = factory(rate, patch)
    const l = new Float32Array(n), r = new Float32Array(n)
    dsp.update({ ...patch, audioFoldContour: -100, audioFoldMultiply: 100, audioFoldOvertone: 100 })
    dsp.process(0, tone, zero, l, r)
    assert.deepEqual(r, zero)
    assert.ok(l.every(Number.isFinite))
  }
})

test('TURBULENCE switches from dotted echo to staggered trails and only spreads the echoes', () => {
  const impulse = new Float32Array(24000)
  impulse[0] = .4
  const settings = { audioFlightMix: 100, audioFlightEcho: 100, audioFlightFeedback: 0,
    audioFlightDepth: 0, audioFlightTrailWidth: 100, audioFlightTrailTime: 100 }
  const first = channel => channel.findIndex((v, i) => i > 100 && Math.abs(v) > .0001)
  assert.deepEqual(render('TURBULENCE', settings, impulse).map(first), [18000, 18000])
  const trails = { ...settings, audioFlightTrails: 1 }
  const [l, r] = render('TURBULENCE', trails, impulse)
  assert.deepEqual([first(l), first(r)], [4800, 6576])
  const [mid, other] = render('TURBULENCE', { ...trails, audioFlightTrailWidth: 0 }, impulse)
  assert.ok(mid.every((x, i) => Math.abs(x - other[i]) < 1e-7))
  assert.ok(mid.slice(0, 4800).every((x, i) => x === l[i]))
  assert.ok(Math.abs(mid[4801] - l[4801] / 2) < 1e-6)
})

test('an edited Wavefolder and both kinds of trails round-trip independently through a link', async () => {
  const changes = {
    audioFxFallsFoldMultiply: 86, audioFxFallsFoldContour: -42, audioFxFallsFoldTrim: -4.5,
    audioFxFallsFlightTrails: 1, audioFxFallsFlightTrailTime: 185, audioFxFallsFlightTrailWidth: 67,
    audioFxFallsTrailTime: 501, audioFxMasterFoldBypass: 1, audioFxTapeBFoldMix: 13,
  }
  const rig = new m.CameraRig(), simulation = new m.Simulation()
  const effectChains = { Falls: ['Wavefolder', 'TURBULENCE', 'Trails'], Master: ['Wavefolder'], TapeB: ['Wavefolder'] }
  const json = m.sceneJSON({ ...m.preset(0), ...changes, effectChains }, rig, simulation, 0)
  const hash = new URL(await m.shareURL(json, 'https://example.org')).hash
  const { settings } = m.restoreScene(await m.readShare(hash), rig, simulation)
  assert.deepEqual(settings.effectChains, effectChains)
  for (const [key, value] of Object.entries(changes)) assert.equal(settings[key], value, key)
})

test('Unbroken taps preserves a pure side signal at the first repeat', () => {
  const s = m.spectrumPresets['Unbroken taps']
  for (const rate of [44100, 48000, 96000]) {
    const first = rate * .183, n = Math.floor(first)
    const x = new Float32Array(n + 3), y = new Float32Array(x.length)
    x[0] = .25
    y[0] = -.25
    const l = new Float32Array(x.length), r = new Float32Array(x.length)
    m.colorKernel(rate, s, 'Spectrum').process(0, x, y, l, r)
    assert.ok(l.subarray(1, n).every(v => !v))
    assert.ok(Math.abs(l[n] + l[n + 1] - .06) < 1e-6)
    assert.ok(Math.abs(r[n] + r[n + 1] + .06) < 1e-6)
  }
})

test('Close fence links both ears at the sample ceiling and recovers in real time', () => {
  for (const rate of [44100, 48000, 96000]) {
    const s = m.peakPresets['Close fence']
    const l = new Float32Array(1 + Math.round(rate * .147)), r = new Float32Array(l.length)
    const x = new Float32Array(l.length).fill(.25)
    x[0] = 2
    m.colorKernel(rate, s, 'Peak').process(0, x, new Float32Array(l.length).fill(.5), l, r)
    const ceiling = 10 ** (-3 / 20)
    assert.ok(Math.abs(l[0] - ceiling) < 1e-6)
    assert.ok(Math.abs(r[0] - ceiling / 4) < 1e-6)
    assert.ok(Math.abs(r.at(-1) - .5 * (1 - (1 - ceiling / 2) / Math.E)) < 1e-4)
  }
})
