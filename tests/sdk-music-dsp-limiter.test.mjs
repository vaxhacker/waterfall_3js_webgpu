import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { reference } from './limiter-reference.mjs'
import { db, modules, rate, tone } from './music-dsp.mjs'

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
    const node = new Processor({ processorOptions: { immediate: true, soundVersion: worklet === 'switch' ? 1 - patch.soundVersion : patch.soundVersion } })
    if (worklet === 'switch') node.port.onmessage({ data: patch.soundVersion })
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
    const old = dip({}), current = dip({ soundVersion: 1 }), classic = dip({ audioLimiterAlgorithm: 0 })
    t.diagnostic('Extra cut dB at ' + (1 << audioLimiterOversample) + 'x ' + [old, current, classic])
    assert.ok(old > 3)
    // A discontinuity really does overshoot between samples at 4x.
    assert.ok(Math.abs(current - classic) < 0.01)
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
  const old = h3({}), current = h3({ soundVersion: 1 }), classic = h3({ audioLimiterAlgorithm: 0 })
  t.diagnostic('50 Hz H3, dBc ' + [old, current, classic])
  assert.ok(old > -50 && classic < -130)
  assert.ok(current < -120)
})

test('Studio worklet follows the song, with no change for Classic or missing versions', () => {
  const x = tone(200, 16384, 0.8)
  for (const audioLimiterAlgorithm of [0, 3]) {
    const patch = { audioLimiterAlgorithm, audioLimiterOversample: 2 }
    const before = render(x, patch)
    assert.deepEqual(render(x, { ...patch, soundVersion: 0 }), before)
    for (const soundVersion of [0, 1]) {
      const p = { ...patch, soundVersion }
      assert.deepEqual(render(x, p, true), render(x, p))
      if (audioLimiterAlgorithm) assert.deepEqual(render(x, p, 'switch'), render(x, p))
      if (!audioLimiterAlgorithm) assert.deepEqual(render(x, p), before)
    }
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
    const current = render(x, { ...patch, soundVersion: 1 })
    t.diagnostic(`${name} at 100 Hz, H3 in dBc ${h3(old)}, ${h3(current)}`)
    assert.ok(h3(current) < -75, name)
    if (patch.audioLimiterTransient !== 2) assert.ok(h3(old) > -60, name)
    assert.ok(reference(64)(current) <= 10 ** (patch.audioLimiterCeiling / 20) + 1e-6)
    const hit = new Float32Array(2400).fill(.02)
    hit[127] = 1
    const short = { ...patch, soundVersion: 1 }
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
      const y = render(x, { ...patch, audioLimiterOversample, soundVersion: 1 })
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
