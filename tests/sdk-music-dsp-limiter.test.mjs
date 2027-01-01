import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { reference } from './limiter-reference.mjs'
import { db, modules, rate, rms, tone } from './music-dsp.mjs'

const { design, kernel } = await modules({
  design: '@waterfallsim/studio/scene/limiter-design',
  kernel: '@waterfallsim/studio/scene/limiter-processor',
})
const base = {
  ...design.limiter.defaults, audioLimiterBypass: 0, audioLimiterAlgorithm: 3,
  audioLimiterCeiling: -6, audioLimiterGain: 6,
}
const roof = 10 ** (base.audioLimiterCeiling / 20)
const delay = Math.round(rate * kernel.limiterAhead)

function render(input, patch, worklet = false) {
  const s = { ...base, ...patch }
  const dsp = kernel.limiterKernel(rate)
  let play = (x, a, b) => dsp.process(s, x, x, a, b)
  if (worklet) {
    let Processor
    runInNewContext(kernel.limiterSource(), {
      sampleRate: rate, AudioWorkletProcessor: class { port = { postMessage() {} } },
      registerProcessor(_, ctor) { Processor = ctor },
    })
    const node = new Processor({ processorOptions: {
      immediate: true, limiterCountsMainCut: patch.limiterCountsMainCut,
      limiterRecoversInGaps: patch.limiterRecoversInGaps,
    } })
    const params = Object.fromEntries(kernel.limiterKeys.map(k => [k, Float32Array.of(s[k])]))
    play = (x, a, b) => node.process([[x, x]], [[a, b]], params)
  }
  const left = new Float32Array(input.length)
  for (let i = 0; i < input.length; i += 128) {
    const x = input.subarray(i, i + 128)
    play(x, left.subarray(i, i + x.length), new Float32Array(x.length))
  }
  return left
}

// WaterfallMusic counts the cut of the main attack. WaterfallSim leaves the
// option out, and both the main attack and the catch then cut a held peak.
const counted = { limiterCountsMainCut: true }

test('Studio stops counting a held peak twice as the main attack builds', t => {
  const start = 4800
  const step = new Float32Array(16384).fill(roof, start)
  for (const audioLimiterOversample of [0, 2]) {
    function dip(patch) {
      const x = render(step, { audioLimiterOversample, ...patch })
      const wanted = roof * 10 ** (audioLimiterOversample ? -0.6 / 20 : 0)
      const begin = start + delay
      assert.equal(x.findIndex(Boolean), begin)
      assert.ok(Math.max(...x) <= roof + 1e-6)
      return db(wanted / Math.min(...x.subarray(begin, begin + 1440)))
    }
    const twice = dip({}), once = dip(counted), classic = dip({ audioLimiterAlgorithm: 0 })
    t.diagnostic('Extra cut dB at ' + (1 << audioLimiterOversample) + 'x ' + [twice, once, classic])
    assert.ok(twice > 3)
    // A discontinuity really does overshoot between samples at 4x.
    assert.ok(Math.abs(once - classic) < 0.01)
  }
})

test('4x Studio holds the correction over successive half cycles of a 50 Hz tone', t => {
  const x = tone(50, rate, roof)
  function h3(patch) {
    const out = render(x, { audioLimiterOversample: 2, ...patch })
    function level(hz) {
      let a = 0, b = 0
      for (let i = rate / 2; i < out.length; i++) {
        a += out[i] * Math.cos(2 * Math.PI * i * hz / rate)
        b += out[i] * Math.sin(2 * Math.PI * i * hz / rate)
      }
      return Math.hypot(a, b)
    }
    return db(level(150) / level(50))
  }
  const twice = h3({}), once = h3(counted), classic = h3({ audioLimiterAlgorithm: 0 })
  t.diagnostic('50 Hz H3, dBc ' + [twice, once, classic])
  assert.ok(twice > -50 && classic < -130)
  assert.ok(once < -120)
})

test('the limiter worklet takes the option of its host, and Classic sounds the same with it', () => {
  const x = tone(200, 16384, 0.8)
  for (const audioLimiterAlgorithm of [0, 3]) {
    const patch = { audioLimiterAlgorithm, audioLimiterOversample: 2 }
    const plain = render(x, patch)
    const once = render(x, { ...patch, ...counted })
    assert.deepEqual(render(x, patch, true), plain)
    assert.deepEqual(render(x, { ...patch, ...counted }, true), once)
    if (audioLimiterAlgorithm) assert.notDeepEqual(once, plain)
    else assert.deepEqual(once, plain)
  }
})

test('Studio keeps short transient shoulders but stops modulating held bass in each program', t => {
  // A rising bass note takes Dense attack through its slow RMS leveler.
  // Window the settled measurement to reject that slow gain ramp.
  const x = tone(100, rate, 1)
  for (let i = 0; i < rate / 2; i++) x[i] *= 10 ** (-2 / 20)
  const h3 = output => {
    const a = output.subarray(-rate / 4)
    function power(hz) {
      let re = 0, im = 0
      for (let i = 0; i < a.length; i++) {
        const v = a[i] * (1 - Math.cos(2 * Math.PI * i / a.length))
        const angle = 2 * Math.PI * hz * i / rate
        re += v * Math.cos(angle)
        im += v * Math.sin(angle)
      }
      return Math.hypot(re, im)
    }
    return db(power(300) / power(100))
  }
  for (const { name, patch } of design.limiterPresets.filter(p => p.patch.audioLimiterAlgorithm === 3)) {
    const old = render(x, patch)
    const current = render(x, { ...patch, ...counted })
    t.diagnostic(`${name} at 100 Hz, H3 in dBc ${h3(old)}, ${h3(current)}`)
    assert.ok(h3(current) < -75, name)
    if (patch.audioLimiterTransient !== 2) assert.ok(h3(old) > -60, name)
    assert.ok(reference(64)(current) <= 10 ** (patch.audioLimiterCeiling / 20) + 1e-6)
    const hit = new Float32Array(2400).fill(.02)
    hit[127] = 1
    const short = { ...patch, ...counted }
    const before = delay + 127 - 6
    const clip = render(hit, { ...short, audioLimiterTransient: 0 })
    const predict = render(hit, { ...short, audioLimiterTransient: 1 })
    assert.ok(clip[before] > predict[before], name)
  }
})

test('no program adds a second deep cut after a loud entry at 1× or 4×', () => {
  // RMS over whole cycles, shifted by lookahead. An enabled leveler may
  // intentionally play the attack louder than the settled passage.
  const at = 4800
  const x = tone(1000, at + 14400, .8)
  for (let i = 0; i < at; i++) x[i] *= .03 / .8
  for (const { name, patch } of design.limiterPresets) {
    for (const audioLimiterOversample of [0, 2]) {
      const y = render(x, { ...patch, audioLimiterOversample, ...counted })
      const power = ms => {
        const start = at + delay + 48 * ms
        let sum = 0
        for (let i = start; i < start + 96; i++) sum += y[i] * y[i]
        return Math.sqrt(sum)
      }
      let low = Infinity
      for (let ms = 4; ms < 120; ms++) low = Math.min(low, power(ms))
      assert.ok(db(power(290) / low) < .5, `${name} at ${1 << audioLimiterOversample}×`)
    }
  }
})

test('Music can release Studio in gaps without opening at low-frequency zero crossings', () => {
  const stock = { ...counted, audioLimiterRelease: 200, audioLimiterOversample: 2 }
  const quick = { ...stock, limiterRecoversInGaps: true }
  const bass = tone(20, 9600, .8)
  assert.deepEqual(render(bass, quick), render(bass, stock))

  const hit = tone(3000, 9600, .018)
  for (let i = 960; i < 1536; i++) hit[i] *= .75 / .018
  const before = render(hit, stock), after = render(hit, quick)
  assert.deepEqual(render(hit, quick, true), after)
  assert.deepEqual(after.subarray(0, 1536 + delay), before.subarray(0, 1536 + delay))
  const point = 1536 + 48 * 60 + 4 + delay
  assert.ok(db(Math.abs(after[point] / before[point])) > 3)
  assert.ok(reference(64)(after) <= roof + 1e-6)
})

test('an independent Studio envelope can recover while the other side is loud', () => {
  const s = { ...base, ...counted, limiterRecoversInGaps: true, audioLimiterLink: 0 }
  const left = tone(3000, 7200, .018)
  for (let i = 0; i < 960; i++) left[i] *= .8 / .018
  function run(right) {
    const y = new Float32Array(left.length)
    kernel.limiterKernel(rate).process(s, left, right, y, new Float32Array(left.length))
    return y
  }
  assert.deepEqual(run(tone(1000, left.length, .8)), run(new Float32Array(left.length)))
})

test('A short accent releases the linked quiet side before the next hit', () => {
  const start = 24 * 48
  const end = start + 10 * 48
  const settings = { ...base, ...counted, audioLimiterGain: 0, audioLimiterLink: 100,
    audioLimiterRelease: 200, audioLimiterLevel: -12, audioLimiterOversample: 2,
    limiterRecoversInGaps: true }
  const left = tone(641, 4800, .016)
  const right = tone(917, left.length, .014)
  const accent = tone(1933, left.length, .92)
  left.set(accent.subarray(start, end), start)
  const y = new Float32Array(right.length)
  kernel.limiterKernel(rate).process(settings, left, right, new Float32Array(y.length), y)
  function level(channel, frame) {
    let power = 0
    for (let i = frame; i < frame + 4 * 48; i++) power += channel[i] ** 2
    return Math.sqrt(power)
  }
  const cut = frame => db(level(right, frame) / level(y, frame + delay))
  assert.ok(cut(end - 4 * 48) > 3)
  assert.ok(Math.abs(cut(end + 10 * 48)) < 1)
})

function trainChange(left, right, start, end, link, release) {
  function level(limiterRecoversInGaps) {
    const s = { ...base, ...counted, audioLimiterGain: 0, audioLimiterLink: link,
      audioLimiterRelease: release, audioLimiterLevel: -12, audioLimiterOversample: 2,
      audioLimiterTransient: 0, limiterRecoversInGaps }
    const y = new Float32Array(left.length)
    kernel.limiterKernel(rate).process(s, left, right, y, new Float32Array(right.length))
    return rms(y, delay + start, delay + end)
  }
  return Math.abs(db(level(true) / level(false)))
}

test('Studio holds its gain through a dense train of gated hits', () => {
  const period = 24 * 48
  const left = tone(641, 16 * period, .016)
  const right = tone(917, left.length, .014)
  const pulse = tone(1000, period / 2, .92)
  for (let i = 1; i <= 14; i++) left.set(pulse, i * period)
  // After the first few hits, quiet gaps should no longer trigger a fast reset.
  assert.ok(trainChange(left, right, 10 * period, 15 * period, 100, 200) < 1)
})

test('closely spaced short pulses do not keep reopening the main envelope', () => {
  // The peaks are too brief for an energy detector alone to see the train.
  const period = 17 * 48
  const left = tone(641, 24 * period, .014)
  const right = tone(917, left.length, .014)
  const pulse = tone(1150, 6 * 48, .9)
  for (let i = 0; i < pulse.length; i++) pulse[i] *= Math.min(1, i / 20, (pulse.length - i) / 40)
  for (let i = 1; i <= 22; i++) left.set(pulse, i * period)
  assert.ok(trainChange(left, right, 16 * period, 23 * period, 65, 750) < 1)
})
