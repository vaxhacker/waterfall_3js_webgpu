import assert from 'node:assert/strict'
import { test } from 'node:test'
import { engine, map } from './riffle-fixture.mjs'

const { captureKernel } = engine
const { dials, livePlan, resetLive, roll, writeRows } = map

const initial = Object.fromEntries(dials.map(d => [d.key, d.value]))
function setup(values = {}, rows = {}) {
  const patch = { ...initial, ...resetLive(), steps: 4, beats: 1, smooth: 0, gateFade: 0, rollFade: 0, ...values }
  for (const [lane, row] of Object.entries(rows)) Object.assign(patch, writeRows(patch, Number(lane), row))
  return livePlan(patch)
}
function play(plan, left, right = left, block = 128, rate = 8000) {
  const kernel = captureKernel(rate, roll)
  kernel.command({ plan, tempo: 120 })
  const a = new Float32Array(left.length), b = new Float32Array(right.length)
  for (let i = 0; i < left.length; i += block) {
    const chunk = x => x.subarray(i, i + block)
    kernel.process(chunk(left), chunk(right), chunk(a), chunk(b), i / rate)
  }
  return [a, b]
}
const constant = (n, x) => new Float32Array(n).fill(x)
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `received ${a}, expected ${b}`)

test('Riffle direction mute is independent of pan glide on both sides', () => {
  const input = constant(8000, 0.25)
  const [l, r] = play(setup({ link: 0, panFade: 10 }, { 2: [0, 2, 0, 0], 3: [0, 0, 2, 0] }), input)
  for (const [channel, muted] of [[l, 1], [r, 2]]) {
    for (let i = 0; i < 4; i++) {
      const first = 4000 + 1000 * i
      assert.ok(channel.subarray(first, first + 1000).every(x => x === (i === muted ? 0 : 0.25)),
        `column ${i + 1} with mute on column ${muted + 1}`)
    }
  }
})

test('Riffle contains invalid input before it can poison later captures or the other side', () => {
  const left = constant(20000, 0.25), right = constant(20000, -0.5)
  const plan = setup({ smooth: 50 })
  left[999] = Number.NaN
  right[1999] = Number.POSITIVE_INFINITY
  right[2999] = Number.NEGATIVE_INFINITY
  const [l, r] = play(plan, left, right)
  assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite))
  left[999] = right[1999] = right[2999] = 0
  const [cleanL, cleanR] = play(plan, left, right)
  assert.deepEqual(l, cleanL)
  assert.deepEqual(r, cleanR)
})

test('Riffle attack and previous tail keep distinct stereo sources and directions across page reuse', () => {
  const left = Float32Array.from({ length: 24000 }, (_, i) => (i + 1) / 32768)
  const right = left.map(x => -x)
  // Each 1000-frame step uses four repeats of a 250-frame fragment.
  const rows = { 0: [2, 1, 0, 3], 1: [3, 0, 2, 1], 2: [0, 1, 1, 0], 3: [1, 0, 0, 1], 4: [3, 3, 3, 3] }
  for (const tail of [0, 1]) {
    const [l, r] = play(setup({ link: 0, tail }, rows), left, right, 127)
    for (let pass = 1; pass <= 5; pass++) {
      const page = Math.max(0, pass - 1 - tail)
      for (const [c, x, y] of [[0, left, l], [1, right, r]]) {
        for (let step = 0; step < 4; step++) {
          const slice = page * 4000 + rows[c][step] * 1000
          const offset = (tail ? 750 : 0) + 113
          const expected = x[slice + (rows[c + 2][step] ? 999 - offset : offset)]
          for (let repeat = 0; repeat < 4; repeat++) {
            assert.equal(y[pass * 4000 + step * 1000 + repeat * 250 + 113], expected)
          }
        }
      }
    }
  }
})

test('Riffle smooth, gate release, curve, gain and pan act in their own time ranges', () => {
  const plan = setup({ smooth: 100, gateFade: 10, gain: -6, curve: -100 },
    { 5: [8, 4, 8, 8], 8: [4, 4, 8, 0], 9: [8, 4, 8, 8] })
  const [l, r] = play(plan, constant(8000, 0.5), constant(8000, -0.25))
  for (const [channel, base] of [[l, 0.5], [r, -0.25]]) {
    const high = base * 10 ** (-6 / 20)
    const low = high * 0.5 ** 4
    // 200-frame splice, 80-frame gate release, 500-frame open interval.
    close(channel[5000], high)
    close(channel[5100], (high + low) / 2)
    close(channel[5200], low)
    close(channel[5420], low)
    close(channel[5460], low / 2)
    close(channel[5500], 0)
    close(channel[6400], channel === l ? high * Math.SQRT2 : 0)
    close(channel[7400], channel === r ? high * Math.SQRT2 : 0)
  }
})

test('Riffle extreme values in all six effect lanes remain finite and independent of render block size', () => {
  const rate = 48000
  const pattern = values => Array.from({ length: 32 }, (_, i) => values[i % values.length])
  const plan = setup({
    steps: 32, link: 0, tail: 1, rows4: 32, gain: 12, curve: 100, smooth: 100, pitchOn: 1, shiftOn: 1,
    pitchMin: -24, pitchMax: 24, shiftMin: -10000, shiftMax: 10000, pitchVar: 100, ampVar: 100,
    ampFade: 100, panFade: 100, pitchFade: 100, shiftFade: 100, gateFade: 100, rollFade: 100,
  }, {
    2: pattern([0, 1]), 3: pattern([1, 0]), 4: pattern([31, 1, 0, 17]),
    5: pattern([8, 2, 5]), 6: pattern([0, 24, 12]), 7: pattern([20, 0, 10]),
    8: pattern([8, 0, 4]), 9: pattern([8, 1, 0, 4]),
  })
  const n = 2 * rate
  const input = Float32Array.from({ length: n }, (_, i) => 0.2 * Math.sin((2 * Math.PI * 500 * i) / rate))
  const silence = new Float32Array(n)
  const [a, b] = play(plan, input, silence, 128, rate)
  const [x, y] = play(plan, input, silence, 511, rate)
  assert.deepEqual(a, x)
  assert.deepEqual(b, y)
  assert.ok(b.every(v => v === 0))
  assert.ok(a.every(Number.isFinite))
  for (let start = rate / 2; start < n; start += rate / 2)
    assert.ok(a.subarray(start, start + rate / 2).some(v => Math.abs(v) > 0.01))
})

test('Riffle scales pitch before the signed Hz offset, retaining both independent inputs at 48 kHz', () => {
  const rate = 48000, period = rate / 2
  const tone = hz => Float32Array.from({ length: 2 * period }, (_, i) => 0.2 * Math.sin((2 * Math.PI * hz * i) / rate))
  const plan = setup({ pitchOn: 1, shiftOn: 1, shiftMin: -400, shiftMax: 400 },
    { 6: [0, 12, 24, 12], 7: [10, 20, 20, 0] })
  const [a, b] = play(plan, tone(1600), tone(2400), 131, rate)
  function strength(samples, column, hz) {
    let s = 0, c = 0
    const span = period / 4
    for (let i = 0; i < span; i++) {
      const phase = (2 * Math.PI * hz * i) / rate
      const x = samples[period + column * span + i]
      s += x * Math.sin(phase)
      c += x * Math.cos(phase)
    }
    return (2 * Math.hypot(s, c)) / span
  }
  for (const [channel, hz] of [[a, 1600], [b, 2400]]) {
    for (const [i, expected] of [hz / 2, hz + 400, hz * 2 + 400, hz - 400].entries()) {
      assert.ok(strength(channel, i, expected) > 0.17)
      assert.ok(strength(channel, i, hz) < 0.01)
    }
  }
})

test('frequency shifting rejects the mirror and upward pitching removes folded treble', () => {
  for (const rate of [44100, 48000, 96000]) {
    const size = rate / 2
    function processTone(hz, settings, rows) {
      const input = Float32Array.from({ length: rate }, (_, i) => .2 * Math.sin(2 * Math.PI * hz * i / rate))
      return play(setup(settings, rows), input, input, 128, rate)[0].subarray(size)
    }
    function amplitude(signal, hz) {
      let real = 0, imag = 0
      for (let i = 0; i < signal.length; i++) {
        const phase = 2 * Math.PI * i * hz / rate
        real += signal[i] * Math.cos(phase)
        imag += signal[i] * Math.sin(phase)
      }
      return 2 * Math.hypot(real, imag) / signal.length
    }
    const shifted = processTone(400, { shiftOn: 1, steps: 2 }, { 7: [2, 2] })
    assert.ok(amplitude(shifted, 500) > .19)
    assert.ok(amplitude(shifted, 300) < .003)
    const pitched = processTone(rate / 5, { pitchOn: 1, pitchMax: 24 }, { 6: [24, 24, 24, 24] })
    assert.ok(amplitude(pitched, rate / 5) < .002)
  }
})

test('The live factory patterns retain their pitches, frequency offsets and pan direction', () => {
  const preset = name => ({ ...initial, ...map.presets.find(p => p.name === name).patch })
  const values = (p, i) => {
    const { row, scale } = livePlan(p).lines[i]
    return row.map(r => scale[r])
  }
  const rain = preset('After the rain')
  const bell = preset('Bell on a wire')
  assert.deepEqual(values(rain, 6), [0, 0, 7, 0, 0, 12, 7])
  assert.deepEqual(values(bell, 7), [0, 40, 120, 240, 200, 120, 40, -40])
  // A constant input isolates the left and right gains of the factory pan lane.
  const pan = livePlan({ ...bell, beats: 1, shiftOn: 0, gateOn: 0, smooth: 0, gain: 0 })
  const [left, right] = play(pan, new Float32Array(8000).fill(.25))
  for (const [i, balance] of [-65, -30, 0, 30, 65, 30, 0, -30].entries()) {
    const k = 4000 + i * 500 + 100
    const l = left[k] ** 2, r = right[k] ** 2
    assert.ok(Math.abs((r - l) / (r + l) - balance / 100) < .01, 'pan ' + i)
  }
})

test('Resizing a pitch or shift grid keeps neutral cells at zero on both channels', () => {
  const p = { ...initial, ...map.presets[0].patch, beats: 1, smooth: 0, link: 1 }
  for (const [i, key, value] of [[6, 'rows6', 24], [7, 'rows7', 20], [6, 'pitchMax', 7], [7, 'shiftMin', -100]]) {
    Object.assign(p, map.resizeLane(p, i, key, value))
    const { scale, row } = livePlan(p).lines[i]
    assert.ok(row.every(r => scale[r] === 0), key)
  }
  const input = Float32Array.from({ length: 8000 }, (_, i) => i / 16384)
  const plan = livePlan({ ...p, ...map.writeRows(p, 0, [0,1,2,3,4,5,6,7]), panOn: 0, gain: 0 })
  for (const output of play(plan, input)) assert.deepEqual(output.subarray(4000), input.subarray(0, 4000))
})

test('Smoothing a rising pitch covers the splice inside the slice', () => {
  const rate = 48000, pass = rate / 2, length = pass / 4
  const input = Float32Array.from({ length: pass * 2 }, (_, i) => .5 * Math.sin(2 * Math.PI * 217 * i / rate))
  const plan = setup({ smooth: 10, pitchOn: 1 }, { 6: Array(4).fill(19) })
  const [out] = play(plan, input, input, 128, rate)
  let jump = 0
  for (let i = pass + length / 2; i < pass + length; i++) jump = Math.max(jump, Math.abs(out[i] - out[i - 1]))
  assert.ok(jump < .05, 'largest jump ' + jump)
})
