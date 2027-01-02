import assert from 'node:assert/strict'
import { test } from 'node:test'
import './music-devices/riffle.mjs'
import { db, defaults, hit, modules, peakHz, render, rms, step, tone } from './music-dsp.mjs'

const { bank, tape } = await modules({ bank: 'devices/bank', tape: 'devices/tape' })
const device = id => bank.deviceBank.get(id)
const sources = Array.from({ length: 16 }, (_, i) => tape.recording(i + 1))

test('Ion Bath keeps a resonant low pass smooth through compressor attacks', t => {
  const d = device('ionbath')
  const patch = { mode: 0, slot: 92, effect: 0, space: 0, filter: 1, cut: 18, peak: 100, compress: 1 }
  for (const rate of [44100, 48000, 96000]) {
    const blank = () => new Float32Array(rate / 4)
    const { left, right } = render(d, patch, { length: 2, rate, left: blank(), right: blank() })
    // At 179 Hz a sudden change in slope is easy to distinguish from the wave itself.
    let corner = 0
    for (let i = 2; i < left.length; i++)
      corner = Math.max(corner, Math.abs(left[i] - 2 * left[i - 1] + left[i - 2]))
    t.diagnostic(rate + ' Hz, largest change of slope ' + corner)
    assert.ok(corner < 0.0006)
    assert.ok(rms(left) > 0.06 && left.every(x => Math.abs(x) < 0.3))
    assert.deepEqual(right, left)
  }
})

test('Turnstile does not keep restarting its seam fade during fast Scrub', t => {
  const p = { cellA: 3, hold: 8, returnLevel: 0, mix: 100, speed: 200, direction: 0,
    capture: 0, lookback: 0, window: 4, bend: 100, travel: 4, curve: 2, seam: 5 }
  const level = rms(render(device('turnstile'), p, { left: tone(440, 24000) }).left, 240, 1200)
  t.diagnostic('Turnstile RMS ' + level)
  assert.ok(level > 0.19)
})

for (const id of [0, 5]) {
  test('Buffer Bend ' + (id ? 'Grain loop +7' : 'Stretch') + ' joins without a jump', t => {
    const p = { steps: 0, midi: 0, amount: 100, ['hold' + id]: 1, ['motion' + id]: 0,
      ['blend' + id]: 100, grain: 74, width: 56 }
    const most = step(render(device('bufferbend'), p, { left: tone(220, 24000) }).left, 100, 23000)
    t.diagnostic('Buffer Bend step ' + most)
    assert.ok(most < 0.035)
  })
}

test('Buffer Bend keeps the first impulse at unity playback speed', () => {
  const input = new Float32Array(24000)
  input[0] = 1
  const { left } = render(device('bufferbend'),
    { steps: 0, amount: 100, blend5: 100, width: 50, tune: 0, feed: 0 }, { left: input, notes: [hit(69)] })
  assert.ok(left[2400] > 0.5)
})

test('Etch Box ties a slide without closing its envelope or restarting the oscillators', () => {
  const d = device('etchbox')
  const notes = [hit(52, 1), { ...hit(52, 2, 1), articulation: 'glide' }]
  const play = (p, line) => render(d, p, { scheduled: true, notes: line }).left
  // The sound is the same as one long note, and a note that does not glide starts again.
  const joined = play({}, notes)
  assert.deepEqual(joined, play({}, [hit(52, 3)]))
  assert.ok(db(rms(joined, 5992, 6008)) > db(rms(play({}, [notes[0], hit(52, 2, 1)]), 5992, 6008)) + 6)
  const p = { ...defaults(d), acidSrc: 3, acidBits: 3, pitchSrc: 3, slide: 2 }
  const length = patch => d.process(patch, { length: 4, tempo: 120, notes: [], controls: [] }).notes.find(h => h.lane === 2).length
  assert.equal(length(p), 1)
  assert.equal(length({ ...p, acidBits: 5, slide: 4 }), 0.71)
})

test('Cross Ferry Ring extends beyond the first sixteenth', t => {
  const ring = rms(render(device('crossferry'), { ring: 420, outBow: 1, outStern: 0,
    strike: 0, finish: 0 }).left, 6000, 7200)
  t.diagnostic('Cross Ferry RMS ' + ring)
  assert.ok(ring > 0.03)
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

test('Brackish releasing a doubled note leaves the sustained bores alone', () => {
  const play = length => render(device('brackish'), { sustain: 0 },
    { notes: [hit(48), hit(48, length)] }).left
  const whole = play(4)
  assert.ok(rms(whole, 12000, 12500) > 0.01)
  assert.equal(rms(play(2).map((x, i) => x - whole[i]), 12000, 12500), 0)
})

for (const [id, p] of [
  ['driftbank', { source: 4, size1: 300, jitter1: 0, smear1: 0, spray: 0, mix: 0, density1: 0 }],
  ['cirrusbay', { source: 19, sizeA: 300, dustA: 0, smearA: 0, scatter: 0, echo: 0, density: 100 }],
]) {
  test(id + ' built-in pad 16 follows middle C', t => {
    const hz = peakHz(render(device(id), { ...p, width: 0, count: 1 }).left, 120, 300, 0, 11000)
    t.diagnostic(`${id} ${hz} Hz`)
    assert.ok(Math.abs(hz - 262) <= 2)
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

test('Overtone Mill builds independent sine partials without a source and keeps pad mode as the default', () => {
  const d = device('overtonemill')
  const levels = Object.fromEntries(Array.from({length:24},(_,i)=>['b'+i,0]))
  const patch = {...levels,engine:1,b2:100,motion:0,width:0,phase:0}
  const options = {notes:[hit(45,4)],sources:[]}
  assert.equal(defaults(d).engine,0)
  const dry = render(d, {...patch, engine:0}, options)
  assert.equal(rms(dry.left),0)
  const one = render(d,patch,options)
  assert.ok(rms(one.left) > .0001)
  assert.equal(peakHz(one.left,310,350,512,22400),330)
  assert.deepEqual(one.left,one.right)
  assert.deepEqual(render(d,patch,{...options,sources}).left,one.left)
  const moved = render(d,patch,{notes:[{...hit(45,4),curves:{bend:[0,12,12]}}]})
  assert.equal(peakHz(moved.left,650,670,13200,22000),660)
  const upper = render(d,{...patch,b2:0,tail:95},options)
  assert.ok(rms(upper.left)>0 && upper.left.every(Number.isFinite))
  const quiet = render(d,{...patch,b2:0},options)
  assert.equal(rms(quiet.left),0)
})
