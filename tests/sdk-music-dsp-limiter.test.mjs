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
