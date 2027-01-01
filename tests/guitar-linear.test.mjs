import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('packages/waterfall-core/music'),
    contents: `
      export { createProcessor, renderEffect } from '@waterfallmusic/sdk/guitar/kernel'
      export { linearBand, linearLatency } from '@waterfallmusic/sdk/guitar/linear'
    `,
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
})
const { createProcessor, renderEffect, linearBand, linearLatency } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)
const effects = ['Amp', 'Pedal']
const settings = (effect, mix, quality = 2) => ({
  [`audio${effect}Mix`]: mix,
  [`audio${effect}Quality`]: quality,
})
const db = x => 20 * Math.log10(x)
function magnitude(samples, cyclesPerSample) {
  let re = 0,
    im = 0
  for (let i = 0; i < samples.length; i++) {
    const angle = 2 * Math.PI * cyclesPerSample * i
    re += samples[i] * Math.cos(angle)
    im -= samples[i] * Math.sin(angle)
  }
  return Math.hypot(re, im)
}

test('Linear has one exact delay through the passband and rejects images of tones up to 20 kHz', () => {
  // 44.1 kHz gives the narrowest transition to the first image of 20 kHz.
  for (const times of [2, 4, 8]) {
    const length = 256
    const impulse = new Float64Array(length * times)
    impulse[0] = 1
    const stages = []
    for (let step = 1; step < times; step *= 2) {
      const stage = linearBand(length * step, step === 1)
      stage.up(impulse, 0, length * step, impulse)
      stages.unshift(stage)
    }
    for (const hz of [100, 1000, 6000, 12000, 16000, 18000, 20000]) {
      const f = hz / 44100
      for (let band = 1; band <= times / 2; band++) {
        for (const image of [band - f, band + f]) {
          assert.ok(db(magnitude(impulse, image / times) / times) < -90, [times, hz, image].join(' '))
        }
      }
    }
    let frames = length * times
    for (const stage of stages) {
      frames /= 2
      stage.down(impulse, frames, impulse, 0)
    }
    // Symmetry and a strictly positive, near-unity centre response fix phase.
    const y = impulse.subarray(0, length)
    const delay = linearLatency(times)
    assert.ok(y[delay] > 0.98)
    for (let i = 0; i < delay; i++) assert.ok(Math.abs(y[i] - y[2 * delay - i]) < 1e-13)
    assert.ok(y.subarray(2 * delay + 1).every(x => x === 0))
    for (let hz = 0; hz <= 20000; hz += 200) assert.ok(Math.abs(db(magnitude(y, hz / 44100))) < 0.001)
  }
})

function signal(n) {
  return [0.29, -0.47].map(a => {
    const x = Float32Array.from({ length: n }, (_, i) => 0.15 * Math.sin(i * a))
    x[0] = a
    x[n - 1] = -a
    return x
  })
}
function render(effect, patch, pair, rate = 48000, flags = {}) {
  const [left, right] = pair.map(x => x.slice())
  renderEffect(effect, patch, { left, right, rate, ...flags })
  return [left, right]
}

test('Linear compensates exactly through arbitrary blocks, short renders and closed loop boundaries', () => {
  for (const effect of effects) {
    const patch = {
      ...settings(effect, 36),
      ...(effect === 'Amp' ? { audioAmpMono: 1 } : { audioPedalValve: 1 }),
    }
    for (const [rate, latency] of [
      [44100, 108],
      [48000, 108],
      [96000, 104],
      [192000, 104],
      [384000, 96],
    ]) {
      for (const n of [1, 43, latency, 417]) {
        const input = signal(n)
        for (const loop of [false, true]) {
          const stream = createProcessor(effect, patch, rate)
          assert.equal(stream.latency, latency)
          // Independently extend and then trim a continuous stream. A closed
          // loop has its own preceding and following samples, even for n=1.
          const start = loop ? latency : 0
          const size = start + n + latency
          const [a, b] = input.map(x =>
            Float32Array.from({ length: size }, (_, i) =>
              loop ? x[(((i - start) % n) + n) % n] : (x[i] ?? 0),
            ),
          )
          for (let i = 0; i < size; i += 37) stream.process(a.subarray(i, i + 37), b.subarray(i, i + 37))
          const whole = render(effect, patch, input, rate, { loop })
          const cut = start + latency
          assert.deepEqual(
            whole,
            [a, b].map(x => x.slice(cut, cut + n)),
          )
          if (!loop && n === 43)
            assert.deepEqual(render(effect, patch, input, rate, { loop: true, open: true }), whole)
          const wet = render(effect, { ...patch, [`audio${effect}Mix`]: 100 }, input, rate, { loop })
          for (const [side, x] of input.entries()) {
            const target = x.map((v, i) => v + 0.36 * (wet[side][i] - v))
            assert.deepEqual(whole[side], target)
          }
        }
      }
    }
  }
})

test('Linear compensates a shared mono buffer once, including two views at the same offset', () => {
  for (const effect of effects) for (const loop of [false, true]) {
    const patch = settings(effect, 39)
    const [input] = signal(513)
    const [expected] = render(effect, patch, [input, input], 48000, { loop })
    for (const view of [false, true]) {
      const storage = new Float32Array(input.length + 10)
      const left = storage.subarray(5, 5 + input.length)
      const right = view ? left.subarray() : left
      left.set(input)
      renderEffect(effect, patch, { left, right, rate: 48000, loop })
      assert.deepEqual(left, expected)
    }
  }
})

test('Linear keeps parallel dry tracks aligned even just above zero Mix', () => {
  for (const effect of effects) {
    // Average the output with an equally loud, unprocessed duplicate.
    const input = new Float32Array(4096)
    input[2048] = 0.001
    const sum = quality => {
      const [x] = render(effect, settings(effect, 1, quality), [input, new Float32Array(input.length)])
      x[2048] += input[2048]
      return db(magnitude(x, 6000 / 48000) / (2 * input[2048]))
    }
    assert.ok(sum(0) < -25)
    assert.ok(Math.abs(sum(2)) < 0.1)
  }
})

test('Linear keeps the driven 11th harmonic fold down without attenuating the carrier', () => {
  // Use steady whole cycles away from both ends of the compensated phrase.
  const n = 2048,
    f = 737 / n
  const input = Float32Array.from({ length: 5 * n }, (_, i) => 0.6 * Math.sin(2 * Math.PI * f * (i % n)))
  for (const effect of effects) {
    const drive =
      effect === 'Amp'
        ? { audioAmpGrid: 18 }
        : { audioPedalType: 1, audioPedalGain: 23, audioPedalWidth: 100, audioPedalValve: 1 }
    function measure(quality) {
      const patch = { ...drive, ...settings(effect, 100, quality) }
      const [left] = render(effect, patch, [input, new Float32Array(input.length)])
      const signal = left.subarray(3 * n, 4 * n)
      const carrier = magnitude(signal, f)
      const power = signal.reduce((sum, x) => sum + x * x, 0) / n
      const wanted = 2 * (carrier / n) ** 2
      const residual = power - (magnitude(signal, 0) / n) ** 2 - wanted
      return {
        carrier,
        fold: db(magnitude(signal, 4 - 11 * f) / carrier),
        noise: 10 * Math.log10(residual / wanted),
      }
    }
    const matched = measure(0),
      linear = measure(2)
    assert.ok(Math.abs(db(linear.carrier / matched.carrier)) < 0.5)
    assert.ok(linear.fold < -90)
    assert.ok(linear.noise < matched.noise - 12)
  }
})

test('only an active Linear converter adds fixed latency, and damaged input cannot enter its history', () => {
  const rate = 48000
  const input = signal(406)
  input[0][126] = Infinity
  input[1][130] = NaN
  const clean = input.map(x => x.map(v => (Number.isFinite(v) ? v : 0)))
  assert.equal(createProcessor('Cabinet', {}, rate).latency, 0)
  for (const effect of effects) {
    for (const q of [0, 1]) assert.equal(createProcessor(effect, settings(effect, 75, q), rate).latency, 0)
    const patch = settings(effect, 75)
    assert.deepEqual(render(effect, patch, input), render(effect, patch, clean))
    for (const dry of [settings(effect, 0), { ...patch, [`audio${effect}Bypass`]: 1 }]) {
      assert.equal(createProcessor(effect, dry, rate).latency, 0)
      assert.deepEqual(render(effect, dry, input, rate, { loop: true }), input)
    }
  }
})
