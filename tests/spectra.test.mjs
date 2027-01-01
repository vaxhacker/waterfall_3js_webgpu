import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './packages/waterfall-core/src/sim/spectra'
      export { stereoLines } from './packages/waterfall-core/src/audio/spectrum'
      export { amplitudeDb, powerDb, dbAmplitude } from './packages/waterfall-core/src/audio/decibels'
      export { formatDb } from './packages/waterfall-core/src/ui/level-reading'
    `,
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const { stereoLines, amplitudeDb, powerDb, dbAmplitude, formatDb, bands, hzAt, hzPosition, intensity, maxHistory, seconds, SpectraHistory, stereoStats } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('production spectra always use internal DSP on PCM samples', () => {
  const offenders = []
  for (const file of readdirSync('packages/waterfall-core/src', { recursive: true })) {
    if (!/\.[cm]?[jt]sx?$/.test(file)) continue
    if (/\bget(?:Float|Byte)FrequencyData\b/.test(readFileSync('packages/waterfall-core/src/' + file, 'utf8'))) offenders.push(file)
  }
  assert.deepEqual(offenders, [], 'Use stereoLines on PCM so peak, RMS and FFT describe the same signal')
})

test('gain, power, full scale and silence keep their reference across the UI', () => {
  for (const db of [-144, -96, -80, -24, -6, 0, .04, 6, 24]) {
    const ratio = 10 ** (db / 20)
    assert.ok(Math.abs(dbAmplitude(db) - ratio) < 1e-12)
    assert.ok(Math.abs(amplitudeDb(ratio) - db) < 1e-10)
    assert.ok(Math.abs(powerDb(ratio * ratio) - db) < 1e-10)
  }
  assert.equal(formatDb(amplitudeDb(0)), '−∞')
  assert.equal(formatDb(powerDb(0)), '−∞')
  assert.equal(formatDb(undefined), '—')
  assert.equal(formatDb(NaN), '—')
  assert.equal(formatDb(-.004), '0.0')
  assert.equal(formatDb(amplitudeDb(2)), '6.0')
})

test('internal stereo FFT reports unclipped dBFS on the very first frame', () => {
  assert.throws(() => stereoLines(513), RangeError)
  for (const size of [512, 2048, 8192, 32768]) {
    const fft = stereoLines(size)
    const zero = new Float32Array(size)
    const tone = (bin, gain, phase) => Float32Array.from(zero, (_, i) =>
      gain * Math.cos(2 * Math.PI * bin * i / size + phase))
    const close = (db, expected) => assert.ok(Math.abs(db - expected) < .0001, [size, db, expected].join(' '))
    const a = tone(16, .5, .83), b = tone(33, .25, -.2)
    const saved = a.slice()
    fft.read(a, b)
    close(fft.left[16], -6.020599913)
    close(fft.right[33], -12.041199827)
    assert.ok(fft.left[33] < -140 && fft.right[16] < -140)
    assert.deepEqual(a, saved)
    fft.read(tone(16, 1e-6, .12), tone(16, 2, 1.4))
    close(fft.left[16], -120)
    close(fft.right[16], 6.020599913)
    fft.read(a, a.map(x => -x))
    close(fft.left[16], -6.020599913)
    close(fft.right[16], -6.020599913)
    fft.read(tone(0, .5, 0), tone(size / 2, .25, 0))
    close(fft.left[0], -6.020599913)
    close(fft.right[size / 2], -12.041199827)
    fft.read(a, zero)
    assert.ok(fft.right.every(x => x === -Infinity))
    fft.read(zero, zero)
    assert.ok(fft.left.every(x => x === -Infinity) && fft.right.every(x => x === -Infinity))
    fft.read(zero.map(() => NaN), b)
    assert.ok(fft.left.every(x => x === -Infinity))
    close(fft.right[33], -12.041199827)
    assert.throws(() => fft.read(a, b.subarray(1)), RangeError)
  }
})

test('spectrascope keeps isolated, silent and antiphase channels distinct', () => {
  const a = Float32Array.of(1, .5, -.5, .5, -.5)
  const b = a.map(v => -v)
  const empty = new Float32Array(a.length)
  assert.equal(stereoStats(a, a).correlation, 1)
  assert.deepEqual(stereoStats(a, b, 1), { peakL:.5, peakR:.5, peak:.5, rms:.5, midRms:0, sideRms:.5, correlation:-1 })
  assert.equal(stereoStats(a, a, 1).midRms, .5)
  assert.equal(stereoStats(a, a, 1).sideRms, 0)
  assert.equal(stereoStats(a, empty, 1).sideRms, .25)
  assert.equal(stereoStats(a, empty).correlation, undefined)
  assert.equal(stereoStats(empty, empty).rms, 0)
  assert.equal(intensity(-Infinity), 0)
  assert.equal(intensity(4), 1)
  assert.equal(intensity(-48), .5)
  for (const hz of [20, 50, 1000, 2000, 20000]) assert.ok(Math.abs(hzAt(hzPosition(hz)) - hz) < 1e-6)
})

test('spectrascope history follows the audio clock through skipped frames and wraparound', () => {
  const history = new SpectraHistory()
  const levels = stereoStats(Float32Array.of(.5), Float32Array.of(.25))
  const a = new Float32Array(bands), b = new Float32Array(bands).fill(-50)
  assert.ok(history.rows(81, .06).every(row => !row))
  for (let i = 0; i <= 240; i++) {
    a.fill(-i / 10)
    a[1] = -60
    if (i < 185 || i > 216) history.add(i / 20, a, b, levels)
  }
  a.fill(0)
  const frames = history.rows(81, .06)
  assert.equal(frames[0].bins[0], -24)
  assert.equal(frames[0].bins[1], -50)
  assert.equal(frames.at(-1).bins[0], -16)
  assert.equal(frames[0].at - frames.at(-1).at, seconds)
  assert.equal(frames[40], undefined)
})

test('the scope dials rescale existing data and keep the same latest measurement', () => {
  const history = new SpectraHistory()
  const levels = stereoStats(Float32Array.of(.3), Float32Array.of(.1))
  const a = new Float32Array(bands), b = new Float32Array(bands).fill(-Infinity)
  for (let i = 0; i <= 600; i++) history.add(i / 20, a.fill(i - 640), b, levels)
  for (const span of [1, seconds, 9, maxHistory]) {
    const rows = history.rows(81, .066, span)
    assert.ok(rows.every(Boolean))
    assert.equal(rows[0], history.current)
    assert.equal(rows.at(-1).at, 30 - span)
    assert.equal(rows.at(-1).bins[0], -40 - span * 20)
  }
  const peak = history.current.bins[0]
  assert.equal(intensity(peak, 80), .5)
  assert.equal(intensity(peak, 36), 0)
  assert.equal(intensity(-Infinity, 36), 0)
  assert.equal(history.current.bins[0], -40)
})
