import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gateRange } from './audio-lab/slice-clock/clock.mjs'
import { balance, playStep, reorder } from './audio-lab/slice-playback/playback.mjs'

test('Slice timing keeps rhythmic events on the sample clock', async () => {
  await import('./audio-lab/slice-clock/check.mjs')
})

test('Slice playback checks stereo routing and boundaries', async () => {
  await import('./audio-lab/slice-playback/check.mjs')
})

test('The transport and the repeat player agree on fragment boundaries', async () => {
  const { SliceClock } = await import('./audio-lab/slice-clock/clock.mjs')
  const { playStep } = await import('./audio-lab/slice-playback/playback.mjs')
  const cycle = 96000
  const clock = new SliceClock(cycle, 8)
  const signal = new Float32Array(cycle).fill(0.5)
  const [step] = playStep([signal, signal], { at: cycle, steps: 8, frames: cycle / 8, repeats: 4 })
  const starts = []
  for (let i = 0; i < step.length; i++) {
    const { repeatPhase } = clock.read(cycle + i, { repeats: 4 })
    if (repeatPhase === 0) starts.push(i)
    assert.equal(step[i] === 0, repeatPhase === 0)
  }
  assert.deepEqual(starts, [0, 3000, 6000, 9000])
})

test('Uneven grids and live edits match an exact integer clock', async () => {
  await import('./audio-lab/slice-clock/grid-stress.mjs')
})

test('Pattern changes preserve independent edits and saved slots', async () => {
  await import('./audio-lab/slice-clock/state-stress.mjs')
})

test('Stereo markers tolerate delay and reject ambiguous captures', async () => {
  await import('./audio-lab/slice-playback/marker-stress.mjs')
})

test('Signed slice orders preserve frame direction and pan power', async () => {
  await import('./audio-lab/slice-playback/order-stress.mjs')
})

test('Repeats follow both source channels at fade and slot boundaries', async () => {
  await import('./audio-lab/slice-playback/stereo-stress.mjs')
})

const source = Float64Array.of(1, 2, 3, 4)
const pair = [source, source]
const step = { at: 8, steps: 2, frames: 4, repeats: 2 }

test('Slot and repeat settings use numbers without coercion', () => {
  assert.throws(() => reorder(source, [1, '-2']), RangeError)
  for (const change of [{ at: '8' }, { frames: '4' }, { smooth: null }]) {
    assert.throws(() => playStep(pair, { ...step, ...change }), RangeError)
  }
})

test('Both stereo channels and gains are required', () => {
  for (const pan of [[1], [NaN, 1], [1, Infinity]]) {
    assert.throws(() => playStep(pair, { ...step, pan }), RangeError)
  }
  assert.throws(() => playStep(Array(2), step), RangeError)
})

test('Shuffling and balance reject invalid samples or overflow', () => {
  const bad = Float64Array.of(1, 2, 3, NaN)
  assert.throws(() => reorder(bad, [1, -2]), RangeError)
  assert.throws(() => playStep([source, bad], step), RangeError)
  const loud = Float64Array.of(1, 2, 3, Number.MAX_VALUE)
  assert.throws(() => playStep([loud, source], { ...step, pan: balance(2, 2) }), RangeError)
})

test('Tiny on and off times retain the duty cycle against a long ramp', () => {
  const { low, high } = gateRange(1e-300, 2e-300, 1e300)
  assert.equal(high, 1 / 3)
  assert.equal(low, high)
})
