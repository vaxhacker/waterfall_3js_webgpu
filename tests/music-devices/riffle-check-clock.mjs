import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, modules } from '../music-dsp.mjs'

const { engine, map } = await modules({
  engine: 'constellation/riffle-kernel', map: 'constellation/riffle-map',
})

test('Riffle gives identical stereo samples across block sizes through swung pulses, edits and tempo changes', () => {
  const rate = 8000
  const length = 31001
  const left = Float32Array.from({ length }, (_, i) => (i + 1) / 65536)
  const right = Float32Array.from({ length }, (_, i) => (i - length) / 65536)
  const patch = { ...defaults(map), steps: 7, beats: 1, smooth: 0, auto0: 1, ampVar: 45 }

  function render(blockSize) {
    const kernel = engine.captureKernel(rate, map.roll)
    const a = new Float32Array(length), b = new Float32Array(length)
    let frame = 0
    function feed(end) {
      while (frame < end) {
        const next = Math.min(end, frame + blockSize())
        const chunk = x => x.subarray(frame, next)
        kernel.process(chunk(left), chunk(right), chunk(a), chunk(b), frame / rate)
        frame = next
      }
    }

    for (const [tempo, end] of [[137, 14873], [173, length]]) {
      const configure = edits => kernel.command({ plan: map.livePlan({ ...patch, ...edits }), tempo })
      configure({})
      const start = frame
      const origin = start + 37
      const beat = rate * 60 / tempo
      // Queue alternating long and short pulses. Only plan edits split the blocks.
      for (let step = 0; ; step++) {
        const at = origin + Math.round((step + (step % 2 ? .2 : 0)) * beat / 4)
        if (at >= end) break
        kernel.command({ at, step, seconds: (step % 2 ? .8 : 1.2) * beat / (4 * rate) })
      }
      const wet = origin + Math.round(beat)
      feed(wet + 41)
      configure({ steps: 11, freeze: 3, freezeFx: 1 })
      feed(origin + Math.round(2 * beat))
      configure({ steps: 13, auto4: 1 })
      feed(end)

      for (const [input, output] of [[left, a], [right, b]]) {
        assert.deepEqual(output.subarray(start, wet), input.subarray(start, wet))
        assert.notEqual(output[wet], input[wet])
        assert.ok(output.subarray(wet, end).every(Number.isFinite))
      }
    }
    return [a, b]
  }

  const reference = render(() => 1)
  let seed = 43
  const randomBlock = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return 1 + seed % 511
  }
  for (const [name, output] of [['128', render(() => 128)], ['variable', render(randomBlock)]]) {
    for (const [side, samples] of output.entries()) {
      const mismatch = samples.findIndex((v, i) => !Object.is(v, reference[side][i]))
      assert.equal(mismatch, -1, `${name} block, channel ${side}, first difference at frame ${mismatch}`)
    }
  }
})

test('An unswung pulse on a half-frame never sends the playhead back a column', () => {
  const rate = 44100
  const size = 11025
  const patch = { ...defaults(map), ...map.resetLive(), beats: 1, steps: 5, smooth: 0 }
  const kernel = engine.captureKernel(rate, map.roll)
  kernel.command({ plan: map.livePlan(patch), tempo: 240 })
  for (let i = 0; i < 8; i++) kernel.command({ at: Math.round(i * size / 4), step: i, seconds: 1 / 16 })
  const input = Float32Array.from({ length: 2 * size }, (_, i) => (i + 1) / 65536)
  const out = new Float32Array(input.length)
  kernel.process(input, input, out, new Float32Array(input.length), 0)
  assert.deepEqual(out.subarray(size), input.subarray(0, size))
})

test('The middle repeat of a 61-frame step starts at frame 31', () => {
  const rate = 8000
  const size = 61 * 31
  const patch = { ...defaults(map), ...map.resetLive(), beats: 1, steps: 31, rows4: 32, smooth: 0, tail: 0, rollFade: 0 }
  Object.assign(patch, map.writeRows(patch, 4, Array(31).fill(13)))
  const kernel = engine.captureKernel(rate, map.roll)
  kernel.command({ plan: map.livePlan(patch), tempo: 60 * rate / size })
  const input = Float32Array.from({ length: 2 * size }, (_, i) => (i + 1) / 65536)
  const out = new Float32Array(input.length)
  kernel.process(input, input, out, new Float32Array(input.length), 0)
  // The splice starts on the last value, then plays frame one of the new fragment.
  assert.equal(out[size + 31], out[size + 30])
  assert.equal(out[size + 32], input[1])
})
