import assert from 'node:assert/strict'
import { test } from 'node:test'
import { db, defaults, hit, modules, peakHz, render, rms, step, tone } from './music-dsp.mjs'

const { bank, tape } = await modules({ bank: 'devices/bank', tape: 'devices/tape' })
const device = id => bank.deviceBank.get(id)
const sources = Array.from({ length: 16 }, (_, i) => tape.recording(i + 1))
/** A 1.28 song beside a new device, which can have a setting for the change. */
function compare(t, id, measure, current = {}) {
  const before = measure({ soundVersion: 0 })
  const after = measure(current)
  t.diagnostic(`${id} ${before} ${after}`)
  return [before, after]
}

test('Turnstile does not keep restarting its seam fade during fast Scrub', t => {
  const p = { cellA: 3, hold: 8, returnLevel: 0, mix: 100, speed: 200, direction: 0,
    capture: 0, lookback: 0, window: 4, bend: 100, travel: 4, curve: 2, seam: 5 }
  const [before, after] = compare(t, 'Turnstile RMS', patch =>
    rms(render(device('turnstile'), { ...p, ...patch }, { left: tone(440, 24000) }).left, 240, 1200))
  assert.ok(before < 0.02 && after > 0.19)
})

for (const id of [0, 5]) {
  test('Buffer Bend ' + (id ? 'Grain loop +7' : 'Stretch') + ' joins without a jump', t => {
    const p = { steps: 0, midi: 0, amount: 100, ['hold' + id]: 1, ['motion' + id]: 0,
      ['blend' + id]: 100, grain: 74, width: 56 }
    const [before, after] = compare(t, 'Buffer Bend ' + id, patch =>
      step(render(device('bufferbend'), { ...p, ...patch }, { left: tone(220, 24000) }).left, 100, 23000))
    assert.ok(before > 0.04 && after < 0.035)
  })
}

test('Buffer Bend keeps the first impulse at unity playback speed', t => {
  const input = new Float32Array(24000)
  input[0] = 1
  const [before, after] = compare(t, 'Buffer Bend first impulse', patch => render(device('bufferbend'),
    { ...patch, steps: 0, amount: 100, blend5: 100, width: 50, tune: 0, feed: 0 },
    { left: input.slice(), notes: [hit(69)] }).left[2400])
  assert.ok(before > 0.5)
  assert.equal(after, before)
})

test('Etch Box ties a slide without closing its envelope or restarting the oscillators', t => {
  const d = device('etchbox')
  const notes = [hit(52, 1), { ...hit(52, 2, 1), articulation: 'glide' }]
  const play = (p, line) => render(d, p, { scheduled: true, notes: line }).left
  const [before, after] = compare(t, 'Etch join dB', patch => db(rms(play(patch, notes), 5992, 6008)))
  assert.ok(after > before + 6)
  assert.deepEqual(play({}, notes), play({}, [hit(52, 3)]))
  const p = { ...defaults(d), acidSrc: 3, acidBits: 3, pitchSrc: 3, slide: 2 }
  const length = patch => d.process(patch, { length: 4, tempo: 120, notes: [], controls: [] }).notes.find(h => h.lane === 2).length
  t.diagnostic('Etch first gate ' + [length({ ...p, soundVersion: 0 }), length(p)])
  assert.equal(length(p), 1)
  assert.equal(length({ ...p, acidBits: 5, slide: 4 }), 0.71)
})

test('Cross Ferry Ring extends beyond the first sixteenth', t => {
  const [before, after] = compare(t, 'Cross Ferry RMS', patch =>
    rms(render(device('crossferry'), { ...patch, ring: 420, outBow: 1, outStern: 0,
      strike: 0, finish: 0 }).left, 6000, 7200))
  assert.equal(before, 0)
  assert.ok(after > 0.03)
})

test('Cross Ferry gives the last roll its own decay up to the next strike', t => {
  const play = outBow => render(device('crossferry'), { outBow, outStern: 0, ring: 120,
    fillMode: 1, fillMask: 1, blend: 100, roll: 3, turn: 0 }).left
  const tail = rms(play(1), 6000, 7200)
  const second = play(2)
  const extra = rms(play(3).map((x, i) => x - second[i]), 6000, 7200)
  t.diagnostic('Cross Ferry roll tail and overlap ' + [tail, extra])
  assert.ok(tail > 0.001)
  assert.equal(extra, 0)
})

test('Brackish releasing a doubled note leaves the sustained bores alone', t => {
  const play = (patch, length) => render(device('brackish'), patch,
    { notes: [hit(48), hit(48, length)] }).left
  const [before, after] = compare(t, 'Brackish release error', patch => {
    const ref = play(patch, 4)
    return rms(play(patch, 2).map((x, i) => x - ref[i]), 12000, 12500)
  }, { strike: 1 })
  assert.ok(before > 0.01)
  assert.equal(after, 0)
})

for (const [id, p] of [
  ['driftbank', { source: 4, size1: 300, jitter1: 0, spray: 0, mix: 0, density1: 0 }],
  ['cirrusbay', { source: 19, sizeA: 300, dustA: 0, scatter: 0, echo: 0, density: 100 }],
]) {
  test(id + ' built-in pad 16 follows middle C', t => {
    const [before, after] = compare(t, id + ' Hz', patch => peakHz(
      render(device(id), { ...p, ...patch, width: 0, count: 1 }).left, 120, 300, 0, 11000), { intune: 1 })
    assert.ok(Math.abs(before - 157) <= 3)
    assert.ok(Math.abs(after - 262) <= 2)
  })
}

test('Strata Forge pad map wraps the eight banks onto the sixteen rack pads', t => {
  const d = device('strataforge')
  const p = defaults(d)
  const host = 124 * 376 * 128 * 128 * 128
  const play = pad => render(d, { direct: 1, transpose: 1, s0r0a2: p.s0r0a2 + host,
    s0r0a0: p.s0r0a0 - p.s0r0a0 % 128 + pad - 1 }, { sources, scheduled: true }).left
  const first = play(1)
  const next = play(17)
  t.diagnostic(`Pads 1 and 17 RMS ${rms(first)} ${rms(next)}`)
  assert.ok(rms(first) > 0)
  assert.deepEqual(next, first)
})
