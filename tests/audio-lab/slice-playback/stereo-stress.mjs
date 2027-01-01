import assert from 'node:assert/strict'
import { playStep } from './playback.mjs'

// Tag every frame across two passes. Read the current slot directly or copy
// the tail of the same slot on pass one, independent of the player's delay.
function check(length, steps, slot, repeats, pan) {
  const frames = length * repeats
  const at = (steps + slot) * frames
  const left = new Float32Array(at + frames)
  const right = new Float32Array(at + frames)
  for (let i = 0; i < left.length; i++) {
    left[i] = (i + 1) / left.length
    right[i] = i % 2 ? -left[i] : left[i] - 1
  }
  const start = repeats === 1 ? at : slot * frames
  const source = [left, right].map(x => x.slice(start, start + frames).subarray(-length))

  for (const smooth of [0, 1.5, 2, 12.5, 37, 100]) {
    const output = playStep([left, right], { at, steps, frames, repeats, smooth, pan })
    assert.equal(output.length, 2)
    for (const [side, channel] of output.entries()) {
      assert.equal(channel.length, frames)
      for (let i = 0; i < length; i++) {
        // Distance to the nearer seam as a percentage of a half fragment.
        const distance = 200 * Math.min(i, length - i) / length
        const gain = repeats === 1 ? 1 : Math.min(1, distance / Math.max(2, smooth))
        const expected = source[side][i] * gain * pan[side]
        for (let frame = i; frame < frames; frame += length) {
          if (Math.abs(channel[frame] - expected) < 1e-12) continue
          assert.fail(`length ${length}, repeats ${repeats}, smooth ${smooth}, side ${side}, frame ${frame}: ${channel[frame]} vs ${expected}`)
        }
      }
    }
  }
}

// A one-frame repeat is all seam. At 100% smoothing odd lengths never
// reach unity. Probe both sides of integer ramp lengths at the 1% floor.
const short = Array.from({ length: 33 }, (_, i) => i + 1)
for (const length of [...short, 63, 64, 65, 99, 100, 101, 127, 128, 129, 199, 200, 201, 257]) {
  check(length, 2, 0, 1, [0.75, 1.25])
  check(length, 3, 2, 2, [1, 0])
  check(length, 7, 3, 3, [1.25, 0.75])
  check(length, 32, 0, 7, [0, 1])
  check(length, 4, 3, 32, [1, 1])
}
