import assert from 'node:assert/strict'
import { test } from 'node:test'
import { engine, map } from './riffle-fixture.mjs'

const { captureKernel } = engine
const { dials, livePlan, presets, resetLive, roll, writeRows } = map

const initial = Object.fromEntries(dials.map(d => [d.key, d.value]))
const neutral = { ...initial, ...resetLive(), beats: 1, steps: 4, smooth: 0, panFade: 0, gateFade: 0 }

// Stamp one beat per capture. The host may wrap its song sooner than the recorder.
function take({ rate = 8000, tempo = 120, steps = 4, swing = 0, block = 128, count = 3,
  offset = 0, pulses = true, missing = false, rows = {}, tags = false } = {}) {
  const patch = { ...neutral, steps }
  for (const [lane, values] of Object.entries(rows))
    Object.assign(patch, writeRows(patch, Number(lane), values))
  const kernel = captureKernel(rate, roll)
  kernel.command({ plan: livePlan(patch), tempo })
  const tick = 15 / tempo
  const time = i => (i + i % 2 * swing) * tick
  const frame = i => offset + Math.round(rate * time(i))
  const edge = i => frame(4 * i)
  if (pulses) for (let i = 0; i < 4 * count; i++) {
    if (missing && i % 13 === 8) continue
    kernel.command({ at: frame(i), step: i % 2, seconds: time(i + 1) - time(i) })
  }
  const input = new Float32Array(edge(count))
  if (tags) for (let i = 0; i < count; i++) input.fill((i + 1) / 256, edge(i), edge(i + 1))
  else for (let i = offset; i < input.length; i++) input[i] = (i + 1) / input.length
  const output = new Float32Array(input.length)
  const other = new Float32Array(block)
  for (let at = 0; at < input.length; at += block) {
    const chunk = x => x.subarray(at, at + block)
    const left = chunk(output)
    kernel.process(chunk(input), undefined, left, other.subarray(0, left.length), at / rate)
  }
  return { input, output, edge, frame }
}

function match(actual, expected) {
  assert.equal(actual.length, expected.length)
  const i = actual.findIndex((v, i) => v !== expected[i])
  if (i >= 0) assert.fail(`Sample ${i} was ${actual[i]}, expected ${expected[i]}`)
}

test('Riffle reads every sample once when uneven slices run backwards', () => {
  for (const pulses of [false, true]) {
    const { input, output, edge } = take({ steps: 7, block: 127, offset: pulses ? 83 : 0, pulses, rows: { 2: Array(7).fill(1) } })
    const expected = input.slice(edge(0), edge(1))
    const boundary = k => Math.round(k * expected.length / 7)
    for (let i = 0; i < 7; i++) expected.subarray(boundary(i), boundary(i + 1)).reverse()
    match(output.subarray(edge(1), edge(2)), expected)
  }
})

test('Riffle straight playback preserves attacks that already carry host swing', () => {
  const { input, output, edge } = take({ swing: 0.25, offset: 53 })
  match(output.subarray(edge(1)), input.subarray(edge(0), edge(2)))
})

test('Riffle gates change on swung host pulses, even across a shorter song loop', () => {
  for (const [rate, tempo] of [[8000, 120], [44100, 137.5]]) {
    const { output, frame } = take({ rate, tempo, swing: 0.25, block: 512, tags: true, rows: { 5: [8, 0, 8, 0] } })
    for (let i = 4; i < 12; i++) {
      const value = i % 2 ? 0 : Math.floor(i / 4) / 256
      assert.ok(output.subarray(frame(i), frame(i + 1)).every(v => v === value), `${rate} Hz, pulse ${i}`)
    }
  }
})

test('Riffle carries fractional samples without drifting or dropping frames at joins', () => {
  for (const [rate, tempo, steps, count] of [[8000, 137.5, 11, 128], [44100, 123.45, 17, 6], [48000, 137, 7, 5]]) {
    const { output, edge } = take({ rate, tempo, steps, count, offset: 113, block: 257, tags: true, missing: true })
    for (let i = 0; i < count; i++) {
      const value = Math.max(1, i) / 256
      const pass = output.subarray(edge(i), edge(i + 1))
      const first = pass.findIndex(v => v !== value)
      assert.equal(first, -1, `${rate} Hz, ${tempo} BPM, pass ${i}, sample ${first}`)
    }
  }
})

test('Riffle follows the same swung order across worklet, fallback and uneven blocks', () => {
  const settings = { rate: 96000, tempo: 143.75, steps: 5, swing: 0.32, offset: 191, rows: { 0: [4, 1, 2, 0, 1] } }
  const { output } = take(settings)
  for (const block of [127, 512, 1021]) match(take({ ...settings, block }).output, output)
})

test('The 30-second limit bounds a slow capture and clears after a tempo change', () => {
  const rate = 8000
  let trace
  const kernel = captureKernel(rate, roll, t => { trace = t })
  const plan = livePlan({ ...neutral, beats: 24, steps: 8 })
  let time = 0
  for (const [tempo, seconds] of [[40, 30], [60, 24]]) {
    kernel.command({ plan, tempo })
    const size = rate * seconds
    const input = new Float32Array(size)
    const left = new Float32Array(size)
    const right = new Float32Array(size)
    for (let pass = 0; pass < 3; pass++) {
      input.fill((1 + pass) / 8)
      kernel.process(input, input, left, right, time)
      time += seconds
      assert.equal(trace.size, size)
      assert.equal(trace.count, pass)
      assert.equal(trace.clipped, tempo === 40)
      assert.ok(left.every(v => v === Math.max(1, pass) / 8))
    }
  }
})

test('A monitor restart clears the fractional sample carry before the next capture', () => {
  const rate = 8000, tempo = 137.5
  const kernel = captureKernel(rate, roll)
  kernel.command({ plan: livePlan(neutral), tempo })
  const input = Float32Array.from({ length: Math.round(8 * rate * 60 / tempo) }, (_, i) => i / 32768)
  const run = time => {
    const out = new Float32Array(input.length)
    kernel.process(input, input, out, new Float32Array(input.length), time)
    return out
  }
  const first = run(0)
  kernel.command({ reset: true })
  match(run(input.length / rate), first)
})

test('Straight through preserves attacks at the start of every slice', () => {
  const rate = 48000, tempo = 120
  const plan = livePlan({ ...initial, ...presets.find(p => p.name === 'Straight through').patch })
  const kernel = captureKernel(rate, roll)
  kernel.command({ plan, tempo })
  const size = Math.round(rate * 60 * plan.beats / tempo)
  const input = new Float32Array(size * 2), output = new Float32Array(size * 2)
  for (let i = 0; i < plan.steps; i++) input[Math.round(i * size / plan.steps)] = 0.25
  kernel.process(input, input, output, new Float32Array(size * 2), 0)
  match(output.subarray(size), input.subarray(0, size))
})

test('Moving all eight offbeats on a 16-step grid applies swing exactly once', () => {
  const rate = 48000, tick = 6000, bar = 16 * tick
  const patch = { ...neutral, steps: 16, beats: 4 }
  const order = Array.from({ length: 16 }, (_, i) => i % 2 ? i ^ 2 : i)
  const plan = livePlan({ ...patch, ...writeRows(patch, 0, order) })
  for (const swing of [.2, .5]) {
    const frame = n => Math.round((n + (n % 2) * swing) * tick)
    const input = new Float32Array(3 * bar)
    const output = new Float32Array(input.length)
    const kernel = captureKernel(rate, roll)
    kernel.command({ plan, tempo: 120 })
    for (let i = 0; i < 48; i++) {
      const at = frame(i)
      input.fill((i % 16 + 1) / 32, at, at + 40)
      kernel.command({ at, step: i % 16, seconds: (frame(i + 1) - at) / rate })
    }
    kernel.process(input, input, output, output.slice(), 0)
    for (const [step, from] of order.entries()) {
      const at = frame(32 + step)
      assert.equal(output[at], (from + 1) / 32)
      assert.equal(output[at - 1], 0)
    }
    assert.equal(output.subarray(2 * bar).filter(x => x !== 0).length, 16 * 40)
  }
})

test('Moving a short swung slice into a long step does not add attacks with Stutter off', () => {
  const rate = 48000, tick = 6000, bar = 16 * tick
  const patch = { ...neutral, steps: 16, beats: 4, link: 0 }
  const order = Array.from({ length: 16 }, (_, i) => i ^ 1)
  const plan = livePlan({ ...patch, ...writeRows(patch, 0, order) })
  const frame = n => (n + (n % 2) * .5) * tick
  const input = new Float32Array(3 * bar)
  const left = new Float32Array(input.length), right = left.slice()
  const kernel = captureKernel(rate, roll)
  kernel.command({ plan, tempo: 120 })
  for (let i = 0; i < 48; i++) {
    const at = frame(i)
    input.fill((i % 16 + 1) / 32, at, at + 40)
    kernel.command({ at, step: i % 16, seconds: (frame(i + 1) - at) / rate })
  }
  kernel.process(input, input, left, right, 0)
  for (const [step, from] of order.entries())
    assert.equal(left[frame(32 + step)], (from + 1) / 32)
  match(right.subarray(2 * bar), input.subarray(2 * bar))
  assert.equal(left.subarray(2 * bar).filter(x => x !== 0).length, 16 * 40)
})
