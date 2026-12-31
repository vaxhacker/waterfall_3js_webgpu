import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { db, defaults, modules, peakHz, rate, rms, tone } from './music-dsp.mjs'

const { fft, ice, prism, trail, opal, mist } = await modules({
  fft: '@waterfallsim/sdk/audio/fourier', ice: 'constellation/icesieve', prism: 'constellation/prismist',
  trail: 'constellation/trailglass', opal: 'constellation/opalfall', mist: 'constellation/highmist',
})

test('Prismist contains invalid input before it reaches the FFT or delay history', t => {
  const play = x => {
    const kernel = prism.prismKernel(rate, fft.fourier, prism.delaySteps)
    kernel.configure({ ...defaults(prism.device), pre: 0, depth: 0, feedback: 0 }, 120)
    const l = tone(220, 8192), r = tone(500, 8192)
    l[2000] = x
    const a = l.slice(), b = r.slice()
    kernel.process(l, r, a, b, 0)
    return [a, b]
  }
  const bad = play(NaN)
  t.diagnostic('Prismist invalid samples ' + bad.map(x => x.filter(v => !Number.isFinite(v)).length))
  const expected = play(0)
  for (const actual of [bad, play(Infinity)]) assert.deepEqual(actual, expected)
})

test('Ice Sieve neutral reconstructs bass, DC and Nyquist in both ears', t => {
  const l = tone(30), r = l.map((_, i) => 0.25 + 0.1 * (-1) ** i)
  function play(values) {
    const p = ice.icePlan({ ...defaults(ice.device), ...values, trim: 0, drive: 0, amount: 0 })
    const engine = ice.iceKernel(rate, p, fft.fourier, fft.separate, ice.opening)
    const a = l.slice(), b = r.slice()
    engine.process(l, r, a, b)
    return [a, b].map(x => x.subarray(p.size))
  }
  const gain = a => db(rms(a, 1600, 41600) / rms(l, 1600, 41600))
  const [before] = play({ soundVersion: 0 })
  const [a, b] = play({})
  t.diagnostic(`Ice Sieve 30 Hz dB ${gain(before)} ${gain(a)}`)
  assert.ok(gain(before) < -4)
  for (const [y, x] of [[a, l], [b, r]]) assert.ok(rms(y.map((v, i) => v - x[i])) < 1e-7)
})

test('Trailglass keeps neighbouring bins together through a twofold stretched sweep', t => {
  const n = 10240
  const input = Float32Array.from({ length: n }, (_, i) =>
    Math.sin(2 * Math.PI * (30 + 5 * i / n) * i / 512))
  function floor(version) {
    const out = new Float32Array(n * 2)
    trail.vocode(input, out, x => x, 1, version)
    let low = 1
    for (let i = 2048; i < out.length - 2048; i += 64) low = Math.min(low, Math.SQRT2 * rms(out, i, i + 128))
    return low
  }
  const before = floor(false)
  const after = floor(!!defaults(trail.device).soundVersion)
  t.diagnostic(`Trailglass minimum level ${before} ${after}`)
  assert.ok(after > 0.9 && before < 0.8)
})

test('Trailglass answers every key, and the songs of 1.28 stay as silent as they were', () => {
  // The passes that it starts, and nothing of the sound after them.
  function strike(key, patch = {}) {
    const passes = []
    const param = { setValueAtTime() {}, setValueCurveAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} }
    const node = extra => ({ connect: next => next, disconnect() {}, ...extra })
    const ctx = {
      sampleRate: 48000, currentTime: 0,
      createBuffer: (_, length) => { const data = new Float32Array(length); return { getChannelData: () => data } },
      createBufferSource: () => node({ start() { passes.push(this.buffer.getChannelData(0)) }, stop() {} }),
      createBiquadFilter: () => node({ frequency: param, Q: {} }),
      createStereoPanner: () => node({ pan: param }),
      createGain: () => node({ gain: param }),
    }
    const p = { ...defaults(trail.device), ...patch }
    trail.createTrailGlass(ctx, node()).noteOn(p, key, 100, { step: 0, time: 0, seconds: 0.125, root: 165 })
    return passes
  }
  const [first] = strike(60), [second] = strike(61)
  assert.ok(rms(first) > 0.001 && rms(second) > 0.001)
  assert.notDeepEqual(second, first, 'Its own key plays the second path')
  // C5 is the first path an octave up, as its Transpose would make it.
  const [octave] = strike(72)
  assert.deepEqual(octave, strike(60, { pitch1: 12 })[0])
  assert.notDeepEqual(octave, first)
  // With the first path muted, the next one that sounds takes over.
  assert.deepEqual(strike(73, { mute1: 1 })[0], strike(61, { mute1: 1, pitch2: 19 })[0])
  for (const key of [0, 36, 127]) assert.equal(strike(key).length, 1, 'Key ' + key)
  assert.equal(strike(72, { mute1: 1, mute2: 1 }).length, 0)
  assert.equal(strike(72, { soundVersion: 0 }).length, 0)
  assert.deepEqual(strike(60, { soundVersion: 0 })[0], first)
})

test('Opal Falls Doppler tracks the requested octave', t => {
  function shifted(patch) {
    const engine = opal.opalKernel(rate, fft.fourier, opal.opalBoard())
    engine.configure({ ...defaults(opal.device), ...patch, notes: 1, walk: 0, feedback: 0,
      pitch0_0: 12, algorithm: 0 }, 440, 120)
    const x = tone(220)
    const l = x.slice()
    engine.process(x, x, l, new Float32Array(rate), 0)
    return peakHz(l, 395, 475, 14000)
  }
  const before = shifted({ soundVersion: 0 })
  const after = shifted({})
  t.diagnostic(`Opal Falls Hz ${before} ${after}`)
  assert.equal(before, 455)
  assert.equal(after, 440)
})

test('Highmist shifts a 440 Hz input to an octave in the room feedback', t => {
  function shifted(patch) {
    const engine = mist.mistKernel(rate)
    engine.update(mist.roomPlan({ ...defaults(mist.device), ...patch,
      mod: 0, pre: 0, diffuse: 0, shimmer: 100, pitch: 12, limit: 0 }, rate))
    const x = tone(440, 2 * rate, 0.1)
    const l = x.slice()
    engine.process(x, x, l, new Float32Array(x.length))
    return peakHz(l, 840, 910, rate)
  }
  const before = shifted({ soundVersion: 0 })
  const after = shifted({})
  t.diagnostic(`Highmist Hz ${before} ${after}`)
  assert.ok(Math.abs(before - 880) > 5)
  assert.ok(Math.abs(after - 880) <= 1)
})

test('both pitch shifters run as isolated serialized audio processors', () => {
  for (const [source, data] of [
    [opal.opalSource(), { patch: { ...defaults(opal.device), notes: 1, algorithm: 0,
      pitch0_0: 12 }, root: 440, tempo: 120 }],
    [mist.mistSource(), mist.roomPlan({ ...defaults(mist.device), pitch: 12, shimmer: 100 }, rate)],
  ]) {
    let Processor
    runInNewContext(source, {
      sampleRate: rate, currentTime: 0, AudioWorkletProcessor: class { port = { postMessage() {} } },
      registerProcessor(_, ctor) { Processor = ctor },
    })
    const node = new Processor()
    node.port.onmessage({ data })
    const input = tone(220, 128)
    const output = [input.slice(), input.slice()]
    for (let i = 0; i < 90; i++) assert.ok(node.process([[input, input]], [output]))
    for (const x of output) assert.ok(x.every(Number.isFinite) && rms(x) > 1e-6)
  }
})
