import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('packages/waterfall-core/music'),
    contents: `
      export { createProcessor } from '@waterfallmusic/sdk/guitar/kernel'
      export * from '@waterfallmusic/sdk/guitar/half-band'
    `,
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
})
const { createProcessor, halfBand, baseHalfBand, fineHalfBand, upperHalfBand } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

const effects = ['Amp', 'Pedal']
const db = x => 20 * Math.log10(x)
const stereo = (n = 381) =>
  [0.07, 0.43].map(f => Float32Array.from({ length: n }, (_, i) => 0.34 * Math.sin(f * i)))

function play(effect, input, quality, mix, rate, patch = {}, block = input[0].length) {
  const key = `audio${effect}`
  const settings = { ...patch, [`${key}Mix`]: mix }
  if (quality !== undefined) settings[`${key}Quality`] = quality
  const device = createProcessor(effect, settings, rate)
  const [a, b] = input.map(line => line.slice())
  for (let j = 0; j < a.length; j += block) device.process(a.subarray(j, j + block), b.subarray(j, j + block))
  return [a, b]
}

// Linear reference with no circuit. Allocate separate buffers at each rate
// so an error in the in-place up/down conversions cannot cancel in this test.
function unity(input, weights) {
  if (!weights.length) return input
  const converter = halfBand(weights[0])
  const up = new Float64Array(2 * input.length)
  converter.up(input, 0, input.length, up)
  const out = new Float64Array(input.length)
  converter.down(unity(up, weights.slice(1)), input.length, out, 0)
  return out
}

test('Matched and High share the conversion phase across a stereo blend, including mono wet', () => {
  const input = stereo()
  for (const [rate, stages] of [
    [48000, 2],
    [96000, 1],
  ]) {
    for (const effect of effects) {
      const patch = effect === 'Amp' ? { audioAmpMono: 1 } : { audioPedalValve: 1 }
      const render = (quality, mix, block) => play(effect, input, quality, mix, rate, patch, block)
      assert.deepEqual(render(undefined, 37), render(0, 37))
      for (const quality of [0, 1]) {
        const filters = quality === 0 ? [baseHalfBand] : [fineHalfBand, upperHalfBand]
        if (stages === 2) filters.push(upperHalfBand)
        const wet = render(quality, 100)
        const mix = render(quality, 37)
        assert.deepEqual(mix, render(quality, 37, 73))
        assert.deepEqual(render(quality, 0), input)
        assert.deepEqual(play(effect, input, quality, 37, rate, { [`audio${effect}Bypass`]: 1 }), input)
        for (const [channel, line] of input.entries()) {
          const dry = unity(line, filters)
          const expected = dry.map((x, i) => x + 0.37 * (wet[channel][i] - x))
          assert.ok(
            mix[channel].every((x, i) => Math.abs(x - expected[i]) < 1e-6),
            [rate, effect, quality, channel].join(' '),
          )
        }
      }
    }
  }
})

function magnitude(signal, bin) {
  let re = 0,
    im = 0
  for (let i = 0; i < signal.length; i++) {
    const phase = (2 * Math.PI * bin * i) / signal.length
    re += signal[i] * Math.cos(phase)
    im -= signal[i] * Math.sin(phase)
  }
  return Math.hypot(re, im)
}

test('a 50% Amp blend avoids cancellation at 6 kHz', () => {
  const input = [new Float32Array(1024), new Float32Array(1024)]
  input[0][0] = 0.001
  for (const quality of [0, 1]) {
    const gain = mix => magnitude(play('Amp', input, quality, mix, 48000)[0], 128) / input[0][0]
    // The amplifier has its own phase even after compensating the converter.
    const wet = gain(100)
    const relative = db(gain(50) / ((1 + wet) / 2))
    assert.ok(Math.abs(db(wet) - 6.88) < 0.1)
    assert.ok(Math.abs(relative) < 0.15, String(relative))
  }
})

test('High suppresses the 11th harmonic fold and reduces total residual under drive', () => {
  // 737 cycles per 2048 frames at 48 kHz. H11 folds from just below 4x
  // the host rate to bin 85. All true higher harmonics exceed Nyquist.
  const n = 2048,
    k = 737,
    fold = 4 * n - 11 * k
  const tone = Float32Array.from({ length: 4 * n }, (_, i) => 0.6 * Math.sin((2 * Math.PI * (i % n) * k) / n))
  for (const effect of effects) {
    const patch =
      effect === 'Amp'
        ? { audioAmpGrid: 18 }
        : { audioPedalType: 1, audioPedalGain: 23, audioPedalWidth: 100, audioPedalValve: 1 }
    function measure(quality) {
      const [left] = play(effect, [tone, new Float32Array(tone.length)], quality, 100, 48000, patch)
      const y = left.subarray(-n)
      const h1 = magnitude(y, k)
      // Count other folds and settling noise too. Subtract DC and H1 mean
      // square from total power so moving a spur alone cannot pass.
      const carrier = 2 * (h1 / n) ** 2
      const power = y.reduce((sum, x) => sum + x * x, 0) / n
      const residual = power - (magnitude(y, 0) / n) ** 2 - carrier
      return { h1, fold: db(magnitude(y, fold) / h1), noise: 10 * Math.log10(residual / carrier) }
    }
    const matched = measure(0),
      high = measure(1)
    assert.ok(Math.abs(db(high.h1 / matched.h1)) < 0.5, effect)
    assert.ok(matched.fold > -50 && high.fold < matched.fold - 40, effect)
    assert.ok(high.noise < matched.noise - 10, effect)
  }
})

test('one nonfinite sample cannot poison the oversampled filters', () => {
  const input = stereo()
  input[0][127] = NaN
  input[1][128] = Infinity
  const clean = input.map(line => line.map(x => (Number.isFinite(x) ? x : 0)))
  for (const effect of effects)
    for (const quality of [0, 1]) {
      assert.deepEqual(play(effect, input, quality, 50, 44100), play(effect, clean, quality, 50, 44100))
    }
})
