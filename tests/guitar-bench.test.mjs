import assert from 'node:assert/strict'
import { test } from 'node:test'
import { intermodulation, matchLevels, recovery, run, singleTone, spectrum } from './valves/bench.mjs'

const close = (actual, wanted, tolerance = 1e-7) =>
  assert.ok(Math.abs(actual - wanted) < tolerance, `${actual} differs from ${wanted}`)
const db = x => 20 * Math.log10(x)
const n = 2048, rate = 48000
const tone = (k, i) => Math.sin((2 * Math.PI * k * i) / n)

test('coherent tone measurements separate DC, true harmonics and off-harmonic power', () => {
  const samples = Float64Array.from({ length: n }, (_, i) =>
    0.2 + 0.5 * tone(43, i) + 0.05 * tone(86, i) + 0.01 * tone(149, i) + 0.2 * tone(1001, i),
  )
  const result = singleTone(spectrum(samples), 43, rate)
  close(result.carrierDbfs, db(0.5))
  close(result.harmonicsDbc[0], -20)
  close(result.thdDbc, -20)
  close(result.residualDb, db(0.01 / Math.hypot(0.5, 0.05)))
  close(result.spurHz, (149 * rate) / n)
  close(result.spurDbc, db(0.01 / 0.5))
  assert.throws(() => spectrum(samples.subarray(1)), RangeError)
  assert.throws(() => singleTone(spectrum(samples), 43, 0), RangeError)
})

test('difference and third-order products reference the upper primary', () => {
  const bins = spectrum(Float64Array.from({ length: n }, (_, i) =>
    0.1 * tone(693, i) + 0.2 * tone(737, i) + 0.02 * tone(44, i) +
    0.002 * tone(649, i) + 0.0002 * tone(781, i),
  ))
  const result = intermodulation(bins, 693, 737, rate)
  close(result.differenceHz, 1031.25)
  close(result.differenceDbc, -20)
  close(result.lowerThirdDbc, -40)
  close(result.upperThirdDbc, -60)
})

test('recovery removes a residual 1 kHz tail before measuring suppression', () => {
  for (const hz of [44100, 48000, 96000]) {
    const measured = recovery(x => {
      const masker = x.subarray(0, 100).some(v => Math.abs(v) > 0.1)
      return masker ? x.map((v, i) => v / 2 + 0.01 * Math.cos((2 * Math.PI * i * 1000) / hz)) : x
    }, hz)
    assert.deepEqual(measured.map(row => row.gapMs), [5, 20, 100])
    for (const row of measured) close(row.changeDb, db(0.5), 1e-5)
  }
})

test('listening files match whole-excerpt RMS while preserving quiet-to-loud ratios', () => {
  const rms = x => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length)
  const x = new Float32Array(1024)
  x[0] = 2
  x[800] = 0.02
  const y = new Float32Array(1024).fill(0.4)
  const [a, b] = matchLevels([x, y])
  close(rms(a), rms(b))
  close(a[800] / a[0], 0.01)
  close(Math.max(...a), 0.25)
  assert.equal(x[0], 2)
  assert.throws(() => matchLevels([x, new Float32Array(1024)]))
})

test('the lab reproduces the 48 kHz Matched Amp probes and rejects invalid controls', async () => {
  for (const args of [
    ['--quality', '0,'],
    ['--rates', '8000'],
    ['--patch', '{"audioAmpMix":33}'],
    ['--patch', '{"audioPedalType":1}'],
    ['--patch', '{"audioAmpRecovery":-1}'],
    ['--compare', '{}'],
  ]) await assert.rejects(run(args))
  const { rows } = await run(['--quality', '0', '--rates', '48000'])
  assert.equal(rows.length, 1)
  const row = rows[0]
  assert.equal(row.mode, 'Matched')
  assert.equal(row.streamingLatencyFrames, 0)
  assert.ok(Number.isFinite(row.medianCpuMsPerStereoSecond))
  const phase = row.phase.find(x => x.hz === 6000)
  close(phase.mix50DeficitDb, -0.06, 0.05)
  close(phase.mix1PlusDryDb, -26.95, 0.1)
  close(row.bass.find(x => x.hz === 50).gainDb, -17.14, 0.1)
  close(row.recovery[0].changeDb, -22.46, 0.1)
  assert.equal(row.treble.thdDbc, undefined)
  close(row.treble.residualDb, -36.25, 0.1)
  close(row.treble.h11FoldHz, 1992.1875)
})
