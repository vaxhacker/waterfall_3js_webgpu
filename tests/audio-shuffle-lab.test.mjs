import assert from 'node:assert/strict'
import { test } from 'node:test'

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
