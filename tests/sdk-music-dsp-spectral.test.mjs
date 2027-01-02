import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { db, defaults, modules, peakHz, rate, rms, tone } from './music-dsp.mjs'

const { fft, ice, prism, trail, opal, mist } = await modules({
  fft: '@waterfallsim/sdk/audio/fourier', ice: 'constellation/icesieve', prism: 'constellation/prismist',
  trail: 'constellation/trailglass', opal: 'constellation/opalfall', mist: 'constellation/highmist',
})
const fourierModule = await fft.prepareFourier()

test('Prismist maps each changed curve once, even across live feedback edits', () => {
  let bins = 0
  const kernel = prism.prismKernel(rate, fft.fourier, (...args) => {
    bins++
    return prism.delaySteps(...args)
  })
  const patch = { ...defaults(prism.device), size: 3, travel: 0 }
  let time = 0
  const frame = expected => {
    bins = 0
    const a = new Float32Array(1024)
    kernel.process(a, a, a.slice(), a.slice(), time)
    time += 1024 / rate
    assert.equal(bins, expected)
  }
  kernel.configure(patch, 120)
  frame(1025)
  patch.feedback = 37
  kernel.configure(patch, 120)
  frame(0)
  patch.depth += 1
  kernel.configure(patch, 120)
  patch.feedback = 39
  kernel.configure(patch, 120)
  frame(1025)
  for (const key of ['pre', 'sections', 'phase', 'pivot', 'tilt', 'snap', 'travel']) {
    patch[key] = patch[key] === 1 ? 2 : 1
    kernel.configure(patch, 120)
    frame(1025)
  }
  kernel.configure(patch, 100)
  frame(1025)
  kernel.configure(patch, 100, true)
  frame(1025)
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

test('Ice Sieve finishes each long window on the next block before its first output', () => {
  const fast = fft.workletFourier(() => assert.fail('expected Wasm'))(fourierModule)
  for (const size of [2, 3, 4]) {
    const plan = ice.icePlan({ ...defaults(ice.device), size })
    let calls = 0
    const engine = ice.iceKernel(rate, plan, n => {
      const transform = fast(n)
      return (re, im) => { calls++; transform(re, im) }
    }, fft.separate, ice.opening)
    const input = new Float32Array(128).fill(.125)
    const hop = plan.size / 512
    for (let block = 1; block <= 3 * hop + 1; block++) {
      calls = 0
      engine.process(input, input, input.slice(), input.slice())
      const expected = Number(block >= hop && block % hop <= 1)
      assert.equal(calls, expected, 'size ' + plan.size + ', block ' + block)
    }
  }
})

test('Ice Sieve contains nonfinite input before it reaches either bank', () => {
  const fast = fft.workletFourier(() => assert.fail('expected Wasm'))(fourierModule)
  for (const pitch of [0, -7]) {
    const play = replace => {
      const patch = { ...defaults(ice.device), size: 2, post: Number(pitch === 0), pitch }
      const engine = ice.iceKernel(rate, ice.icePlan(patch), fast, fft.separate, ice.opening)
      const left = tone(330, 12288), right = tone(504, 12288)
      left[53] = replace ? 0 : NaN
      right[2059] = replace ? 0 : Infinity
      left[2505] = replace ? 0 : -Infinity
      const out = [left.slice(), right.slice()]
      for (let i = 0; i < left.length; i += 128) {
        if (i === 2048) engine.update(ice.icePlan({ ...patch, size: 3 }))
        const part = samples => samples.subarray(i, i + 128)
        engine.process(part(left), part(right), ...out.map(part))
      }
      return out
    }
    const actual = play(false)
    for (const side of actual) {
      assert.ok(side.every(Number.isFinite))
      assert.ok(side.subarray(-1000).some(v => Math.abs(v) > .001))
    }
    assert.deepEqual(actual, play(true))
  }
})

test('Ice Sieve neutral reconstructs bass, DC and Nyquist in both ears', t => {
  const l = tone(30), r = l.map((_, i) => 0.25 + 0.1 * (-1) ** i)
  const p = ice.icePlan({ ...defaults(ice.device), trim: 0, drive: 0, amount: 0 })
  const engine = ice.iceKernel(rate, p, fft.fourier, fft.separate, ice.opening)
  const sides = [l.slice(), r.slice()]
  engine.process(l, r, ...sides)
  const [a, b] = sides.map(x => x.subarray(p.size))
  t.diagnostic(`Ice Sieve 30 Hz dB ${db(rms(a, 1600, 41600) / rms(l, 1600, 41600))}`)
  for (const [y, x] of [[a, l], [b, r]]) assert.ok(rms(y.map((v, i) => v - x[i])) < 1e-7)
})

test('Ice Sieve transforms only windows containing input while the overlap drains', () => {
  const fast = fft.workletFourier(() => assert.fail('expected Wasm'))(fourierModule)
  for (const hz of [48000, 96000]) {
    let calls = 0
    const plan = ice.icePlan(defaults(ice.device))
    const engine = ice.iceKernel(hz, plan, n => {
      const transform = fast(n)
      return (re, im) => { calls++; transform(re, im) }
    }, fft.separate, ice.opening)
    const zero = new Float32Array(128), left = zero.slice(), right = zero.slice()
    for (let i = 0; i < 2 * hz / 128; i++) engine.process(i % 2 ? zero : undefined, undefined, left, right)
    assert.equal(calls, 0)
    const click = zero.slice()
    click[17] = .5
    engine.process(zero, click, left, right)
    for (let i = 0; i < plan.size / 128; i++) engine.process(undefined, undefined, left, right)
    assert.ok(Math.abs(right[17]) > .01, 'right-only attack at the declared latency')
    for (let i = 0; i < 24; i++) engine.process(zero, zero, left, right)
    assert.equal(calls, 8, 'four overlapping windows, each with a forward and inverse FFT')
    assert.deepEqual(left, zero)
    assert.deepEqual(right, zero)
  }
})

for (const floor of [0, .25]) test(`Ice Sieve preserves phase and release across silent hops and a resize, floor ${floor}`, () => {
  // Keep a reference bank running on every hop. Remove its right-channel
  // pilot before the forward FFT so both banks analyse the same samples.
  const reference = n => {
    const transform = fft.fourier(n)
    let forward = true
    return (re, im) => {
      if (forward) im.fill(0)
      forward = !forward
      transform(re, im)
    }
  }
  const patch = { ...defaults(ice.device), pitch: -7, shift: 2, release0: 350 }
  const engines = [fft.fourier, reference].map(make =>
    ice.iceKernel(rate, ice.icePlan(patch), make, fft.separate, x => floor + (1 - floor) * ice.opening(x)))
  const left = tone(440, 193), zero = new Float32Array(left.length), pilot = zero.map(() => 1)
  let heard = false
  for (let i = 0; i < 128; i++) {
    if (i === 29 || i === 35 || i === 71) {
      const changes = i === 29 ? { pitch: 0, shift: 0 } : i === 35 ? { pitch: 5 } : { size: 1 }
      for (const engine of engines) engine.update(ice.icePlan({ ...patch, ...changes }))
    }
    const input = i === 11 || i === 50 || i === 90 ? left : zero
    const [actual, expected] = engines.map((engine, index) => {
      const out = [zero.slice(), zero.slice()]
      engine.process(input, index ? pilot : zero, ...out)
      return out
    })
    assert.deepEqual(actual, expected, 'block ' + i)
    if (i > 90 && rms(actual[0]) > .001) heard = true
  }
  assert.ok(heard)
})

test('Trailglass keeps neighbouring bins together through a twofold stretched sweep', t => {
  const n = 10240
  const input = Float32Array.from({ length: n }, (_, i) =>
    Math.sin(2 * Math.PI * (30 + 5 * i / n) * i / 512))
  const out = new Float32Array(n * 2)
  trail.vocode(input, out, x => x, 1)
  let low = 1
  for (let i = 2048; i < out.length - 2048; i += 64) low = Math.min(low, Math.SQRT2 * rms(out, i, i + 128))
  t.diagnostic(`Trailglass minimum level ${low}`)
  assert.ok(low > 0.9)
})

test('Trailglass answers every key', () => {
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
})

test('Opal Falls Doppler tracks the requested octave', t => {
  const engine = opal.opalKernel(rate, fft.fourier, opal.opalBoard())
  engine.configure({ ...defaults(opal.device), notes: 1, walk: 0, feedback: 0,
    pitch0_0: 12, algorithm: 0 }, 440, 120)
  const x = tone(220)
  const l = x.slice()
  engine.process(x, x, l, new Float32Array(rate), 0)
  const hz = peakHz(l, 395, 475, 14000)
  t.diagnostic(`Opal Falls Hz ${hz}`)
  assert.equal(hz, 440)
})

test('Highmist shifts a 440 Hz input to an octave in the room feedback', t => {
  function shifted() {
    const engine = mist.mistKernel(rate)
    engine.update(mist.roomPlan({ ...defaults(mist.device),
      mod: 0, pre: 0, diffuse: 0, shimmer: 100, pitch: 12, limit: 0 }, rate))
    const x = tone(440, 2 * rate, 0.1)
    const l = x.slice()
    engine.process(x, x, l, new Float32Array(x.length))
    return peakHz(l, 840, 910, rate)
  }
  const hz = shifted({})
  t.diagnostic(`Highmist Hz ${hz}`)
  assert.ok(Math.abs(hz - 880) <= 1)
})

test('both pitch shifters run as isolated serialized audio processors', () => {
  for (const [source, data, options] of [
    [opal.opalSource(), { patch: { ...defaults(opal.device), notes: 1, algorithm: 0,
      pitch0_0: 12 }, root: 440, tempo: 120 }, { processorOptions: { fourierModule } }],
    [mist.mistSource(), { room: mist.roomPlan({ ...defaults(mist.device), pitch: 12, shimmer: 100 }, rate) }],
  ]) {
    let Processor
    runInNewContext(source, {
      sampleRate: rate, currentTime: 0, AudioWorkletProcessor: class { port = { postMessage() {} } },
      registerProcessor(_, ctor) { Processor = ctor },
    })
    const node = new Processor(options)
    node.port.onmessage({ data })
    const input = tone(220, 128)
    const output = [input.slice(), input.slice()]
    for (let i = 0; i < 90; i++) assert.ok(node.process([[input, input]], [output]))
    for (const x of output) assert.ok(x.every(Number.isFinite) && rms(x) > 1e-6)
  }
})

// An asymmetric stereo impulse train also exposes swapped channels and
// off-by-one overlap/add errors at a worklet boundary.
test('the neutral spectral inserts null at their declared delay for every window', t => {
  const left = new Float32Array(12288)
  left[80] = .25
  left[2047] = -.125
  const right = left.map((_, i) => i === 128 ? .375 : 0)
  for (const { device } of [ice, prism]) {
    for (let size = 0; size <= device.dials.find(d => d.key === 'size').max; size++) {
      const patch = { ...defaults(device), size, pre: 0, depth: 0, feedback: 0, trim: 0, drive: 0, amount: 0 }
      const kernel = device === ice.device
        ? ice.iceKernel(rate, ice.icePlan(patch), fft.fourier, fft.separate, ice.opening)
        : prism.prismKernel(rate, fft.fourier, prism.delaySteps)
      kernel.configure?.(patch, 120)
      const a = new Float32Array(left.length), b = new Float32Array(left.length)
      for (let i = 0; i < left.length; i += 128)
        kernel.process(...[left, right, a, b].map(x => x.subarray(i, i + 128)), i / rate)
      const delay = a.findIndex(v => Math.abs(v) > .1) - 80
      const residual = Math.max(...[a, b].map((x, ch) => rms(x.map((v, i) => v - ([left, right][ch][i - delay] ?? 0)))))
      t.diagnostic(device.id + ' ' + delay + ' frames, residual RMS ' + residual)
      assert.ok(residual < 1e-8)
      assert.equal(delay, device.latency(patch))
    }
  }
})

test('Opal Falls cannot replay a stale spectral overlap after plain delay', () => {
  const engine = opal.opalKernel(rate, fft.fourier, opal.opalBoard())
  const patch = { ...defaults(opal.device), notes: 1, algorithm: 1, pitch0_0: 0,
    chance0: 100, division: 0, millis: 40, walk: 0, glide: 0, feedback: 0, trigger: 0, latch: 0 }
  function play(notes, input) {
    engine.configure({ ...patch, notes }, 440, 120)
    const l = new Float32Array(input.length), r = l.slice()
    engine.process(input, input, l, r, 0)
    return Math.max(...l.map(Math.abs), ...r.map(Math.abs))
  }
  assert.ok(play(1, tone(440).slice(0, 4096)) > .01)
  play(0, new Float32Array(8192))
  assert.equal(play(1, new Float32Array(8192)), 0)
})

test('Opal Panic fades the output without sending the last sample back to the taps', () => {
  const patch = { ...defaults(opal.device), notes: 2, algorithm: 0, division: 0, millis: 40,
    chance0: 100, chance1: 100, pitch0_0: 0, pitch0_1: 0, walk: 0, glide: 0, feedback: 0,
    width: 0, latch: 0, trigger: 0, panic: 0 }
  for (const changes of [[{ panic: 1 }], [{ notes: 1, panic: 1 }],
    [{ notes: 1 }, { panic: 1 }], [{ panic: 1 }, { notes: 1 }]]) {
    const k = opal.opalKernel(rate, fft.fourier, opal.opalBoard())
    let p = patch
    k.configure(p, 440, 120)
    const input = new Float32Array(8192).fill(.5)
    const a = input.slice(), b = input.slice()
    k.process(input, input, a, b, 0)
    const last = [a.at(-1), b.at(-1)]
    for (const edit of changes) {
      p = { ...p, ...edit }
      k.configure(p, 440, 120)
    }
    k.process(undefined, undefined, a, b, input.length / rate)
    const fade = Math.round(.004 * rate)
    for (const [ch, out] of [a, b].entries()) {
      assert.ok(last[ch] > .4)
      assert.equal(out[0], last[ch])
      for (let i = 1; i <= fade; i++) assert.ok(Math.abs(out[i] - out[i - 1]) <= 1 / fade)
      assert.equal(out.findIndex((v, i) => i >= fade && v !== 0), -1)
    }
  }
})

test('Opal smooths the switch into a spectral tap between analysis windows', () => {
  const k = opal.opalKernel(rate, fft.fourier, opal.opalBoard())
  const p = { ...defaults(opal.device), notes: 1, algorithm: 0, division: 0, millis: 40,
    chance0: 100, pitch0_0: 0, walk: 0, glide: 0, feedback: 0, latch: 0, trigger: 0 }
  k.configure(p, 440, 120)
  const x = new Float32Array(8320).fill(.5)
  const a = x.slice(), b = x.slice()
  k.process(x, x, a, b, 0)
  assert.ok(a.at(-1) > .4)
  k.configure({ ...p, algorithm: 1 }, 440, 120)
  k.process(x, x, a, b, x.length / rate)
  for (const out of [a, b]) {
    assert.ok(out[0] > .4)
    for (let i = 1; i < out.length; i++) assert.ok(Math.abs(out[i] - out[i - 1]) < .01)
  }
})

test('high-rate Opal finishes deferred transforms only for surviving taps', () => {
  for (const hz of [88200, 96000]) {
    let calls = 0
    const counted = size => {
      const plan = fft.fourier(size)
      return (a, b) => { calls++; plan(a, b) }
    }
    const k = opal.opalKernel(hz, counted, opal.opalBoard())
    const input = Float32Array.from({ length: 8320 }, (_, i) => .5 * Math.sin(i * .064))
    const p = { ...defaults(opal.device), notes: 8, algorithm: 1, feedback: 0, walk: 0, glide: 0 }
    let panic = 0
    for (const [edit, expected] of [[{ notes: 1 }, 0], [{ notes: 5 }, 3], [{ panic: 20 }, 0]]) {
      k.configure({ ...p, panic: ++panic }, 440, 120)
      k.process(input, input, input.slice(), input.slice(), 0)
      // 128 frames into the hop, the last six taps are waiting.
      calls = 0
      k.configure({ ...p, panic, ...edit }, 440, 120)
      assert.equal(calls, expected)
    }
  }
})

test('Opal spreads transforms even while the controls move every block', () => {
  for (const hz of [44100, 48000, 88200, 96000]) {
    let transforms = 0
    const counted = size => {
      const fftPlan = fft.fourier(size)
      return (a, b) => { transforms++; fftPlan(a, b) }
    }
    const timed = opal.opalKernel(hz, counted, opal.opalBoard())
    const split = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
    const patch = { ...defaults(opal.device), algorithm: 1, notes: 8, division: 0, millis: 40,
      feedback: 85, shift: 2, glide: 0, walk: 0, correct: 0 }
    let frame = 0, peak = 0
    for (let block = 0; block < 880; block++) {
      const settings = { ...patch, width: 65 + block % 31, pitch0_2: block % 17 - 8, feedback: block % 93 }
      // Toggle the tap count partway through a hop, after the steady section.
      if (block >= 401 && block < 479) settings.notes = 5
      for (const engine of [timed, split]) engine.configure({ ...settings }, 440, 120)
      const play = (engine, frames) => {
        const left = [], right = []
        for (const length of frames) {
          const start = frame + left.length
          const x = Float32Array.from({ length }, (_, i) => .75 * Math.sin((start + i) * .057))
          const a = new Float32Array(length), b = a.slice()
          engine.process(x, x, a, b, start / hz)
          left.push(...a)
          right.push(...b)
        }
        return [left, right]
      }
      const actual = play(timed, [128])
      assert.deepEqual(actual, play(split, [1, 126, 1]), 'split block ' + block)
      if (block >= 4 && block < 400) {
        const distribution = hz < 80000 ? [5, 4] : [3, 2, 2, 2]
        assert.equal(transforms, distribution[block % distribution.length], hz + ' Hz block ' + block)
      }
      transforms = 0
      peak = Math.max(peak, ...actual[0].map(Math.abs))
      frame += 128
    }
    assert.ok(peak > .01)
  }
})

test('Opal allocates only new delay lines together and keeps earlier echoes in place', () => {
  const lines = [], hz = 96000
  let Processor
  runInNewContext(opal.opalSource(), {
    sampleRate: hz, currentTime: 0, AudioWorkletProcessor: class { port = { postMessage() {} } },
    registerProcessor(_, ctor) { Processor = ctor },
    Float32Array: class extends Float32Array {
      constructor(...args) {
        super(...args)
        if (this.length > hz * 2) lines.push(this)
      }
    },
  })
  const msg = notes => ({ patch: { ...defaults(opal.device), notes }, root: 440, tempo: 120 })
  const node = new Processor({ processorOptions: { initial: [msg(2)], fourierModule } })
  assert.equal(lines.length, 2)
  assert.equal(lines[0].buffer, lines[1].buffer)
  lines[0][11] = .25
  for (const n of [5, 1, 5, 8, 4, 8]) node.port.onmessage({ data: msg(n) })
  assert.equal(lines.length, 8)
  assert.equal(lines[0][11], .25)
  assert.equal(new Set(lines.map(x => x.buffer)).size, 3)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    assert.equal(line[0], 0)
    line[0] = i + 1
    assert.equal(line.byteLength, lines[0].byteLength)
    assert.equal(line.length, 16 * hz + 1)
  }
  assert.deepEqual(lines.map(x => x[0]), [1, 2, 3, 4, 5, 6, 7, 8])
})

test('Opal keeps the last swung tap and full-length feedback across two wheel wraps', () => {
  const hz = 32000, attack = 512
  const p = { ...defaults(opal.device), notes: 8, algorithm: 0, division: 6, width: 0,
    feedback: 50, shift: 0, walk: 0, glide: 0, trigger: 0, latch: 0 }
  for (let i = 0; i < 8; i++) {
    p['chance' + i] = i >= 6 ? 100 : 0
    p['pitch0_' + i] = 0
  }
  const k = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
  k.configure(p, 440, 30)
  k.pulse(0, 0, .5, 0, .5)
  const x = new Float32Array(128), a = x.slice(), b = x.slice(), hits = []
  for (let frame = 0; frame <= attack + 32 * hz; frame += 128) {
    x[0] = frame === attack ? .8 : 0
    k.process(x, x, a, b, frame / hz)
    for (let i = 0; i < a.length; i++) if (a[i] || b[i]) hits.push([frame + i, a[i], b[i]])
  }
  assert.deepEqual(hits.map(([t]) => (t - attack) / hz), [15, 16, 31, 32])
  const first = hits[0][1]
  assert.ok(first > .1)
  for (const [i, [, left, right]] of hits.entries()) {
    assert.equal(left, right)
    assert.equal(left, i < 2 ? first : first / 2)
  }
})

test('Opal keeps the selected free time with each strike across edits inside a shifter window', () => {
  for (const hz of [32000, 44100, 48000, 88200, 96000]) for (const notes of [0, 1]) {
    const p = { ...defaults(opal.device), notes, algorithm: 0, division: 0, feedback: 0,
      chance0: 100, pitch0_0: 0, walk: 0, glide: 0, correct: 0, width: 0, latch: 0, trigger: 0 }
    const frames = ms => Math.round(hz * ms / 1000)
    const edit = frames(120) + 17
    const hits = [[edit - 1, 40, .6], [edit, 80, -.5], [edit + 127, 80, .4], [edit + 128, 40, -.3]]
    function play(strikes, block) {
      const k = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
      const x = new Float32Array(frames(240)).fill(.05)
      const out = new Float32Array(x.length), other = out.slice()
      for (const [i, , value] of strikes) x[i] += value
      let at = 0
      for (const [end, millis] of [[edit, 40], [edit + 128, 80], [x.length, 40]]) {
        k.configure({ ...p, millis }, 440, 120)
        while (at < end) {
          const next = Math.min(at + block, end), input = x.subarray(at, next)
          k.process(input, input, out.subarray(at, next), other.subarray(at, next), at / hz)
          at = next
        }
      }
      assert.deepEqual(out, other)
      return out
    }
    const bed = play([], 128)
    const burst = [[edit - 1, 40, .6], [edit, 80, .6], [edit + 1, 80, .6]]
    for (const attacks of [hits, burst]) {
      const struck = play(attacks, 128)
      assert.deepEqual(struck, play(attacks, 37))
      const expected = new Map(attacks.map(([i, millis, value]) => [i + frames(millis), .83 * value]))
      for (let i = 0; i < bed.length; i++) {
        const error = struck[i] - bed[i] - (expected.get(i) ?? 0)
        if (Math.abs(error) > 1e-6) assert.fail([hz, notes, i, error].join(' '))
      }
    }
  }
})

test('Opal rounds both edges of a free-time edit, including a one millisecond drag', () => {
  for (const hz of [32000, 44100, 48000, 88200, 96000]) {
    for (const [before, after] of [[40, 80], [80, 40], [80, 81], [81, 80]]) {
      const k = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
      const p = { ...defaults(opal.device), notes: 0, division: 0, feedback: 0, latch: 0, trigger: 0 }
      const x = new Float32Array(Math.ceil(.12 * hz)).fill(.2), a = x.slice(), b = x.slice()
      k.configure({ ...p, millis: before }, 440, 120)
      k.process(x, x, a, b, 0)
      k.configure({ ...p, millis: after }, 440, 120)
      k.process(x, x, a, b, x.length / hz)
      assert.ok(Math.abs(a.at(-1) - .166) < 1e-6)
      let jump = 0
      for (let i = 1; i < a.length; i++) jump = Math.max(jump, Math.abs(a[i] - a[i-1]))
      assert.ok(jump < .003, [hz, before, after, jump].join(' '))
      if (Math.abs(after - before) === 1) assert.ok(a.every(y => y > .07 && y < .26))
    }
  }
})

test('Opal does not amplify a six-sample wave when changing delay', () => {
  for (const hz of [32000, 44100, 48000, 88200, 96000]) {
    const k = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
    const p = { ...defaults(opal.device), notes: 0, division: 0, feedback: 0, latch: 0, trigger: 0 }
    const x = new Float32Array(6 * Math.ceil(.02 * hz)), a = x.slice(), b = x.slice()
    for (let i = 0; i < x.length; i++) x[i] = .2 * Math.cos((i + 1) * Math.PI / 3)
    k.configure({ ...p, millis: 80 }, 440, 120)
    k.process(x, x, a, b, 0)
    k.configure({ ...p, millis: 81 }, 440, 120)
    k.process(x, x, a, b, x.length / hz)
    assert.ok(a.every(y => Math.abs(y) < .16601), String(hz))
  }
})

test('Opal unpacks each visited row once per walk and reads edits on the next pulse', () => {
  const board = opal.opalBoard()
  let read = 0
  const p = new Proxy({ ...defaults(opal.device), walk: 1, chords: 16, home: 0, bias: 0 }, {
    get(target, name) {
      if (String(name).startsWith('route')) read++
      return target[name]
    },
  })
  for (const row of [0, 15]) {
    p['repeat' + row] = 1
    for (let i = 0; i < 4; i++) p['route' + row + '_' + i] = i === 3 ? 9000 : 0
  }
  assert.equal(board.chord(p, 254), 15)
  assert.equal(read, 8)
  p.route0_3 = 0
  p.route0_0 = 1
  assert.equal(board.chord(p, 254), 0)
  assert.equal(read, 12)
})

test('Opal computes a weighted chord once per pulse and reuses it during pitch detection', () => {
  const board = opal.opalBoard(), turns = []
  const k = opal.opalKernel(96000, fft.fourier, {
    ...board,
    chord(p, step) { turns.push(step); return board.chord(p, step) },
  })
  const p = { ...defaults(opal.device), notes: 1, walk: 1, chords: 16, home: 0, bias: 0, correct: 1 }
  for (let i = 0; i < 16; i++) {
    p['repeat' + i] = 1
    for (let j = 0; j < 4; j++) p['route' + i + '_' + j] = j === 3 ? 9000 : 0
  }
  k.configure(p, 440, 120)
  const x = new Float32Array(4096).fill(.15), l = x.slice(), r = x.slice()
  k.pulse(0, 254, .125)
  k.pulse(.01, 256, .125)
  k.pulse(.02, 252, .125)
  k.cancel(.02)
  k.process(x, x, l, r, 0)
  assert.deepEqual(turns, [0, 254, 256])
  k.configure({ ...p, home: 3 }, 440, 120)
  assert.deepEqual(turns, [0, 254, 256, 256])
})

test('Opal plain delay ignores an unused pitch algorithm change with a strike in flight', () => {
  for (const hz of [32000, 44100, 48000, 88200, 96000]) {
    const k = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
    const p = { ...defaults(opal.device), notes: 0, division: 0, feedback: 0, millis: 40, latch: 0, trigger: 0 }
    const change = 2 ** Math.round(Math.log2(hz * .021))
    const x = new Float32Array(Math.round(hz * .06)), a = x.slice(), b = x.slice()
    x[0] = 1
    k.configure({ ...p, algorithm: 0 }, 440, 120)
    k.process(x.subarray(0, change), x.subarray(0, change), a.subarray(0, change), b.subarray(0, change), 0)
    k.configure({ ...p, algorithm: 1 }, 440, 120)
    k.process(x.subarray(change), x.subarray(change), a.subarray(change), b.subarray(change), change / hz)
    const at = Math.round(hz * .04)
    assert.ok(Math.abs(a[at] - .83) < 1e-6, [hz, at, a[at]].join(' '))
    assert.deepEqual(a, b)
  }
})

test('Opal feedback edits ease the level of a ringing voice', () => {
  for (const hz of [32000, 44100, 48000, 88200, 96000]) {
    const k = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
    const p = { ...defaults(opal.device), notes: 0, division: 0, feedback: 0, millis: 40, latch: 0, trigger: 0 }
    const x = new Float32Array(Math.round(hz * .12)).fill(.2), a = x.slice(), b = x.slice()
    k.configure(p, 440, 120)
    k.process(x, x, a, b, 0)
    const level = a.at(-1)
    k.configure({ ...p, feedback: 92 }, 440, 120)
    k.process(x, x, a, b, x.length / hz)
    let jump = Math.abs(a[0] - level)
    // Check the new level now and when the first two repeats come back.
    for (let i = 1; i < a.length; i++) jump = Math.max(jump, Math.abs(a[i] - a[i - 1]))
    assert.ok(jump < .002, [hz, jump].join(' '))
    assert.ok(Math.abs(a[Math.round(hz * .025)] - .08964) < .0001)
    assert.deepEqual(a, b)
  }
})

test('Opal switching the pitch of the repeats never skips or doubles a return', () => {
  for (const hz of [32000, 44100, 48000, 88200, 96000]) for (const shift of [1, 0]) {
    const k = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
    const p = { ...defaults(opal.device), notes: 0, division: 0, millis: 40, feedback: 50,
      increment: 12, walk: 0, glide: 0, latch: 0, trigger: 0 }
    const x = new Float32Array(hz).fill(.2), a = x.slice(), b = x.slice()
    k.configure({ ...p, shift }, 440, 120)
    k.process(x, x, a, b, 0)
    const level = a.at(-1)
    assert.ok(Math.abs(level - .249) < .0001)
    k.configure({ ...p, shift: 1 - shift }, 440, 120)
    k.process(x, x, a, b, 1)
    const bad = a.findIndex(v => Math.abs(v - level) > .0001)
    assert.equal(bad, -1, [hz, shift, bad, a[bad]].join(' '))
    assert.deepEqual(a, b)
  }
})

test('Opal eases the return of a moving Doppler head to unity', () => {
  const hz = 48000, k = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
  const p = { ...defaults(opal.device), notes: 1, algorithm: 0, chance0: 100, division: 0, millis: 40,
    feedback: 0, walk: 0, glide: 0, correct: 0, latch: 0, trigger: 0 }
  const x = Float32Array.from({ length: 12000 }, (_, i) => .2 * Math.cos(Math.PI * (i - 8320 + 1024) / 127))
  const a = x.slice(), b = x.slice()
  for (const [start, end, pitch] of [[0, 8192, 0], [8192, 8320, 12], [8320, x.length, 0]]) {
    k.configure({ ...p, pitch0_0: pitch }, 440, 120)
    const input = x.subarray(start, end)
    k.process(input, input, a.subarray(start, end), b.subarray(start, end), start / hz)
  }
  let jump = 0
  for (let i = 8000; i < a.length; i++) jump = Math.max(jump, Math.abs(a[i] - a[i - 1]))
  assert.ok(jump < .015, String(jump))
  assert.deepEqual(a, b)
})

test('Opal fixed feedback remembers the gain and due time of an echo already heard', () => {
  for (const hz of [32000, 44100, 48000, 88200, 96000]) {
    const k = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
    const p = { ...defaults(opal.device), notes: 0, division: 0, millis: 40, feedback: 50,
      shift: 0, walk: 0, glide: 0, latch: 0, trigger: 0 }
    const period = Math.round(.04 * hz), first = 1000 + period
    const x = new Float32Array(first + 4 * period), a = x.slice(), b = x.slice()
    x[1000] = .2
    for (const [start, end, patch] of [[0, first + 32, p], [first + 32, x.length, { ...p, millis: 60, feedback: 0 }]]) {
      k.configure(patch, 440, 120)
      const input = x.subarray(start, end)
      k.process(input, input, a.subarray(start, end), b.subarray(start, end), start / hz)
    }
    assert.ok(Math.abs(a[first] - .1245) < 1e-6)
    assert.ok(Math.abs(a[first + period] - .083) < 1e-6)
    assert.equal(a.filter(value => value !== 0).length, 2)
    assert.deepEqual(a, b)
  }
})

test('Opal finishes a feedback fade when shift returns within one render block', () => {
  for (const hz of [48000, 88200, 96000]) {
    const k = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
    const p = { ...defaults(opal.device), notes: 0, division: 0, millis: 40, feedback: 50,
      increment: 12, walk: 0, glide: 0, latch: 0, trigger: 0 }
    const x = Float32Array.from({ length: 2 * hz }, (_, i) => .2 * Math.cos(2 * Math.PI * 110 * i / hz))
    const a = x.slice(), b = x.slice()
    for (let edit = 0; edit <= 9; edit++) {
      const start = edit ? hz + (edit - 1) * 128 : 0
      const end = edit === 9 ? x.length : hz + edit * 128
      const input = x.subarray(start, end)
      k.configure({ ...p, shift: 1 - (edit % 2) }, 440, 120)
      k.process(input, input, a.subarray(start, end), b.subarray(start, end), start / hz)
    }
    let jump = 0
    for (let i = hz; i < a.length; i++) jump = Math.max(jump, Math.abs(a[i] - a[i - 1]))
    assert.ok(jump < .015, [hz, jump].join(' '))
    assert.deepEqual(a, b)
  }
})

test('Opal eases back to live input after manual and automatic latch release', () => {
  for (const hz of [32000, 44100, 48000, 88200, 96000]) for (const auto of [false, true]) {
    const k = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
    const period = Math.round(.04 * hz)
    const p = { ...defaults(opal.device), notes: 0, division: 0, millis: 40, feedback: 0,
      walk: 0, glide: 0, trigger: 0, latch: 0, threshold: -20 }
    const x = new Float32Array(9 * period).fill(.2), a = x.slice(), b = x.slice()
    x.fill(-.2, 2 * period)
    const hold = auto ? { ...p, trigger: 1 } : { ...p, latch: 1 }
    for (const [start, end, patch] of [[0, period, p], [period, 3 * period, hold], [3 * period, x.length, auto ? hold : p]]) {
      k.configure(patch, 440, 120)
      const input = x.subarray(start, end)
      k.process(input, input, a.subarray(start, end), b.subarray(start, end), start / hz)
    }
    const edge = (auto ? 7 : 4) * period
    let jump = 0
    for (let i = edge; i < edge + period; i++) jump = Math.max(jump, Math.abs(a[i] - a[i - 1]))
    assert.ok(Math.abs(a[edge - 1] - .166) < .0001)
    assert.ok(jump < .005, [hz, auto, jump].join(' '))
    assert.ok(Math.abs(a[edge + period] + .166) < .0001)
    assert.deepEqual(a, b)
  }
})

test('Opal releases the four-repeat latch without playing a fifth attack', () => {
  const hz = 48000, period = Math.round(hz * .04)
  const k = opal.opalKernel(hz, fft.fourier, opal.opalBoard())
  const p = { ...defaults(opal.device), notes: 0, division: 0, millis: 40, feedback: 0,
    walk: 0, glide: 0, trigger: 1, latch: 0, threshold: -20 }
  const x = new Float32Array(8 * period), a = x.slice(), b = x.slice()
  x[0] = .5
  k.configure(p, 440, 120)
  k.process(x, x, a, b, 0)
  for (let i = 1; i <= 5; i++) assert.ok(a[i * period] > .4)
  assert.ok(a.subarray(5 * period + 1).every(x => x === 0))
  assert.deepEqual(a, b)
})
