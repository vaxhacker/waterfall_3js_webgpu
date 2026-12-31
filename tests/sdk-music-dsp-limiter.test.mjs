import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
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
    const node = new Processor({ processorOptions: { immediate: true, limiterCountsMainCut: patch.limiterCountsMainCut } })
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
