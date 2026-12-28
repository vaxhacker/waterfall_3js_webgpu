import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/sim/spectra.ts'], bundle: true, write: false, format: 'esm', platform: 'node',
})
const { bands, hzAt, hzPosition, intensity, maxHistory, seconds, SpectraHistory, stereoStats } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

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
