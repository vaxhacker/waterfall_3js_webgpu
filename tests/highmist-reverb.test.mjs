import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, modules } from './music-dsp.mjs'

const { mist } = await modules({ mist: 'constellation/highmist' })

// With feedback disabled, the left input reaches the left output via line 6
// alone. The right input does the same via line 5. This isolates each diffuser
// without replacing anything in the production processor.
function reflection(rate, channel, start, end = start) {
  const room = mist.mistKernel(rate)
  function update(diffuse) {
    const plan = mist.roomPlan({
      ...defaults(mist.device), pre: 0, pitch: 0, mod: 0, damp: 0, width: 100,
      hp: 0, bell: 0, lp: 0, limit: 0, diffuse,
    }, rate)
    plan.decay.fill(0)
    room.update(plan)
  }
  const buffers = Array.from({ length: 4 }, () => new Float32Array(rate / 2))
  buffers[channel][0] = 1
  update(start)
  room.process(...buffers.map(x => x.subarray(0, 128)))
  update(end)
  room.process(...buffers.map(x => x.subarray(128)))
  const out = buffers[channel + 2]
  return {
    onset: out.findIndex(Boolean),
    energy: out.reduce((sum, x) => sum + x * x, 0),
    peak: out.reduce((max, x) => Math.max(max, Math.abs(x)), 0),
  }
}

for (const rate of [44100, 48000, 96000]) {
  test(`High Mist Inn spreads a click and preserves its energy through diffusion edits at ${rate} Hz`, () => {
    for (const channel of [0, 1]) {
      const direct = reflection(rate, channel, 0)
      const spread = reflection(rate, channel, 66)
      const ms = channel ? [3.17, 5.09, 7.61] : [2.91, 4.73, 8.29]
      assert.equal(direct.onset - spread.onset, ms.reduce((n, t) => n + Math.round(t * rate / 1000), 0))
      assert.ok(spread.peak < 0.3 * direct.peak)
      for (const response of [spread, reflection(rate, channel, 0, 100), reflection(rate, channel, 100, 0)]) {
        assert.ok(Math.abs(response.energy / direct.energy - 1) < 1e-5)
      }
    }
  })
}

test('High Mist holds the pre-delay of the first frozen hit when a later edit moves the tap', () => {
  const rate = 48000
  function frozen(pre, change, extra) {
    const room = mist.mistKernel(rate)
    const plan = ms => mist.roomPlan({ ...defaults(mist.device), freeze: 1, pre: ms }, rate)
    const input = new Float32Array(rate * 1.25), left = input.slice(), right = input.slice()
    input[512] = .5
    if (extra) input[512 + .08 * rate] = -.7
    const edit = 512 + .005 * rate
    room.update(plan(pre))
    room.process(input.subarray(0, edit), undefined, left.subarray(0, edit), right.subarray(0, edit))
    room.update(plan(change))
    room.process(input.subarray(edit), undefined, left.subarray(edit), right.subarray(edit))
    return [left, right]
  }
  for (const [pre, change] of [[100, 1000], [1000, 0]]) {
    const steady = frozen(pre, pre, false), edited = frozen(pre, change, true)
    for (const [ear, wet] of steady.entries()) {
      assert.ok(wet.some(Boolean))
      assert.ok(wet.every((x, i) => x === edited[ear][i]), 'the first hit stays and the later hit is excluded')
    }
  }
})
